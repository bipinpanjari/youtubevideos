#!/usr/bin/env python3
"""
Script-to-Video Alignment Helper
Uses Whisper for transcription and scenedetect for scene boundaries
"""

import json
import sys
import os
from pathlib import Path
from typing import List, Dict, Any
import subprocess

try:
    import whisper
    from scenedetect import detect, AdaptiveDetector, FrameTimecode
except ImportError as e:
    print(f"ERROR: Required package missing. Install with:", file=sys.stderr)
    print("pip install openai-whisper scenedetect[opencv]", file=sys.stderr)
    sys.exit(1)


def extract_transcript(video_path: str) -> List[Dict[str, Any]]:
    """
    Extract transcript from video using Whisper model.
    Returns list of segments with timestamps and confidence scores.
    """
    try:
        print(f"[Whisper] Loading model and transcribing: {video_path}", file=sys.stderr)
        
        # Load Whisper model (base model is good for speed/accuracy balance)
        model = whisper.load_model("base")
        
        # Transcribe with word-level timing
        result = model.transcribe(video_path, language="en", verbose=False)
        
        # Extract segments with timing information
        segments = []
        for segment in result.get("segments", []):
            segments.append({
                "text": segment["text"].strip(),
                "start": segment["start"],
                "end": segment["end"],
                "confidence": segment.get("confidence", 0.95)
            })
        
        print(f"[Whisper] Extracted {len(segments)} segments", file=sys.stderr)
        return segments
        
    except Exception as e:
        print(f"ERROR in extract_transcript: {e}", file=sys.stderr)
        raise


def detect_scenes(video_path: str, threshold: float = 27.0) -> List[Dict[str, Any]]:
    """
    Detect scene boundaries in video using adaptive scene detection.
    Returns list of scene segments with timing.
    """
    try:
        print(f"[SceneDetect] Analyzing scenes: {video_path}", file=sys.stderr)
        
        # Detect scenes using adaptive detector
        scenes = detect(video_path, AdaptiveDetector(threshold=threshold))
        
        if not scenes:
            print("[SceneDetect] No scenes detected, returning full video as one segment", file=sys.stderr)
            return [{
                "start": 0.0,
                "end": get_video_duration(video_path),
                "duration": get_video_duration(video_path),
                "description": "Full video (no scene boundaries detected)",
                "similarity": 1.0
            }]
        
        # Convert scene boundaries to segments
        segments = []
        for i, scene in enumerate(scenes):
            scene_start = scene[0].get_seconds()
            scene_end = scene[1].get_seconds() if i < len(scenes) - 1 else get_video_duration(video_path)
            
            segments.append({
                "start": scene_start,
                "end": scene_end,
                "duration": scene_end - scene_start,
                "description": f"Scene {i + 1}",
                "similarity": 1.0
            })
        
        print(f"[SceneDetect] Detected {len(segments)} scenes", file=sys.stderr)
        return segments
        
    except Exception as e:
        print(f"ERROR in detect_scenes: {e}", file=sys.stderr)
        raise


def get_video_duration(video_path: str) -> float:
    """
    Get total duration of video in seconds using ffprobe.
    """
    try:
        cmd = [
            "ffprobe",
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1:nokey=1",
            video_path
        ]
        result = subprocess.run(cmd, capture_output=True, text=True, check=True)
        return float(result.stdout.strip())
    except Exception as e:
        print(f"WARNING: Could not get video duration: {e}", file=sys.stderr)
        return 0.0


def main():
    """
    Handle command-line arguments and route to appropriate function.
    """
    if len(sys.argv) < 3:
        print("Usage: python align_script_video.py <command> <video_path> [args]", file=sys.stderr)
        print("Commands:", file=sys.stderr)
        print("  extract-transcript <video_path>", file=sys.stderr)
        print("  detect-scenes <video_path> [threshold=27.0]", file=sys.stderr)
        sys.exit(1)
    
    command = sys.argv[1]
    video_path = sys.argv[2]
    
    if not os.path.exists(video_path):
        print(f"ERROR: Video file not found: {video_path}", file=sys.stderr)
        sys.exit(1)
    
    try:
        if command == "extract-transcript":
            result = extract_transcript(video_path)
            print(json.dumps(result))
            
        elif command == "detect-scenes":
            threshold = float(sys.argv[3]) if len(sys.argv) > 3 else 27.0
            result = detect_scenes(video_path, threshold)
            print(json.dumps(result))
            
        else:
            print(f"ERROR: Unknown command: {command}", file=sys.stderr)
            sys.exit(1)
            
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
