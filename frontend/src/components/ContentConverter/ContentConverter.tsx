import { useState } from 'react';
import { Download, Loader, Volume2, Copy, FileText } from 'lucide-react';
import './ContentConverter.css';

interface QA {
  question: string;
  answer: string;
}

// Helper functions
function extractTextFromHTML(html: string): string {
  // Remove script and style tags
  let text = html.replace(/<script[^>]*>.*?<\/script>/gi, '');
  text = text.replace(/<style[^>]*>.*?<\/style>/gi, '');
  // Remove HTML tags
  text = text.replace(/<[^>]+>/g, '');
  // Decode HTML entities
  text = text.replace(/&amp;/g, '&');
  text = text.replace(/&lt;/g, '<');
  text = text.replace(/&gt;/g, '>');
  text = text.replace(/&quot;/g, '"');
  text = text.replace(/&#39;/g, "'");
  // Clean whitespace
  text = text.replace(/\s+/g, ' ').trim();
  return text.substring(0, 5000);
}

function generateSummary(content: string): string {
  const sentences = content.match(/[^.!?]+[.!?]+/g) || [];
  const count = Math.max(1, Math.floor(sentences.length / 3));
  return sentences.slice(0, count).join(' ').substring(0, 500);
}

function generateQA(content: string, numQuestions: number = 5): QA[] {
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
  const qa: QA[] = [];
  
  for (let i = 0; i < Math.min(numQuestions, sentences.length); i++) {
    const sentence = sentences[i].trim();
    qa.push({
      question: `What is mentioned about: "${sentence.substring(0, 50)}..."?`,
      answer: sentence
    });
  }
  
  return qa;
}

export default function ContentConverter() {
  const [url, setUrl] = useState('');
  const [content, setContent] = useState('');
  const [summary, setSummary] = useState('');
  const [qaList, setQaList] = useState<QA[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const LANGUAGES = [
    { code: 'en-US', name: '🇺🇸 English (US)' },
    { code: 'en-GB', name: '🇬🇧 English (UK)' },
    { code: 'es-ES', name: '🇪🇸 Spanish' },
    { code: 'fr-FR', name: '🇫🇷 French' },
    { code: 'de-DE', name: '🇩🇪 German' },
    { code: 'it-IT', name: '🇮🇹 Italian' },
    { code: 'pt-BR', name: '🇧🇷 Portuguese' },
    { code: 'ru-RU', name: '🇷🇺 Russian' },
    { code: 'ja-JP', name: '🇯🇵 Japanese' },
    { code: 'zh-CN', name: '🇨🇳 Chinese' },
    { code: 'ko-KR', name: '🇰🇷 Korean' },
    { code: 'hi-IN', name: '🇮🇳 Hindi' },
    { code: 'ar-SA', name: '🇸🇦 Arabic' }
  ];

  const fetchContent = async () => {
    if (!url.trim()) {
      setError('Please enter a valid URL');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Fetch the webpage
      const response = await fetch(`https://cors-anywhere.herokuapp.com/${url}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        }
      }).catch(() => 
        // Fallback: Try direct fetch (works for CORS-enabled sites)
        fetch(url)
      );

      if (!response.ok) throw new Error('Failed to fetch URL');
      
      const html = await response.text();
      const extractedContent = extractTextFromHTML(html);
      
      if (!extractedContent) {
        throw new Error('No content found at URL');
      }

      // Process content locally
      setContent(extractedContent);
      const summaryText = generateSummary(extractedContent);
      setSummary(summaryText);
      
      const qaList = generateQA(extractedContent, 7);
      setQaList(qaList);
      
    } catch (err: any) {
      setError(`Error: ${err.message || 'Please try a different URL'}`);
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = selectedLanguage;
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const downloadPDF = () => {
    alert('PDF export feature coming soon! Copy content above for now.');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  return (
    <div className="converter-container">
      <div className="converter-header">
        <div>
          <h2>📚 Smart Content Converter</h2>
          <p>Extract, Summarize, Create Study Guides</p>
        </div>
      </div>

      {/* Input Section */}
      <div className="converter-section">
        <h3>🔗 Content Source</h3>
        <div className="input-group">
          <input
            type="text"
            placeholder="Paste YouTube URL or article link..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="converter-input"
            disabled={loading}
          />
          <button
            onClick={fetchContent}
            disabled={loading || !url.trim()}
            className="btn-primary"
          >
            {loading ? (
              <>
                <Loader size={18} className="spinner" />
                Processing...
              </>
            ) : (
              <>
                <FileText size={18} />
                Fetch & Analyze
              </>
            )}
          </button>
        </div>
        {error && <div className="error-message">{error}</div>}
      </div>

      {content && (
        <>
          {/* Summary Section */}
          <div className="converter-section">
            <div className="section-header">
              <h3>📝 Summary</h3>
              <button
                onClick={() => speakText(summary)}
                className="btn-icon"
                title="Read aloud"
              >
                <Volume2 size={18} />
              </button>
            </div>
            <div className="content-box">
              <p>{summary}</p>
              <button
                onClick={() => copyToClipboard(summary)}
                className="btn-icon small"
              >
                <Copy size={16} />
                Copy
              </button>
            </div>
          </div>

          {/* Q&A Section */}
          <div className="converter-section">
            <h3>❓ Study Questions & Answers</h3>
            <div className="qa-container">
              {qaList.map((qa, idx) => (
                <div key={idx} className="qa-item">
                  <div className="qa-header">
                    <h4>Q{idx + 1}: {qa.question}</h4>
                    <button
                      onClick={() => speakText(`${qa.question} ${qa.answer}`)}
                      className="btn-icon small"
                      title="Read Q&A aloud"
                    >
                      <Volume2 size={16} />
                    </button>
                  </div>
                  <p className="qa-answer">{qa.answer}</p>
                  <button
                    onClick={() => copyToClipboard(`Q: ${qa.question}\nA: ${qa.answer}`)}
                    className="btn-icon small"
                  >
                    <Copy size={14} />
                    Copy
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Controls Section */}
          <div className="converter-section controls">
            <div className="control-group">
              <label>🌍 Language for Voice:</label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="converter-select"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>

            <button onClick={downloadPDF} className="btn-primary full-width">
              <Download size={18} />
              Download as PDF
            </button>
          </div>
        </>
      )}
    </div>
  );
}
