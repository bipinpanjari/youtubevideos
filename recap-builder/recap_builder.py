"""
🎬 Auto-Recap Builder
Automatically generates movie recap videos by analyzing scenes and matching to script.

Usage:
    streamlit run recap_builder.py

Requirements:
    See requirements.txt - install with: pip install -r requirements.txt
"""

import os
import tempfile
import shutil
from pathlib import Path
from typing import List, Tuple, Dict, Optional
import numpy as np
import cv2
import streamlit as st
from moviepy.editor import VideoFileClip, concatenate_videoclips, vfx, AudioFileClip, CompositeAudioClip
from scenedetect import detect, ContentDetector
import google.generativeai as genai
from PIL import Image
import io
import time


# ==================== CONFIGURATION ====================
SUPPORTED_VIDEO_FORMATS = ['mp4', 'avi', 'mov', 'mkv', 'flv', 'wmv']
SUPPORTED_AUDIO_FORMATS = ['mp3', 'wav', 'aac', 'm4a']
MAX_VIDEO_SIZE = 5000  # MB
TEMP_DIR = os.path.join(tempfile.gettempdir(), 'recap_builder')
DEFAULT_SCENE_THRESHOLD = 27.0
DEFAULT_TARGET_DURATION = 900  # 15 minutes in seconds
MIN_CLIP_DURATION = 2.0
MAX_CLIP_DURATION = 15.0


# ==================== UTILITY FUNCTIONS ====================

def ensure_temp_dir():
    """Create temporary directory if it doesn't exist."""
    os.makedirs(TEMP_DIR, exist_ok=True)


def cleanup_temp_files():
    """Clean up temporary files after processing."""
    try:
        if os.path.exists(TEMP_DIR):
            shutil.rmtree(TEMP_DIR)
            os.makedirs(TEMP_DIR, exist_ok=True)
    except Exception as e:
        print(f"Warning: Could not clean up temp files: {e}")


def save_upload(uploaded_file) -> str:
    """
    Save uploaded file to temporary directory.
    
    Args:
        uploaded_file: Streamlit uploaded file object
        
    Returns:
        str: Path to saved file
    """
    ensure_temp_dir()
    file_path = os.path.join(TEMP_DIR, uploaded_file.name)
    with open(file_path, 'wb') as f:
        f.write(uploaded_file.getbuffer())
    return file_path


def validate_video_file(video_path: str) -> bool:
    """
    Validate that a video file exists and is readable.
    
    Args:
        video_path: Path to video file
        
    Returns:
        bool: True if valid, False otherwise
    """
    if not os.path.exists(video_path):
        st.error(f"Video file not found: {video_path}")
        return False
    
    try:
        video = VideoFileClip(video_path)
        duration = video.duration
        video.close()
        return duration > 0
    except Exception as e:
        st.error(f"Invalid video file: {str(e)}")
        return False


# ==================== SCENE DETECTION MODULE ====================

class SceneDetector:
    """Detects scene changes in video using content-aware detection."""
    
    def __init__(self, threshold: float = DEFAULT_SCENE_THRESHOLD):
        """
        Initialize scene detector.
        
        Args:
            threshold: Sensitivity threshold (lower = more scenes detected)
        """
        self.threshold = threshold
        self.scenes = []
        self.scene_count = 0
    
    def detect_scenes(self, video_path: str, threshold: Optional[float] = None) -> List[Tuple[float, float]]:
        """
        Detect scene changes in video.
        
        Args:
            video_path: Path to video file
            threshold: Optional override for sensitivity threshold
            
        Returns:
            List of tuples: [(start_seconds, end_seconds), ...]
        """
        if threshold is not None:
            self.threshold = threshold
        
        try:
            # Detect scenes using content detector
            scene_list = detect(video_path, ContentDetector(threshold=self.threshold))
            
            # Convert to (start_seconds, end_seconds) tuples
            self.scenes = []
            for i in range(len(scene_list)):
                start = scene_list[i].get_seconds()
                if i + 1 < len(scene_list):
                    end = scene_list[i + 1].get_seconds()
                else:
                    # Last scene goes to end of video
                    video = VideoFileClip(video_path)
                    end = video.duration
                    video.close()
                
                self.scenes.append((start, end))
            
            self.scene_count = len(self.scenes)
            return self.scenes
            
        except Exception as e:
            st.error(f"Scene detection failed: {str(e)}")
            return []
    
    def get_scene_count(self) -> int:
        """Get total number of detected scenes."""
        return self.scene_count
    
    def filter_short_scenes(self, min_duration: float = 1.0) -> List[Tuple[float, float]]:
        """
        Filter out scenes shorter than minimum duration.
        
        Args:
            min_duration: Minimum scene duration in seconds
            
        Returns:
            Filtered list of scenes
        """
        filtered = [
            (start, end) for start, end in self.scenes 
            if (end - start) >= min_duration
        ]
        self.scenes = filtered
        self.scene_count = len(filtered)
        return filtered
    
    def extract_frame(self, video_path: str, timestamp: float) -> Optional[np.ndarray]:
        """
        Extract a single frame from video at given timestamp.
        
        Args:
            video_path: Path to video file
            timestamp: Timestamp in seconds
            
        Returns:
            Frame as numpy array or None if failed
        """
        try:
            video = VideoFileClip(video_path)
            frame = video.get_frame(timestamp)
            video.close()
            return frame
        except Exception as e:
            print(f"Frame extraction failed: {e}")
            return None


# ==================== SCRIPT PARSING MODULE ====================

class ScriptParser:
    """Parses and processes screenplay/recap text."""
    
    def __init__(self):
        """Initialize script parser."""
        self.segments = []
        self.segment_count = 0
    
    def parse_script(self, script_text: str) -> List[str]:
        """
        Split script into logical segments.
        
        Args:
            script_text: Raw script text
            
        Returns:
            List of script segments
        """
        if not script_text or not script_text.strip():
            st.error("Script text is empty")
            return []
        
        # First attempt: split by double newlines (paragraphs)
        segments = [s.strip() for s in script_text.split('\n\n') if s.strip()]
        
        # If too few segments, split by sentences
        if len(segments) < 2:
            segments = [s.strip() for s in script_text.split('.') if s.strip()]
            segments = [s + '.' if not s.endswith('.') else s for s in segments]
        
        # Ensure minimum segments
        if len(segments) == 0:
            segments = [script_text.strip()]
        
        self.segments = segments
        self.segment_count = len(segments)
        return segments
    
    def clean_text(self, text: str) -> str:
        """
        Clean and normalize text.
        
        Args:
            text: Raw text
            
        Returns:
            Cleaned text
        """
        # Remove extra whitespace
        text = ' '.join(text.split())
        # Remove special characters but keep punctuation
        text = ''.join(c for c in text if c.isalnum() or c in ' .,!?-\'"')
        return text.strip()
    
    def estimate_duration_per_segment(self, total_target_duration: float) -> float:
        """
        Calculate ideal duration for each clip.
        
        Args:
            total_target_duration: Target total duration in seconds
            
        Returns:
            Duration per segment in seconds
        """
        if self.segment_count == 0:
            return total_target_duration
        return total_target_duration / self.segment_count
    
    def get_segment_count(self) -> int:
        """Get number of parsed segments."""
        return self.segment_count


# ==================== SCENE MATCHING MODULE ====================

class SceneMatcher:
    """Matches video scenes to script segments."""
    
    def __init__(self, video_path: str, api_key: Optional[str] = None):
        """
        Initialize scene matcher.
        
        Args:
            video_path: Path to video file
            api_key: Optional Gemini API key for AI matching
        """
        self.video_path = video_path
        self.api_key = api_key
        if api_key:
            genai.configure(api_key=api_key)
    
    def simple_match(self, script_segments: List[str], detected_scenes: List[Tuple[float, float]], 
                    target_duration: float = DEFAULT_TARGET_DURATION) -> List[Dict]:
        """
        Simple scene matching: evenly distribute scenes across segments.
        
        Args:
            script_segments: List of script text chunks
            detected_scenes: List of (start, end) tuples
            target_duration: Target video length in seconds
            
        Returns:
            List of dicts: [{'segment': text, 'start': time, 'end': time}, ...]
        """
        matched = []
        clips_needed = len(script_segments)
        
        if clips_needed == 0 or len(detected_scenes) == 0:
            return matched
        
        clip_duration = min(MAX_CLIP_DURATION, target_duration / clips_needed)
        
        # Take evenly spaced scenes
        step = max(1, len(detected_scenes) // clips_needed)
        
        for i, segment in enumerate(script_segments):
            scene_idx = min(i * step, len(detected_scenes) - 1)
            start, end = detected_scenes[scene_idx]
            
            # Trim to desired length
            duration = min(end - start, clip_duration)
            duration = max(duration, MIN_CLIP_DURATION)
            
            matched.append({
                'segment': segment,
                'start': start,
                'end': start + duration,
                'confidence': 0.5
            })
        
        return matched
    
    def score_scene_relevance(self, script_segment: str, scene_frame: np.ndarray) -> float:
        """
        Use AI to score how well a scene matches script text.
        
        Args:
            script_segment: Text describing what should be in the scene
            scene_frame: Image frame from the video
            
        Returns:
            Relevance score 0-100
        """
        if not self.api_key:
            return 50.0  # Default score if no API key
        
        try:
            # Convert frame to PIL Image
            if isinstance(scene_frame, np.ndarray):
                if scene_frame.dtype == np.float32 or scene_frame.dtype == np.float64:
                    scene_frame = (scene_frame * 255).astype(np.uint8)
                pil_image = Image.fromarray(scene_frame)
            else:
                pil_image = scene_frame
            
            model = genai.GenerativeModel('gemini-1.5-flash')
            
            prompt = f"""Analyze this video frame and rate how well it matches this description (0-100):

Description: "{script_segment}"

Consider: characters present, actions, setting, mood, colors, time of day.
Return only the number (0-100)."""
            
            response = model.generate_content([prompt, pil_image])
            
            try:
                score = float(response.text.strip().split()[-1])
                return min(100, max(0, score))
            except:
                return 50.0
                
        except Exception as e:
            print(f"AI scoring failed: {e}")
            return 50.0
    
    def ai_match(self, script_segments: List[str], detected_scenes: List[Tuple[float, float]], 
                target_duration: float = DEFAULT_TARGET_DURATION, progress_callback=None) -> List[Dict]:
        """
        AI-powered scene matching using Gemini Vision API.
        
        Args:
            script_segments: List of script text chunks
            detected_scenes: List of (start, end) tuples
            target_duration: Target video length in seconds
            progress_callback: Function to call for progress updates
            
        Returns:
            List of matched clips with scores
        """
        if not self.api_key:
            return self.simple_match(script_segments, detected_scenes, target_duration)
        
        matched = []
        clips_needed = len(script_segments)
        
        if clips_needed == 0 or len(detected_scenes) == 0:
            return matched
        
        clip_duration = min(MAX_CLIP_DURATION, target_duration / clips_needed)
        
        for i, segment in enumerate(script_segments):
            best_scene_idx = i % len(detected_scenes)
            best_score = 0
            
            # Sample scenes around the evenly-distributed position
            sample_range = max(1, len(detected_scenes) // (clips_needed * 2))
            start_idx = max(0, best_scene_idx - sample_range)
            end_idx = min(len(detected_scenes), best_scene_idx + sample_range)
            
            for scene_idx in range(start_idx, end_idx):
                scene_start, scene_end = detected_scenes[scene_idx]
                mid_time = (scene_start + scene_end) / 2
                
                # Extract frame at midpoint
                frame = SceneDetector().extract_frame(self.video_path, mid_time)
                if frame is None:
                    continue
                
                # Score the frame
                score = self.score_scene_relevance(segment, frame)
                
                if score > best_score:
                    best_score = score
                    best_scene_idx = scene_idx
            
            scene_start, scene_end = detected_scenes[best_scene_idx]
            duration = min(scene_end - scene_start, clip_duration)
            duration = max(duration, MIN_CLIP_DURATION)
            
            matched.append({
                'segment': segment,
                'start': scene_start,
                'end': scene_start + duration,
                'confidence': best_score / 100.0
            })
            
            if progress_callback:
                progress_callback(i + 1, clips_needed)
        
        return matched


# ==================== VIDEO ASSEMBLY MODULE ====================

class VideoAssembler:
    """Assembles video clips into final recap."""
    
    def __init__(self, video_path: str):
        """
        Initialize video assembler.
        
        Args:
            video_path: Path to source video file
        """
        self.video_path = video_path
        self.clips = []
    
    def create_clip(self, start: float, end: float) -> Optional:
        """
        Extract a single clip from video.
        
        Args:
            start: Start time in seconds
            end: End time in seconds
            
        Returns:
            MoviePy clip object or None if failed
        """
        try:
            video = VideoFileClip(self.video_path)
            clip = video.subclip(start, end)
            self.clips.append(clip)
            return clip
        except Exception as e:
            st.error(f"Clip extraction failed: {str(e)}")
            return None
    
    def add_fade_transitions(self, clips: List) -> List:
        """
        Add fade transitions between clips.
        
        Args:
            clips: List of MoviePy clip objects
            
        Returns:
            Modified list of clips with transitions
        """
        if len(clips) <= 1:
            return clips
        
        try:
            fade_duration = 0.3  # 300ms fade
            for i in range(len(clips) - 1):
                clips[i] = clips[i].crossfadeout(fade_duration)
                clips[i + 1] = clips[i + 1].crossfadein(fade_duration)
            return clips
        except Exception as e:
            print(f"Fade transition failed: {e}")
            return clips
    
    def concatenate_clips(self, clips: List, use_transitions: bool = True) -> Optional:
        """
        Combine all clips into single video.
        
        Args:
            clips: List of MoviePy clip objects
            use_transitions: Whether to add fade transitions
            
        Returns:
            Concatenated MoviePy clip or None if failed
        """
        if not clips:
            st.error("No clips to concatenate")
            return None
        
        try:
            if use_transitions:
                clips = self.add_fade_transitions(clips)
            
            final_video = concatenate_videoclips(clips, method="compose")
            return final_video
        except Exception as e:
            st.error(f"Clip concatenation failed: {str(e)}")
            return None
    
    def export_video(self, clip, output_path: str, fps: int = 24) -> bool:
        """
        Render and export final video.
        
        Args:
            clip: MoviePy clip object
            output_path: Where to save final video
            fps: Frames per second (default 24)
            
        Returns:
            True if successful, False otherwise
        """
        try:
            clip.write_videofile(
                output_path,
                codec='libx264',
                audio_codec='aac',
                fps=fps,
                preset='medium',
                verbose=False,
                logger=None
            )
            return os.path.exists(output_path)
        except Exception as e:
            st.error(f"Video export failed: {str(e)}")
            return False


# ==================== AUDIO SYNCHRONIZATION MODULE ====================

class AudioSynchronizer:
    """Synchronizes voiceover audio with video."""
    
    @staticmethod
    def sync_audio_to_video(video_path: str, audio_path: str, output_path: str) -> bool:
        """
        Overlay voiceover and adjust timing.
        
        Args:
            video_path: Path to video file
            audio_path: Path to voiceover audio
            output_path: Where to save synced video
            
        Returns:
            True if successful, False otherwise
        """
        try:
            video = VideoFileClip(video_path)
            audio = AudioFileClip(audio_path)
            
            # Speed up or slow down video to match audio length
            speed_factor = video.duration / audio.duration
            
            if speed_factor < 0.5 or speed_factor > 2.0:
                st.warning(f"Large speed adjustment needed ({speed_factor:.2f}x). Result may look unnatural.")
            
            video_adjusted = video.speedx(speed_factor)
            
            # Set the audio
            final = video_adjusted.set_audio(audio)
            
            final.write_videofile(
                output_path,
                codec='libx264',
                audio_codec='aac',
                fps=24,
                preset='medium',
                verbose=False,
                logger=None
            )
            
            return os.path.exists(output_path)
            
        except Exception as e:
            st.error(f"Audio sync failed: {str(e)}")
            return False


# ==================== MAIN APPLICATION ====================

def initialize_session_state():
    """Initialize Streamlit session state variables."""
    if 'processing' not in st.session_state:
        st.session_state.processing = False
    if 'progress' not in st.session_state:
        st.session_state.progress = 0
    if 'output_video' not in st.session_state:
        st.session_state.output_video = None


def generate_recap(video_file, script_text: str, voiceover_file, 
                  threshold: float, target_duration: float, use_ai: bool, api_key: Optional[str]):
    """
    Main recap generation pipeline.
    
    Args:
        video_file: Uploaded video file
        script_text: Recap script text
        voiceover_file: Optional voiceover audio file
        threshold: Scene detection threshold
        target_duration: Target video duration
        use_ai: Whether to use AI matching
        api_key: Gemini API key (if using AI)
    """
    st.session_state.processing = True
    progress_placeholder = st.empty()
    status_placeholder = st.empty()
    
    try:
        # Step 1: Save uploaded files
        with status_placeholder.container():
            st.info("📥 Saving files...")
        
        video_path = save_upload(video_file)
        if not validate_video_file(video_path):
            return
        
        if voiceover_file:
            voiceover_path = save_upload(voiceover_file)
        else:
            voiceover_path = None
        
        # Step 2: Detect scenes
        with status_placeholder.container():
            st.info("🎬 Detecting scenes...")
        
        scene_detector = SceneDetector(threshold=threshold)
        scenes = scene_detector.detect_scenes(video_path)
        scenes = scene_detector.filter_short_scenes(min_duration=MIN_CLIP_DURATION)
        
        if not scenes:
            st.error("No scenes detected. Try adjusting sensitivity threshold.")
            return
        
        st.success(f"✅ Found {len(scenes)} scenes")
        
        # Step 3: Parse script
        with status_placeholder.container():
            st.info("📝 Analyzing script...")
        
        script_parser = ScriptParser()
        segments = script_parser.parse_script(script_text)
        
        if not segments:
            st.error("Failed to parse script.")
            return
        
        st.success(f"✅ Split script into {len(segments)} segments")
        
        # Step 4: Match scenes to script
        with status_placeholder.container():
            st.info("🔗 Matching scenes to script...")
        
        scene_matcher = SceneMatcher(video_path, api_key if use_ai else None)
        
        if use_ai and api_key:
            matched_clips = scene_matcher.ai_match(segments, scenes, target_duration)
        else:
            matched_clips = scene_matcher.simple_match(segments, scenes, target_duration)
        
        st.success(f"✅ Matched {len(matched_clips)} clips")
        
        # Step 5: Assemble video
        with status_placeholder.container():
            st.info("🎥 Assembling video... (this may take several minutes)")
        
        assembler = VideoAssembler(video_path)
        clips = []
        
        for i, clip_info in enumerate(matched_clips):
            clip = assembler.create_clip(clip_info['start'], clip_info['end'])
            if clip:
                clips.append(clip)
            progress_pct = int((i + 1) / len(matched_clips) * 100)
            progress_placeholder.progress(progress_pct, text=f"Creating clips: {progress_pct}%")
        
        if not clips:
            st.error("Failed to create video clips.")
            return
        
        # Concatenate clips
        final_video = assembler.concatenate_clips(clips, use_transitions=True)
        
        if not final_video:
            st.error("Failed to concatenate clips.")
            return
        
        # Export video
        temp_output = os.path.join(TEMP_DIR, "recap_video.mp4")
        success = assembler.export_video(final_video, temp_output)
        
        if not success:
            st.error("Failed to export video.")
            return
        
        # Step 6: Add voiceover if provided
        if voiceover_path:
            with status_placeholder.container():
                st.info("🎵 Syncing voiceover...")
            
            final_output = os.path.join(TEMP_DIR, "final_recap.mp4")
            success = AudioSynchronizer.sync_audio_to_video(temp_output, voiceover_path, final_output)
            
            if success:
                st.session_state.output_video = final_output
            else:
                st.warning("Voiceover sync failed. Using video without voiceover.")
                st.session_state.output_video = temp_output
        else:
            st.session_state.output_video = temp_output
        
        # Display results
        with status_placeholder.container():
            st.success("✅ Recap video created successfully!")
        
        progress_placeholder.progress(100, text="Complete: 100%")
        
        # Display video info
        col1, col2, col3 = st.columns(3)
        with col1:
            st.metric("Total Clips", len(matched_clips))
        with col2:
            duration_mins = final_video.duration / 60
            st.metric("Duration", f"{duration_mins:.1f} min")
        with col3:
            file_size_mb = os.path.getsize(st.session_state.output_video) / (1024 * 1024)
            st.metric("File Size", f"{file_size_mb:.1f} MB")
        
        # Display video
        st.video(st.session_state.output_video)
        
        # Download button
        with open(st.session_state.output_video, 'rb') as f:
            st.download_button(
                label="⬇️ Download Recap Video",
                data=f,
                file_name="movie_recap.mp4",
                mime="video/mp4"
            )
        
    except Exception as e:
        st.error(f"Processing failed: {str(e)}")
    
    finally:
        st.session_state.processing = False


def main():
    """Main Streamlit application."""
    st.set_page_config(
        page_title="Auto-Recap Builder",
        page_icon="🎬",
        layout="wide",
        initial_sidebar_state="expanded"
    )
    
    initialize_session_state()
    
    # Header
    st.title("🎬 Auto-Recap Builder")
    st.markdown("Automatically create movie recap videos from full-length films")
    
    # Sidebar for settings
    with st.sidebar:
        st.header("⚙️ Settings")
        
        threshold = st.slider(
            "Scene Detection Sensitivity",
            min_value=15.0,
            max_value=40.0,
            value=DEFAULT_SCENE_THRESHOLD,
            step=0.5,
            help="Lower = more scenes detected (more granular cuts)"
        )
        
        target_duration = st.slider(
            "Target Duration (seconds)",
            min_value=300,
            max_value=1800,
            value=DEFAULT_TARGET_DURATION,
            step=60,
            help="Desired length of final recap video"
        )
        
        use_ai = st.checkbox(
            "Use AI Matching",
            value=False,
            help="Enable Gemini Vision API for intelligent scene-to-script matching"
        )
        
        if use_ai:
            api_key = st.text_input(
                "Gemini API Key",
                type="password",
                help="Get from: https://makersuite.google.com/app/apikey"
            )
        else:
            api_key = None
        
        st.divider()
        st.markdown("**Processing Info:**")
        st.info(
            "• Processing time depends on video length\n"
            "• Typical 2-hour movie: 5-15 minutes\n"
            "• AI matching is slower but more accurate"
        )
    
    # Main content area
    col1, col2 = st.columns(2)
    
    with col1:
        st.subheader("📹 Video File")
        video_file = st.file_uploader(
            "Upload Movie File",
            type=SUPPORTED_VIDEO_FORMATS,
            help="Supported: MP4, AVI, MOV, MKV, FLV, WMV"
        )
    
    with col2:
        st.subheader("🎵 Voiceover (Optional)")
        voiceover_file = st.file_uploader(
            "Upload Voiceover",
            type=SUPPORTED_AUDIO_FORMATS,
            help="Supported: MP3, WAV, AAC, M4A"
        )
    
    st.subheader("📝 Recap Script")
    script_text = st.text_area(
        "Paste Your Recap Script",
        height=250,
        placeholder="Enter the recap script. Split by paragraphs or sentences.\n\nExample:\nSoon after his brother's mysterious death, Luke discovers an old photograph...\n\nDesperate to uncover the truth, he begins investigating local records...",
        help="Paste your full recap script. Longer scripts = more detailed recap."
    )
    
    # Generate button
    if st.button("🚀 Generate Recap Video", size="lg", disabled=st.session_state.processing):
        if not video_file:
            st.error("❌ Please upload a video file")
        elif not script_text.strip():
            st.error("❌ Please enter recap script text")
        else:
            if use_ai and not api_key:
                st.error("❌ Please provide Gemini API key for AI matching")
            else:
                generate_recap(
                    video_file,
                    script_text,
                    voiceover_file,
                    threshold,
                    target_duration,
                    use_ai,
                    api_key
                )
    
    # Help section
    with st.expander("❓ How it works"):
        st.markdown("""
        **Step-by-step process:**
        
        1. **Scene Detection**: Analyzes the video to find all scene transitions
        2. **Script Parsing**: Splits your recap text into logical segments
        3. **Scene Matching**: Maps each script segment to corresponding video scenes
        4. **Video Assembly**: Extracts clips and concatenates them with smooth transitions
        5. **Voiceover Sync**: (Optional) Overlays voiceover and adjusts timing
        
        **Tips for best results:**
        
        - **Script Structure**: Use clear paragraphs to separate main points
        - **Script Length**: Aim for 1-5 sentences per paragraph
        - **Sensitivity**: Lower threshold = more frequent cuts (better for action scenes)
        - **AI Matching**: Much slower but produces more thematically relevant clips
        - **Voiceover**: Ensure audio is clear and well-paced
        """)
    
    # Footer
    st.divider()
    st.markdown("""
    <div style='text-align: center; color: #888; font-size: 0.85em;'>
    🎬 Auto-Recap Builder • Powered by MoviePy & Streamlit<br>
    © 2024 All rights reserved
    </div>
    """, unsafe_allow_html=True)


if __name__ == "__main__":
    main()
