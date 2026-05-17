# Hugging Face & OpenRouter Integration Guide
## AI Video Generation Tool - Advanced Features

This document outlines available models and libraries from Hugging Face and OpenRouter to implement the enhanced AI video generation features.

---

## 🤗 HUGGING FACE MODELS & LIBRARIES

### 1. Text-to-Video Generation Models

#### **ModelScope Text-to-Video (FREE)**
```python
from diffusers import DiffusionPipeline
import torch

# Load model
pipe = DiffusionPipeline.from_pretrained(
    "damo-vilab/text-to-video-ms-1.7b",
    torch_dtype=torch.float16
)
pipe = pipe.to("cuda")

# Generate video
video_frames = pipe(
    prompt="A character walking through a forest",
    num_inference_steps=25,
    num_frames=16
).frames
```
- **Model**: `damo-vilab/text-to-video-ms-1.7b`
- **Resolution**: 256x256
- **Duration**: ~2 seconds (16 frames)
- **Cost**: FREE (open source)

#### **Zeroscope XL (FREE - Better Quality)**
```python
from diffusers import DiffusionPipeline

pipe = DiffusionPipeline.from_pretrained(
    "cerspense/zeroscope_v2_XL",
    torch_dtype=torch.float16
)

video = pipe(
    prompt="cinematic shot of a warrior in battle",
    num_frames=24,
    height=320,
    width=576
).frames
```
- **Model**: `cerspense/zeroscope_v2_XL`
- **Resolution**: 576x320
- **Duration**: ~3 seconds
- **Cost**: FREE

#### **AnimateDiff (FREE - Animation Style)**
```python
from diffusers import AnimateDiffPipeline, MotionAdapter

adapter = MotionAdapter.from_pretrained("guoyww/animatediff-motion-adapter-v1-5-2")
pipe = AnimateDiffPipeline.from_pretrained(
    "runwayml/stable-diffusion-v1-5",
    motion_adapter=adapter
)

video = pipe(
    prompt="anime style character running",
    num_frames=16,
    guidance_scale=7.5
).frames
```
- **Model**: `guoyww/animatediff-motion-adapter-v1-5-2`
- **Style**: Animation/Anime
- **Cost**: FREE

---

### 2. Character Consistency & Image Generation

#### **Stable Diffusion XL (Character References)**
```python
from diffusers import StableDiffusionXLPipeline

pipe = StableDiffusionXLPipeline.from_pretrained(
    "stabilityai/stable-diffusion-xl-base-1.0",
    torch_dtype=torch.float16
)

# Generate character reference
image = pipe(
    prompt="character reference sheet, front view, side view, back view, "
           "young woman, long brown hair, blue eyes, wearing red jacket",
    negative_prompt="inconsistent, multiple people, blurry"
).images[0]
```
- **Model**: `stabilityai/stable-diffusion-xl-base-1.0`
- **Resolution**: 1024x1024
- **Use**: Character reference sheets

#### **IP-Adapter (Character Consistency)**
```python
from diffusers import StableDiffusionXLPipeline
from ip_adapter import IPAdapter

# Load base model
pipe = StableDiffusionXLPipeline.from_pretrained(...)

# Add IP-Adapter for consistency
ip_adapter = IPAdapter(pipe, "h94/IP-Adapter")

# Generate with reference image
image = ip_adapter.generate(
    prompt="same character walking in forest",
    image=reference_character_image,  # Use this for consistency
    scale=0.8
)
```
- **Model**: `h94/IP-Adapter`
- **Purpose**: Maintain character consistency across generations

#### **ControlNet (Pose/Structure Consistency)**
```python
from diffusers import StableDiffusionControlNetPipeline, ControlNetModel

controlnet = ControlNetModel.from_pretrained(
    "lllyasviel/control_v11p_sd15_openpose"
)

pipe = StableDiffusionControlNetPipeline.from_pretrained(
    "runwayml/stable-diffusion-v1-5",
    controlnet=controlnet
)

# Generate with pose control
image = pipe(
    prompt="character in specific pose",
    image=pose_reference,  # Control structure
    controlnet_conditioning_scale=0.8
).images[0]
```
- **Models**: `lllyasviel/control_v11p_sd15_*` (openpose, canny, depth, etc.)
- **Purpose**: Control character poses and compositions

---

### 3. NLP & Script Analysis

#### **spaCy (Character & Entity Detection)**
```python
import spacy

nlp = spacy.load("en_core_web_trf")  # Transformer-based model
doc = nlp(script_text)

# Extract characters (PERSON entities)
characters = [ent.text for ent in doc.ents if ent.label_ == "PERSON"]

# Extract locations
locations = [ent.text for ent in doc.ents if ent.label_ in ["GPE", "LOC"]]

# Extract actions (verbs)
actions = [token.lemma_ for token in doc if token.pos_ == "VERB"]
```
- **Model**: `en_core_web_trf` (Hugging Face transformers-based)
- **Purpose**: Entity recognition, POS tagging

#### **Transformers - Sentiment/Emotion Analysis**
```python
from transformers import pipeline

# Emotion detection
emotion_classifier = pipeline(
    "text-classification",
    model="j-hartmann/emotion-english-distilroberta-base"
)

emotion = emotion_classifier("The hero felt a surge of courage")[0]
# Output: {'label': 'joy', 'score': 0.95}

# Sentiment for music selection
sentiment = pipeline(
    "sentiment-analysis",
    model="cardiffnlp/twitter-roberta-base-sentiment-latest"
)
```
- **Models**: 
  - `j-hartmann/emotion-english-distilroberta-base` (7 emotions)
  - `cardiffnlp/twitter-roberta-base-sentiment-latest`

#### **Zero-Shot Classification (Genre/Theme Detection)**
```python
from transformers import pipeline

classifier = pipeline(
    "zero-shot-classification",
    model="facebook/bart-large-mnli"
)

result = classifier(
    script_text,
    candidate_labels=["horror", "comedy", "action", "romance", "sci-fi", "drama"]
)
# Returns genre with confidence scores
```
- **Model**: `facebook/bart-large-mnli`
- **Purpose**: Classify script genre without training

---

### 4. Audio & Music Analysis

#### **Music Generation (MusicGen)**
```python
from transformers import AutoProcessor, MusicgenForConditionalGeneration

processor = AutoProcessor.from_pretrained("facebook/musicgen-small")
model = MusicgenForConditionalGeneration.from_pretrained("facebook/musicgen-small")

# Generate music from text
inputs = processor(
    text=["epic orchestral battle music, intense, 120 BPM"],
    padding=True,
    return_tensors="pt"
)

audio_values = model.generate(**inputs, max_new_tokens=256)
```
- **Models**: 
  - `facebook/musicgen-small` (300M params)
  - `facebook/musicgen-medium` (1.5B params)
  - `facebook/musicgen-large` (3.3B params)
- **Purpose**: Generate custom background music

#### **Audio Classification (Music Tagging)**
```python
from transformers import pipeline

audio_classifier = pipeline(
    "audio-classification",
    model="MIT/ast-finetuned-audioset-10-10-0.4593"
)

# Analyze existing music
result = audio_classifier("path/to/music.wav")
# Returns: genre, mood, instruments detected
```
- **Model**: `MIT/ast-finetuned-audioset-10-10-0.4593`
- **Purpose**: Analyze and tag music files

---

### 5. Text-to-Speech (Voiceover)

#### **Bark (Multi-language TTS)**
```python
from transformers import AutoProcessor, BarkModel

processor = AutoProcessor.from_pretrained("suno/bark")
model = BarkModel.from_pretrained("suno/bark")

# Generate speech
inputs = processor(
    text="[narrator] In a world far away...",
    voice_preset="v2/en_speaker_6"  # Different voices available
)

audio_array = model.generate(**inputs)
```
- **Model**: `suno/bark`
- **Languages**: Multi-language support
- **Features**: Emotions, sound effects in text

#### **SpeechT5 (High Quality TTS)**
```python
from transformers import SpeechT5Processor, SpeechT5ForTextToSpeech

processor = SpeechT5Processor.from_pretrained("microsoft/speecht5_tts")
model = SpeechT5ForTextToSpeech.from_pretrained("microsoft/speecht5_tts")

inputs = processor(text="Your script text here", return_tensors="pt")
speech = model.generate_speech(inputs["input_ids"])
```
- **Model**: `microsoft/speecht5_tts`
- **Quality**: High quality, natural sounding

---

### 6. Image-to-Video (For Static Scenes)

#### **Stable Video Diffusion**
```python
from diffusers import StableVideoDiffusionPipeline

pipe = StableVideoDiffusionPipeline.from_pretrained(
    "stabilityai/stable-video-diffusion-img2vid-xt",
    torch_dtype=torch.float16
)

# Animate a static image
frames = pipe(
    image=character_reference_image,
    num_frames=25,
    decode_chunk_size=8
).frames[0]
```
- **Model**: `stabilityai/stable-video-diffusion-img2vid-xt`
- **Purpose**: Animate static character references
- **Duration**: ~2-4 seconds

---

## 🔀 OPENROUTER INTEGRATION

OpenRouter provides access to multiple AI models through a single API.

### Setup
```javascript
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

async function callOpenRouter(prompt, model = "anthropic/claude-3-sonnet") {
  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:5173",
      "X-Title": "AI Video Maker"
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: "user", content: prompt }
      ]
    })
  });
  
  return await response.json();
}
```

### Available Models for Script Analysis

#### **1. Claude 3 Opus (Best for detailed analysis)**
```javascript
const analysis = await callOpenRouter(
  `Analyze this script and extract characters, themes, and visual style: ${script}`,
  "anthropic/claude-3-opus"
);
```
- **Model**: `anthropic/claude-3-opus`
- **Best for**: Detailed character profiling, theme detection
- **Context**: 200K tokens

#### **2. GPT-4 Turbo (Balanced performance)**
```javascript
const characterProfile = await callOpenRouter(
  `Generate a detailed character description for: ${characterName}`,
  "openai/gpt-4-turbo"
);
```
- **Model**: `openai/gpt-4-turbo`
- **Best for**: Character descriptions, scene analysis

#### **3. Llama 3 70B (Cost-effective)**
```javascript
const videoPrompt = await callOpenRouter(
  `Convert this sentence to a video generation prompt: ${sentence}`,
  "meta-llama/llama-3-70b-instruct"
);
```
- **Model**: `meta-llama/llama-3-70b-instruct`
- **Best for**: Prompt generation, quick analysis
- **Cost**: Much cheaper than GPT-4

#### **4. Mixtral 8x7B (Fast & free)**
```javascript
const keywords = await callOpenRouter(
  `Extract visual keywords from: ${sentence}`,
  "mistralai/mixtral-8x7b-instruct"
);
```
- **Model**: `mistralai/mixtral-8x7b-instruct`
- **Best for**: Keyword extraction, fast processing
- **Cost**: FREE tier available

---

## 📦 RECOMMENDED LIBRARIES

### Python Backend (for AI processing)
```bash
pip install diffusers transformers accelerate
pip install torch torchvision torchaudio
pip install spacy
pip install sentence-transformers  # For embeddings
pip install opencv-python  # Video processing
pip install librosa  # Audio analysis
pip install pydub  # Audio manipulation
```

### Node.js Integration
```bash
npm install @huggingface/inference  # Hugging Face API client
npm install openai  # For OpenRouter (uses OpenAI SDK)
npm install axios
npm install form-data
```

### Hugging Face Inference API (No local GPU needed)
```javascript
import { HfInference } from '@huggingface/inference';

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

// Text-to-Image
const image = await hf.textToImage({
  model: 'stabilityai/stable-diffusion-xl-base-1.0',
  inputs: 'character reference sheet, detailed',
  parameters: {
    negative_prompt: 'blurry, inconsistent'
  }
});

// Sentiment Analysis
const sentiment = await hf.textClassification({
  model: 'cardiffnlp/twitter-roberta-base-sentiment-latest',
  inputs: 'The hero felt brave and determined'
});

// Zero-shot Classification
const genre = await hf.zeroShotClassification({
  model: 'facebook/bart-large-mnli',
  inputs: scriptText,
  parameters: {
    candidate_labels: ['horror', 'comedy', 'action', 'romance']
  }
});
```

---

## 🎯 IMPLEMENTATION STRATEGY

### Phase 1: Use OpenRouter for Analysis (Easy Start)
- Script analysis → OpenRouter (Claude/GPT-4)
- Character profiling → OpenRouter
- Theme detection → OpenRouter
- **Advantage**: No GPU needed, easy to implement

### Phase 2: Add Hugging Face Inference API
- Image generation → Hugging Face Inference API
- Sentiment analysis → Hugging Face Inference API
- **Advantage**: Still no local GPU, but more control

### Phase 3: Local Models (Advanced)
- Run smaller models locally (Llama 3 8B via Ollama)
- Use Hugging Face Transformers for NLP
- **Advantage**: No API costs, full control

### Phase 4: Hybrid Approach (Recommended)
- **OpenRouter**: Complex reasoning (character analysis, script generation)
- **Hugging Face Inference**: Image/video generation
- **Local (Ollama)**: Quick tasks (keyword extraction, sentiment)
- **Advantage**: Best balance of cost, speed, and quality

---

## 💰 COST COMPARISON

| Service | Model | Cost | Best For |
|---------|-------|------|----------|
| OpenRouter | Claude 3 Opus | $15/$75 per 1M tokens | Detailed analysis |
| OpenRouter | GPT-4 Turbo | $10/$30 per 1M tokens | General purpose |
| OpenRouter | Llama 3 70B | $0.70/$0.90 per 1M tokens | Cost-effective |
| OpenRouter | Mixtral 8x7B | FREE tier available | High volume |
| Hugging Face | Inference API | $0.06/hour | Image generation |
| Hugging Face | Open models | FREE (self-host) | Full control |
| Ollama | Local models | FREE | Privacy, no limits |

---

## 🚀 QUICK START INTEGRATION

### 1. Install Dependencies
```bash
# Backend
cd backend
npm install @huggingface/inference openai axios

# If using Python for AI
pip install diffusers transformers torch
```

### 2. Add API Keys to .env
```env
# OpenRouter
OPENROUTER_API_KEY=your_key_here

# Hugging Face
HUGGINGFACE_API_KEY=your_key_here

# Ollama (local)
OLLAMA_API_URL=http://localhost:11434
```

### 3. Create Service Files
- `backend/src/services/openRouterService.ts` - For script analysis
- `backend/src/services/huggingFaceService.ts` - For image/video generation
- `backend/src/services/characterAnalyzer.ts` - Character profiling
- `backend/src/services/themeDetector.ts` - Theme/genre detection

---

## 📚 RESOURCES

- **Hugging Face Models**: https://huggingface.co/models
- **OpenRouter Docs**: https://openrouter.ai/docs
- **Diffusers Docs**: https://huggingface.co/docs/diffusers
- **Transformers Docs**: https://huggingface.co/docs/transformers

This setup gives you access to state-of-the-art AI models for every aspect of your enhanced video generation tool!
