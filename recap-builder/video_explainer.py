"""
🎬 AI Video Explainer & Auto-Editor
Analyzes videos using AI and creates professional explainer videos with auto-editing.

Features:
- YouTube URL or file upload support
- AI analysis with Ollama (local) + Gemini (cloud) fallback
- Multi-language script generation
- Multiple format options (narrative, documentary, tutorial, etc)
- Custom script input support
- Automatic video editing with timestamps
- Title cards and text overlays

Usage:
    pip install -r requirements_video_explainer.txt
    streamlit run video_explainer.py

Requires:
    - FFmpeg installed and in PATH
    - Ollama running (optional, for local processing)
    - Gemini API key (for fallback/enhanced features)
"""

import os
import tempfile
import shutil
import json
import re
import time
from pathlib import Path
from typing import List, Dict, Optional, Tuple
import subprocess
import urllib.parse

# Core libraries
import streamlit as st
import numpy as np
from datetime import datetime

# Video processing
from moviepy.editor import VideoFileClip, concatenate_videoclips, TextClip, CompositeVideoClip
import cv2

# AI/LLM
import google.generativeai as genai
import requests

# Video download
import yt_dlp

from PIL import Image
import io


# ==================== CONFIGURATION ====================

SUPPORTED_FORMATS = ['mp4', 'avi', 'mov', 'mkv', 'flv', 'wmv', 'webm']
SUPPORTED_AUDIO = ['mp3', 'wav', 'aac', 'm4a']
TEMP_DIR = os.path.join(tempfile.gettempdir(), 'video_explainer')
OLLAMA_HOST = "http://localhost:11434"
OLLAMA_MODEL = "llama2"  # or "mistral", "neural-chat", etc

ANALYSIS_TYPES = {
    "comprehensive": "Detailed analysis with script and timestamps",
    "summary": "Concise summary of main points",
    "keypoints": "Key moments with importance scoring",
    "tutorial": "Step-by-step guide format",
    "documentary": "Documentary-style narration",
}

FORMAT_TYPES = {
    "narrative": "Story-driven, chronological narrative",
    "documentary": "Educational documentary style",
    "tutorial": "Step-by-step instructional",
    "highlights": "Fast-paced highlight reel",
    "analytical": "Deep analytical breakdown",
}

LANGUAGES = {
    "en": "English",
    "es": "Español",
    "fr": "Français",
    "de": "Deutsch",
    "it": "Italiano",
    "pt": "Português",
    "ru": "Русский",
    "ja": "日本語",
    "zh": "中文",
    "ko": "한국어",
}


# ==================== UTILITY FUNCTIONS ====================

def ensure_temp_dir():
    """Create temporary directory."""
    os.makedirs(TEMP_DIR, exist_ok=True)


def cleanup_temp_files():
    """Clean up temporary files."""
    try:
        if os.path.exists(TEMP_DIR):
            shutil.rmtree(TEMP_DIR)
            os.makedirs(TEMP_DIR, exist_ok=True)
    except Exception as e:
        print(f"Cleanup warning: {e}")


def check_ffmpeg() -> bool:
    """Check if FFmpeg is installed."""
    try:
        result = subprocess.run(['ffmpeg', '-version'], 
                              capture_output=True, 
                              timeout=5)
        return result.returncode == 0
    except:
        return False


def check_ollama() -> bool:
    """Check if Ollama is running and accessible."""
    try:
        response = requests.get(f"{OLLAMA_HOST}/api/tags", timeout=2)
        return response.status_code == 200
    except:
        return False


# ==================== VIDEO ACQUISITION MODULE ====================

class VideoAcquisition:
    """Handle video downloading and input processing."""
    
    @staticmethod
    def validate_youtube_url(url: str) -> bool:
        """Validate YouTube URL format."""
        youtube_patterns = [
            'youtube.com/watch?v=',
            'youtu.be/',
            'youtube.com/shorts/',
            'youtube.com/embed/'
        ]
        return any(pattern in url for pattern in youtube_patterns)
    
    @staticmethod
    def get_video_metadata(url: str) -> Dict:
        """Extract video metadata without downloading."""
        try:
            ydl_opts = {
                'quiet': True,
                'no_warnings': True,
                'extract_flat': 'in_playlist'
            }
            
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(url, download=False)
                return {
                    'title': info.get('title', 'Unknown'),
                    'duration': info.get('duration', 0),
                    'uploader': info.get('uploader', 'Unknown'),
                    'description': info.get('description', '')[:500],
                    'thumbnail': info.get('thumbnail', ''),
                    'view_count': info.get('view_count', 0),
                    'like_count': info.get('like_count', 0),
                }
        except Exception as e:
            st.error(f"Failed to get metadata: {e}")
            return {}
    
    @staticmethod
    def download_youtube_video(url: str, output_path: str = TEMP_DIR) -> str:
        """Download YouTube video using yt-dlp."""
        try:
            ydl_opts = {
                'format': 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
                'merge_output_format': 'mp4',
                'outtmpl': os.path.join(output_path, '%(title)s.%(ext)s'),
                'noplaylist': True,
                'quiet': False,
                'no_warnings': False,
                'progress_hooks': [lambda d: None],  # Silent progress
            }
            
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(url, download=True)
                filename = ydl.prepare_filename(info)
                return filename
        except Exception as e:
            st.error(f"Download failed: {e}")
            return None
    
    @staticmethod
    def save_uploaded_file(uploaded_file) -> str:
        """Save uploaded file to temp directory."""
        ensure_temp_dir()
        file_path = os.path.join(TEMP_DIR, uploaded_file.name)
        with open(file_path, 'wb') as f:
            f.write(uploaded_file.getbuffer())
        return file_path
    
    @staticmethod
    def get_video_duration(video_path: str) -> float:
        """Get video duration in seconds."""
        try:
            video = VideoFileClip(video_path)
            duration = video.duration
            video.close()
            return duration
        except:
            return 0


# ==================== AI ANALYSIS MODULE ====================

class VideoAnalyzer:
    """Analyze videos using Ollama (local) or Gemini (cloud)."""
    
    def __init__(self, gemini_key: Optional[str] = None):
        """Initialize analyzer."""
        self.gemini_key = gemini_key
        self.use_ollama = check_ollama()
        self.use_gemini = bool(gemini_key)
        
        if gemini_key:
            genai.configure(api_key=gemini_key)
    
    def analyze_with_ollama(self, video_path: str, prompt: str, 
                          analysis_type: str = "comprehensive") -> str:
        """Analyze using local Ollama model."""
        try:
            # For file-based analysis, create a text description first
            # (Ollama doesn't natively support video, so we use Gemini for that)
            # This is a fallback for text generation only
            
            response = requests.post(
                f"{OLLAMA_HOST}/api/generate",
                json={
                    "model": OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "temperature": 0.7,
                }
            )
            
            if response.status_code == 200:
                return response.json()['response']
            else:
                st.warning("Ollama analysis failed, falling back to Gemini")
                return None
                
        except Exception as e:
            st.warning(f"Ollama error: {e}. Using Gemini...")
            return None
    
    def analyze_with_gemini(self, video_path: str, analysis_type: str = "comprehensive",
                           format_type: str = "narrative", language: str = "en",
                           custom_prompt: Optional[str] = None) -> str:
        """Analyze using Gemini Vision API."""
        try:
            if not self.use_gemini:
                st.error("Gemini API key not configured")
                return None
            
            # Upload video to Gemini
            st.info("Uploading video to Gemini for analysis (may take 1-2 minutes)...")
            
            video_file = genai.upload_file(path=video_path)
            
            # Wait for processing
            while video_file.state.name == "PROCESSING":
                time.sleep(2)
                video_file = genai.get_file(video_file.name)
            
            if video_file.state.name == "FAILED":
                st.error("Gemini video processing failed")
                return None
            
            # Generate analysis prompt
            if custom_prompt:
                analysis_prompt = custom_prompt
            else:
                analysis_prompt = self._generate_analysis_prompt(
                    analysis_type, format_type, language
                )
            
            # Get analysis from Gemini
            model = genai.GenerativeModel('gemini-2.5-flash')
            response = model.generate_content([video_file, analysis_prompt])
            
            return response.text
            
        except Exception as e:
            st.error(f"Gemini analysis failed: {e}")
            return None
    
    def analyze_youtube_direct(self, url: str, analysis_type: str = "comprehensive",
                              format_type: str = "narrative", language: str = "en",
                              custom_prompt: Optional[str] = None) -> str:
        """Analyze YouTube video directly without download."""
        try:
            if not self.use_gemini:
                st.error("Gemini API key required for YouTube analysis")
                return None
            
            if custom_prompt:
                prompt = custom_prompt
            else:
                prompt = self._generate_youtube_prompt(
                    url, analysis_type, format_type, language
                )
            
            model = genai.GenerativeModel('gemini-2.5-flash')
            response = model.generate_content(prompt)
            
            return response.text
            
        except Exception as e:
            st.error(f"YouTube analysis failed: {e}")
            return None
    
    def _generate_analysis_prompt(self, analysis_type: str, format_type: str, 
                                 language: str) -> str:
        """Generate analysis prompt based on parameters."""
        lang_instruction = f"Respond in {LANGUAGES.get(language, 'English')}."
        
        prompts = {
            "comprehensive": f"""
                Analyze this entire video comprehensively:
                
                REQUIRED OUTPUT FORMAT:
                
                ## VIDEO OVERVIEW
                (2-3 sentences about the video content and purpose)
                
                ## TIMELINE WITH TIMESTAMPS
                Break down the video into segments with exact timestamps (MM:SS):
                - [00:00-00:30] - Brief description
                - [00:30-01:45] - Next segment description
                (Continue for entire video)
                
                ## KEY MOMENTS (with timestamps)
                List the most important or interesting parts:
                1. [HH:MM:SS] - Description and why it matters
                2. [HH:MM:SS] - Description and why it matters
                
                ## VISUAL ELEMENTS
                Describe what's shown: people, objects, settings, text, graphics
                
                ## COMPLETE SCRIPT/EXPLANATION
                Write a detailed script that captures everything important.
                Someone should understand the video without watching it.
                
                Format: {FORMAT_TYPES.get(format_type, 'narrative')}
                {lang_instruction}
            """,
            
            "summary": f"""
                Create a concise summary of this video (500-800 words):
                
                Include:
                - Main topic and purpose
                - Key points in chronological order
                - Timestamps for major sections
                - Conclusion or main takeaway
                
                Format: {FORMAT_TYPES.get(format_type, 'narrative')}
                {lang_instruction}
            """,
            
            "keypoints": f"""
                Extract the most important moments with exact timestamps:
                
                For EACH key moment provide:
                - Timestamp (MM:SS or HH:MM:SS)
                - What happens visually
                - What is said/explained
                - Why it's important
                - Importance score (1-10)
                
                Focus on: key explanations, demonstrations, important info, memorable moments
                Skip: long intros/outros, repetition, filler content
                
                {lang_instruction}
            """,
            
            "tutorial": f"""
                Create a step-by-step guide from this tutorial video:
                
                Include:
                1. Tools/materials needed (if applicable)
                2. Step-by-step instructions with timestamps [MM:SS]
                3. Common mistakes to avoid
                4. Tips and tricks
                5. Expected results
                
                Make it clear enough to follow along independently.
                {lang_instruction}
            """,
            
            "documentary": f"""
                Analyze this video in documentary style:
                
                Provide:
                - Documentary-style narration
                - Key segments with timestamps
                - Historical or contextual information
                - Themes and significance
                - Conclusion
                
                Write as a documentary script that could be read aloud.
                {lang_instruction}
            """
        }
        
        return prompts.get(analysis_type, prompts["comprehensive"])
    
    def _generate_youtube_prompt(self, url: str, analysis_type: str, 
                                format_type: str, language: str) -> str:
        """Generate prompt for YouTube video analysis."""
        lang_instruction = f"Respond in {LANGUAGES.get(language, 'English')}."
        
        base_prompt = f"""
            Analyze this YouTube video: {url}
            
            Watch the ENTIRE video and provide analysis in {format_type} format.
            {lang_instruction}
        """
        
        if analysis_type == "comprehensive":
            return base_prompt + """
            
            Provide:
            1. Video Overview (purpose, target audience)
            2. Complete Timeline with Timestamps (MM:SS format)
            3. Key Moments (importance-ranked)
            4. Full Script/Explanation
            
            Use timestamps for all segments.
            """
        
        elif analysis_type == "summary":
            return base_prompt + "Create a 500-800 word summary with key timestamps."
        
        elif analysis_type == "keypoints":
            return base_prompt + """
            Extract 5-10 most important moments with:
            - Timestamp (MM:SS)
            - Description
            - Importance (1-10)
            - Why it matters
            """
        
        elif analysis_type == "tutorial":
            return base_prompt + "Create a step-by-step guide with all timestamps."
        
        elif analysis_type == "documentary":
            return base_prompt + "Create documentary-style narration with timestamps."
        
        return base_prompt
    
    def identify_editing_segments(self, analysis: str) -> List[Dict]:
        """Extract timestamps and create editing recommendations."""
        try:
            # Use regex to find all timestamps
            timestamp_pattern = r'\[?(\d{1,2}):(\d{2})(?::(\d{2}))?\]?'
            
            matches = re.finditer(timestamp_pattern, analysis)
            segments = []
            
            for match in matches:
                hours = int(match.group(1)) if match.group(3) else 0
                minutes = int(match.group(2)) if match.group(3) else int(match.group(1))
                seconds = int(match.group(3)) if match.group(3) else int(match.group(2))
                
                # Find text around this timestamp
                start_pos = max(0, match.start() - 100)
                end_pos = min(len(analysis), match.end() + 200)
                context = analysis[start_pos:end_pos]
                
                segments.append({
                    'start_time': f"{hours:02d}:{minutes:02d}:{seconds:02d}",
                    'timestamp_seconds': hours * 3600 + minutes * 60 + seconds,
                    'description': context.strip()[:200],
                    'importance': 7,
                    'reason': 'Extracted from analysis'
                })
            
            # Remove duplicates and sort
            segments = sorted(list({s['timestamp_seconds']: s for s in segments}.values()),
                            key=lambda x: x['timestamp_seconds'])
            
            # Pair timestamps as start/end
            paired_segments = []
            for i in range(len(segments) - 1):
                current = segments[i]
                next_seg = segments[i + 1]
                
                paired_segments.append({
                    'start_time': current['start_time'],
                    'end_time': next_seg['start_time'],
                    'description': current['description'],
                    'importance': current['importance'],
                    'reason': current['reason']
                })
            
            return paired_segments if paired_segments else self._create_default_segments(analysis)
            
        except Exception as e:
            st.warning(f"Segment extraction failed: {e}")
            return self._create_default_segments(analysis)
    
    def _create_default_segments(self, analysis: str) -> List[Dict]:
        """Create default segments from analysis text."""
        # Split analysis into paragraphs and create uniform segments
        paragraphs = [p.strip() for p in analysis.split('\n\n') if p.strip()]
        
        return [{
            'start_time': f"00:{i*5:02d}:00",
            'end_time': f"00:{(i+1)*5:02d}:00",
            'description': p[:200],
            'importance': 5,
            'reason': 'Auto-generated segment'
        } for i, p in enumerate(paragraphs[:10])]


# ==================== VIDEO EDITING MODULE ====================

class ScriptBasedEditor:
    """Edit videos based on AI analysis and timestamps."""
    
    def __init__(self, video_path: str):
        """Initialize editor."""
        try:
            self.video = VideoFileClip(video_path)
            self.duration = self.video.duration
            self.size = self.video.size
            self.fps = self.video.fps
        except Exception as e:
            st.error(f"Failed to load video: {e}")
            self.video = None
    
    @staticmethod
    def timestamp_to_seconds(timestamp: str) -> float:
        """Convert timestamp to seconds."""
        try:
            parts = str(timestamp).strip().split(':')
            
            if len(parts) == 3:  # HH:MM:SS
                return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
            elif len(parts) == 2:  # MM:SS
                return int(parts[0]) * 60 + float(parts[1])
            else:  # Seconds
                return float(parts[0])
        except:
            return 0.0
    
    def create_highlight_reel(self, segments: List[Dict], 
                             add_titles: bool = True,
                             add_numbers: bool = True) -> Optional:
        """Create highlight reel from segments."""
        if not self.video:
            return None
        
        try:
            clips = []
            
            for i, segment in enumerate(segments):
                start = self.timestamp_to_seconds(segment.get('start_time', '0:00'))
                end = self.timestamp_to_seconds(segment.get('end_time', '0:30'))
                
                # Ensure valid range
                start = max(0, min(start, self.duration))
                end = max(start + 0.5, min(end, self.duration))
                
                clip = self.video.subclip(start, end)
                
                # Add title card
                if add_titles and i > 0:
                    title = f"Chapter {i}" if add_numbers else segment.get('description', '')[:40]
                    title_clip = self._create_title_card(title, duration=2)
                    clips.append(title_clip)
                
                clips.append(clip)
            
            if not clips:
                st.error("No valid clips created")
                return None
            
            final = concatenate_videoclips(clips, method="compose")
            return final
            
        except Exception as e:
            st.error(f"Highlight reel creation failed: {e}")
            return None
    
    def _create_title_card(self, text: str, duration: float = 3) -> Optional:
        """Create a title card."""
        try:
            txt_clip = TextClip(
                text,
                fontsize=60,
                color='white',
                bg_color='black',
                size=self.size,
                method='caption',
                font='Arial-Bold'
            ).set_duration(duration)
            
            return txt_clip
        except Exception as e:
            st.warning(f"Title card creation failed: {e}")
            return None
    
    def export_video(self, clip, output_path: str, quality: str = "medium") -> Optional[str]:
        """Export final video."""
        try:
            quality_settings = {
                "low": {"bitrate": "500k", "fps": 24},
                "medium": {"bitrate": "2000k", "fps": 30},
                "high": {"bitrate": "5000k", "fps": 30},
                "ultra": {"bitrate": "10000k", "fps": 60}
            }
            
            settings = quality_settings.get(quality, quality_settings["medium"])
            
            clip.write_videofile(
                output_path,
                codec='libx264',
                audio_codec='aac',
                bitrate=settings['bitrate'],
                fps=settings['fps'],
                preset='medium',
                verbose=False,
                logger=None
            )
            
            return output_path if os.path.exists(output_path) else None
            
        except Exception as e:
            st.error(f"Export failed: {e}")
            return None
    
    def close(self):
        """Clean up resources."""
        if self.video:
            self.video.close()


# ==================== STREAMLIT UI ====================

def initialize_session_state():
    """Initialize session state variables."""
    if 'analyzed_content' not in st.session_state:
        st.session_state.analyzed_content = None
    if 'segments' not in st.session_state:
        st.session_state.segments = None
    if 'processing' not in st.session_state:
        st.session_state.processing = False


def main():
    """Main Streamlit application."""
    st.set_page_config(
        page_title="AI Video Explainer",
        page_icon="🎬",
        layout="wide",
        initial_sidebar_state="expanded"
    )
    
    initialize_session_state()
    
    # Check dependencies
    if not check_ffmpeg():
        st.error("❌ FFmpeg not found. Please install FFmpeg from https://ffmpeg.org/")
        return
    
    # Header
    st.title("🎬 AI Video Explainer & Auto-Editor")
    st.markdown("""
    Analyze any video with AI and automatically create polished explainer videos.
    
    **Features:**
    - 📹 YouTube URL or file upload support
    - 🤖 AI analysis (Ollama local + Gemini cloud)
    - 🌍 Multi-language script generation
    - 📋 Multiple format options
    - ✂️ Automatic video editing
    - 📝 Custom script support
    """)
    
    # Sidebar settings
    with st.sidebar:
        st.header("⚙️ Configuration")
        
        # AI Provider
        st.subheader("AI Provider")
        ollama_available = check_ollama()
        gemini_available = False
        
        gemini_key = st.text_input(
            "Gemini API Key (Optional)",
            type="password",
            help="Get from: ai.google.dev"
        )
        
        if gemini_key:
            gemini_available = True
        
        # Analysis settings
        st.subheader("Analysis Settings")
        analysis_type = st.selectbox(
            "Analysis Type",
            list(ANALYSIS_TYPES.keys()),
            format_func=lambda x: f"{x.title()} - {ANALYSIS_TYPES[x]}"
        )
        
        format_type = st.selectbox(
            "Output Format",
            list(FORMAT_TYPES.keys()),
            format_func=lambda x: f"{x.title()} - {FORMAT_TYPES[x]}"
        )
        
        language = st.selectbox(
            "Language",
            list(LANGUAGES.keys()),
            format_func=lambda x: LANGUAGES[x]
        )
        
        # Editing settings
        st.subheader("Editing Settings")
        add_titles = st.checkbox("Add title cards", value=True)
        add_numbers = st.checkbox("Add chapter numbers", value=True)
        export_quality = st.selectbox(
            "Export Quality",
            ["low", "medium", "high", "ultra"],
            format_func=str.title
        )
        
        # Provider info
        st.divider()
        st.subheader("📡 Provider Status")
        col1, col2 = st.columns(2)
        with col1:
            if ollama_available:
                st.success("✅ Ollama (Local)")
            else:
                st.warning("⚠️ Ollama not running")
        
        with col2:
            if gemini_available:
                st.success("✅ Gemini API")
            else:
                st.info("ℹ️ Add API key above")
        
        if not gemini_available and not ollama_available:
            st.error("❌ No AI provider configured. Add Gemini API key or start Ollama.")
            return
    
    # Main content
    col1, col2 = st.columns([2, 1])
    
    with col1:
        st.subheader("📹 Input Source")
        input_method = st.radio(
            "Choose input:",
            ["YouTube URL", "Upload Video"],
            horizontal=True
        )
        
        if input_method == "YouTube URL":
            youtube_url = st.text_input(
                "YouTube URL",
                placeholder="https://www.youtube.com/watch?v=..."
            )
            
            if youtube_url:
                if VideoAcquisition.validate_youtube_url(youtube_url):
                    # Show preview
                    st.video(youtube_url)
                    
                    # Show metadata button
                    if st.button("📊 Preview Info"):
                        with st.spinner("Fetching metadata..."):
                            metadata = VideoAcquisition.get_video_metadata(youtube_url)
                            if metadata:
                                col_a, col_b, col_c = st.columns(3)
                                with col_a:
                                    st.metric("Duration", f"{int(metadata['duration']//60)} min")
                                with col_b:
                                    st.metric("Channel", metadata['uploader'][:30])
                                with col_c:
                                    st.metric("Views", f"{metadata['view_count']:,}")
                    
                    video_source = ("youtube", youtube_url)
                else:
                    st.error("Invalid YouTube URL")
                    video_source = None
            else:
                video_source = None
        
        else:  # File upload
            uploaded_file = st.file_uploader(
                "Upload video file",
                type=SUPPORTED_FORMATS
            )
            
            if uploaded_file:
                st.video(uploaded_file)
                video_source = ("file", uploaded_file)
            else:
                video_source = None
    
    with col2:
        st.subheader("📝 Script Options")
        
        use_custom_script = st.checkbox("Use custom script")
        
        if use_custom_script:
            custom_script = st.text_area(
                "Enter your script",
                height=200,
                placeholder="Provide your own script or instructions for analysis..."
            )
        else:
            custom_script = None
        
        st.subheader("ℹ️ Analysis Type")
        st.info(f"**{analysis_type.title()}** mode selected")
    
    # Main action button
    if st.button("🚀 Analyze & Create Video", type="primary", use_container_width=True):
        if not video_source:
            st.error("Please provide a video")
            return
        
        if not gemini_available:
            st.error("Gemini API key required")
            return
        
        # Create tabs for output
        tab1, tab2, tab3 = st.tabs(["📊 Analysis", "✂️ Editing Plan", "🎬 Output"])
        
        try:
            # Step 1: Acquire video
            st.info("Step 1/4: Preparing video...")
            
            if video_source[0] == "youtube":
                video_path = VideoAcquisition.download_youtube_video(video_source[1])
                if not video_path:
                    st.error("Failed to download YouTube video")
                    return
            else:
                video_path = VideoAcquisition.save_uploaded_file(video_source[1])
            
            st.success("✅ Video ready")
            
            # Step 2: AI Analysis
            st.info("Step 2/4: AI analyzing video... (1-3 minutes)")
            
            analyzer = VideoAnalyzer(gemini_key if gemini_available else None)
            
            if video_source[0] == "youtube":
                analysis = analyzer.analyze_youtube_direct(
                    video_source[1],
                    analysis_type=analysis_type,
                    format_type=format_type,
                    language=language,
                    custom_prompt=custom_script
                )
            else:
                analysis = analyzer.analyze_with_gemini(
                    video_path,
                    analysis_type=analysis_type,
                    format_type=format_type,
                    language=language,
                    custom_prompt=custom_script
                )
            
            if not analysis:
                st.error("Analysis failed")
                return
            
            st.session_state.analyzed_content = analysis
            st.success("✅ Analysis complete")
            
            # Display analysis
            with tab1:
                st.markdown("### 📄 AI-Generated Content")
                st.markdown(analysis)
                
                st.download_button(
                    "💾 Download Script",
                    analysis,
                    file_name=f"script_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt",
                    mime="text/plain"
                )
            
            # Step 3: Extract segments
            st.info("Step 3/4: Identifying key moments...")
            
            segments = analyzer.identify_editing_segments(analysis)
            st.session_state.segments = segments
            
            with tab2:
                st.markdown(f"### ✂️ Identified {len(segments)} Key Segments")
                
                for i, seg in enumerate(segments[:10], 1):
                    with st.expander(f"Segment {i}: {seg['start_time']} → {seg['end_time']}"):
                        st.write(f"**Description:** {seg['description']}")
                        st.write(f"**Importance:** {seg['importance']}/10")
                        st.write(f"**Reason:** {seg['reason']}")
            
            st.success("✅ Segments identified")
            
            # Step 4: Create edited video
            st.info("Step 4/4: Creating edited video... (5-15 minutes)")
            
            editor = ScriptBasedEditor(video_path)
            
            if editor.video:
                edited_clip = editor.create_highlight_reel(
                    segments,
                    add_titles=add_titles,
                    add_numbers=add_numbers
                )
                
                if edited_clip:
                    output_path = os.path.join(
                        TEMP_DIR,
                        f"explained_video_{datetime.now().strftime('%Y%m%d_%H%M%S')}.mp4"
                    )
                    
                    export_path = editor.export_video(
                        edited_clip,
                        output_path,
                        quality=export_quality
                    )
                    
                    if export_path:
                        st.success("✅ Video created!")
                        
                        with tab3:
                            st.markdown("### 🎬 Final Video")
                            st.video(export_path)
                            
                            # Download button
                            with open(export_path, 'rb') as f:
                                st.download_button(
                                    "⬇️ Download Video",
                                    f,
                                    file_name=f"explainer_{datetime.now().strftime('%Y%m%d_%H%M%S')}.mp4",
                                    mime="video/mp4",
                                    use_container_width=True
                                )
                            
                            # Video stats
                            file_size = os.path.getsize(export_path) / (1024 * 1024)
                            st.info(f"📊 File size: {file_size:.1f} MB | Duration: {edited_clip.duration:.0f}s")
                    else:
                        st.error("Video export failed")
                else:
                    st.error("Failed to create edited video")
                
                editor.close()
            else:
                st.error("Failed to load video for editing")
        
        except Exception as e:
            st.error(f"Processing failed: {e}")
    
    # Help section
    with st.expander("❓ How to use"):
        st.markdown("""
        **1. Choose Input Source**
        - YouTube URL: Paste a YouTube link (no download needed for analysis)
        - Upload File: Upload MP4, AVI, MOV, etc.
        
        **2. Configure Analysis**
        - Select analysis type (comprehensive, summary, keypoints, etc.)
        - Choose output format (narrative, documentary, tutorial, etc.)
        - Select language for script generation
        - Optionally provide custom instructions
        
        **3. Review Results**
        - AI generates comprehensive analysis with timestamps
        - Key segments are automatically identified
        - Edited video is created with title cards
        
        **4. Download**
        - Download the script as text
        - Download the edited video as MP4
        
        **Tips:**
        - Gemini API required for best results
        - YouTube URLs are faster (no download needed)
        - Uploaded videos give more control
        - Custom scripts override AI analysis
        """)
    
    # Footer
    st.divider()
    st.markdown("""
    <div style='text-align: center; color: #888; font-size: 0.85em;'>
    🎬 AI Video Explainer & Auto-Editor<br>
    Powered by Gemini AI, MoviePy & Streamlit
    </div>
    """, unsafe_allow_html=True)


if __name__ == "__main__":
    main()
