#!/usr/bin/env python3
"""
Simple Content Converter Service
Runs as a separate microservice on port 5000
React frontend proxies requests to this service
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from urllib.parse import urlparse
import re

app = Flask(__name__)
CORS(app)

def extract_text_from_html(html_content):
    """Remove HTML tags and extract plain text"""
    # Remove script and style tags
    html = re.sub(r'<script[^>]*>.*?</script>', '', html_content, flags=re.DOTALL)
    html = re.sub(r'<style[^>]*>.*?</style>', '', html_content, flags=re.DOTALL)
    
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', html)
    
    # Decode HTML entities and clean up whitespace
    text = re.sub(r'\s+', ' ', text)
    text = text.strip()
    
    return text[:5000]  # Limit to 5000 chars

def extract_youtube_id(url):
    """Extract YouTube video ID from URL"""
    patterns = [
        r'(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)',
        r'youtube\.com\/embed\/([^&\n?#]+)',
        r'youtube\.com\/v\/([^&\n?#]+)'
    ]
    
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    return None

@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "service": "content-converter"})

@app.route('/fetch-content', methods=['POST'])
def fetch_content():
    """Fetch content from URL"""
    try:
        data = request.json
        url = data.get('url')
        
        if not url:
            return jsonify({"success": False, "error": "URL required"}), 400
        
        # Check if YouTube
        if 'youtube' in url or 'youtu.be' in url:
            video_id = extract_youtube_id(url)
            if not video_id:
                return jsonify({
                    "success": True,
                    "data": {
                        "content": "[YouTube video - transcript extraction not available in basic version]",
                        "title": "YouTube Video",
                        "metadata": {"type": "youtube", "url": url}
                    }
                })
            
            return jsonify({
                "success": True,
                "data": {
                    "content": f"[YouTube video ID: {video_id} - transcript extraction not available in basic version]",
                    "title": "YouTube Video",
                    "metadata": {"type": "youtube", "videoId": video_id, "url": url}
                }
            })
        
        # Fetch web content
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
            response = requests.get(url, timeout=10, headers=headers)
            response.raise_for_status()
            
            html = response.text
            text = extract_text_from_html(html)
            
            # Extract title
            title_match = re.search(r'<title[^>]*>([^<]+)</title>', html, re.IGNORECASE)
            title = title_match.group(1).strip() if title_match else "Web Content"
            
            domain = urlparse(url).hostname or "unknown"
            
            return jsonify({
                "success": True,
                "data": {
                    "content": text,
                    "title": title,
                    "metadata": {
                        "type": "web",
                        "url": url,
                        "domain": domain,
                        "contentLength": len(text),
                        "wordCount": len(text.split())
                    }
                }
            })
        except Exception as e:
            return jsonify({
                "success": False,
                "error": f"Failed to fetch URL: {str(e)}"
            }), 400
    
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Server error: {str(e)}"
        }), 500

@app.route('/summarize', methods=['POST'])
def summarize():
    """Generate summary from content"""
    try:
        data = request.json
        content = data.get('content', '')
        max_length = data.get('maxLength', 500)
        
        if not content:
            return jsonify({"success": False, "error": "Content required"}), 400
        
        # Simple extractive summarization
        sentences = re.split(r'[.!?]+', content)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        # Keep first 30% of sentences
        num_sentences = max(1, len(sentences) // 3)
        summary_sentences = sentences[:num_sentences]
        summary = ' '.join(summary_sentences)[:max_length]
        
        return jsonify({
            "success": True,
            "data": {
                "summary": summary or content[:max_length],
                "originalLength": len(content),
                "summaryLength": len(summary),
                "method": "extractive"
            }
        })
    
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/generate-qa', methods=['POST'])
def generate_qa():
    """Generate Q&A from content"""
    try:
        data = request.json
        content = data.get('content', '')
        num_questions = data.get('numQuestions', 5)
        
        if not content:
            return jsonify({"success": False, "error": "Content required"}), 400
        
        # Simple Q&A generation - extract key sentences
        sentences = re.split(r'[.!?]+', content)
        sentences = [s.strip() for s in sentences if s.strip() and len(s.strip()) > 20]
        
        qa_list = []
        for i, sentence in enumerate(sentences[:num_questions]):
            qa_list.append({
                "question": f"What is mentioned about: {sentence[:50]}?",
                "answer": sentence
            })
        
        return jsonify({
            "success": True,
            "data": {
                "qaList": qa_list,
                "count": len(qa_list)
            }
        })
    
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/languages', methods=['GET'])
def get_languages():
    """Get supported TTS languages"""
    languages = [
        {"code": "en-US", "name": "🇺🇸 English (US)"},
        {"code": "en-GB", "name": "🇬🇧 English (UK)"},
        {"code": "es-ES", "name": "🇪🇸 Spanish"},
        {"code": "fr-FR", "name": "🇫🇷 French"},
        {"code": "de-DE", "name": "🇩🇪 German"},
        {"code": "it-IT", "name": "🇮🇹 Italian"},
        {"code": "pt-BR", "name": "🇧🇷 Portuguese"},
        {"code": "ru-RU", "name": "🇷🇺 Russian"},
        {"code": "ja-JP", "name": "🇯🇵 Japanese"},
        {"code": "zh-CN", "name": "🇨🇳 Chinese"},
        {"code": "ko-KR", "name": "🇰🇷 Korean"},
        {"code": "hi-IN", "name": "🇮🇳 Hindi"},
        {"code": "ar-SA", "name": "🇸🇦 Arabic"}
    ]
    
    return jsonify({
        "success": True,
        "data": languages
    })

if __name__ == '__main__':
    print("🚀 Content Converter Service running on port 5000")
    app.run(host='127.0.0.1', port=5000, debug=False)
