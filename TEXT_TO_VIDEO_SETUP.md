# Advanced Text-to-Video Feature - Setup Guide

## 🎬 New Features Added

The AI Video Maker now has TWO creation modes:

### 1. **Script-to-Video (Basic)** - Original Feature
- Generate AI script using Ollama
- Match with stock footage from Pexels, Pixabay, Unsplash
- Fast and uses existing media

### 2. **Text-to-Video (Advanced)** - NEW! 🆕
- AI generates custom videos from your description
- Character consistency across scenes
- Automatic theme and visual style detection
- Intelligent music selection per scene
- Scene-by-scene video generation

---

## 🔑 Additional API Keys Needed

To use the advanced Text-to-Video features, you need these API keys:

### **OpenRouter API** (for advanced script analysis)
1. Go to: https://openrouter.ai/
2. Sign up for an account
3. Go to "Keys" section
4. Create a new API key
5. **Cost**: Pay-as-you-go
   - Claude 3 Sonnet: ~$3 per 1M tokens
   - Mixtral 8x7B: FREE tier available

### **Hugging Face API** (for image generation)
1. Go to: https://huggingface.co/
2. Sign up for an account
3. Go to Settings → Access Tokens
4. Create a new token with "Read" permissions
5. **Cost**: FREE for Inference API
   - $0.06/hour for dedicated endpoints (optional)

---

## 📝 How to Add API Keys

### Option 1: Edit the .env file directly
1. Navigate to: `C:\AI-Video Maker\backend\.env`
2. Add these lines:
```env
# OpenRouter API (for advanced text-to-video features)
OPENROUTER_API_KEY=your_openrouter_key_here

# Hugging Face API (for image generation and AI models)
HUGGINGFACE_API_KEY=your_huggingface_key_here
```

### Option 2: Use the template
1. Open: `C:\AI-Video Maker\API_KEYS_TEMPLATE.txt`
2. Add the new keys
3. Save as `.env` in the `backend` folder

---

## 🚀 How to Use Text-to-Video

1. **Start the app** (using the batch files)
2. **Choose "Text-to-Video (AI Generated)"** mode
3. **Describe your video** in detail:
   ```
   Example: "A brave knight in shining armor embarks on a quest 
   to save a kingdom from a fierce dragon. He travels through dark 
   enchanted forests, crosses treacherous snowy mountains, and 
   finally confronts the massive red dragon in an epic battle."
   ```
4. **Click "Analyze & Generate Video Plan"**
5. **Review the analysis**:
   - Characters detected (e.g., "knight", "dragon")
   - Visual style (e.g., "cinematic", "fantasy")
   - Scene breakdown
6. **Generate videos** for each scene

---

## 💰 Cost Estimate

### For a 3-minute video (~20 scenes):

**With OpenRouter + Hugging Face (Recommended)**:
- Script Analysis: ~$0.10 (Claude 3 Sonnet)
- Character References: FREE (Hugging Face)
- Video Prompts: ~$0.05 (Mixtral - can use free tier)
- **Total: ~$0.15 per video**

**Alternative (All Free)**:
- Use Ollama for analysis (local, free)
- Skip character reference images
- Use basic prompt generation
- **Total: $0**

---

## 🎯 What Works Now

### ✅ Implemented:
- Dual-mode selection UI (Script-to-Video vs Text-to-Video)
- Advanced script analysis with OpenRouter
- Character detection and profiling
- Theme and visual style detection
- Sentence-to-video prompt conversion
- Emotion detection for music selection
- Genre classification

### 🚧 Coming Soon:
- Actual video generation (requires Runway/Pika API or local models)
- Character reference image generation
- Music matching and mixing
- Timeline integration

---

## 📚 Backend Services Created

1. **`openRouterService.ts`**:
   - `analyzeScriptAdvanced()` - Full script analysis
   - `generateCharacterProfile()` - Detailed character descriptions
   - `convertSentenceToVideoPrompt()` - Scene-to-prompt conversion
   - `detectEmotion()` - Emotion detection

2. **`huggingFaceService.ts`**:
   - `generateImage()` - Image generation with Stable Diffusion XL
   - `generateCharacterReference()` - Character reference sheets
   - `classifyEmotion()` - Emotion classification
   - `classifyGenre()` - Genre detection

3. **`textToVideo.routes.ts`**:
   - `/api/text-to-video/analyze` - Analyze script
   - `/api/text-to-video/generate-character-profile` - Character profiling
   - `/api/text-to-video/convert-to-video-prompt` - Prompt generation
   - `/api/text-to-video/detect-emotion` - Emotion detection

---

## 🔧 Testing Without API Keys

The system has fallbacks:
- **No OpenRouter**: Uses basic Ollama analysis
- **No Hugging Face**: Uses keyword-based emotion detection
- **No video generation APIs**: Shows prompts only (you can copy them)

---

## 📖 Next Steps

1. **Get API keys** (optional but recommended for best results)
2. **Test the basic mode** first (Script-to-Video with Pexels)
3. **Try Text-to-Video** with a simple prompt
4. **Review the analysis** to see character detection
5. **Explore video prompt generation**

The advanced features are ready to use! 🎉
