# Quick Start Guide - AI Video Maker

## Prerequisites Checklist

Before running the application, ensure you have:

- [ ] **Node.js** (v18+) installed - [Download](https://nodejs.org/)
- [ ] **Ollama** installed and running - [Download](https://ollama.ai/)
- [ ] **API Keys** obtained (see below)

## Step 1: Install Ollama and Pull a Model

```bash
# After installing Ollama, pull a model (choose one):
ollama pull llama2
# OR
ollama pull mistral
# OR
ollama pull llama3

# Verify Ollama is running:
curl http://localhost:11434/api/tags
```

## Step 2: Get API Keys

### Required (Free):
1. **Pexels**: https://www.pexels.com/api/
   - Sign up → Create API key → Copy it

2. **Pixabay**: https://pixabay.com/api/docs/
   - Sign up → Get API key → Copy it

3. **Unsplash**: https://unsplash.com/developers
   - Create app → Copy Access Key

### Optional (for social media upload):
- YouTube, Facebook, Instagram APIs (can be added later)

## Step 3: Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   copy .env.example .env
   ```

2. Open `.env` in a text editor and add your API keys:
   ```
   PEXELS_API_KEY=your_actual_pexels_key_here
   PIXABAY_API_KEY=your_actual_pixabay_key_here
   UNSPLASH_ACCESS_KEY=your_actual_unsplash_key_here
   ```

## Step 4: Install Dependencies

```bash
# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

## Step 5: Run the Application

Open **3 separate terminal windows**:

### Terminal 1 - Backend Server:
```bash
cd backend
npm run dev
```
You should see: `🚀 AI Video Maker Backend running on port 3000`

### Terminal 2 - Frontend Development Server:
```bash
cd frontend
npm run dev
```
You should see: `Local: http://localhost:5173/`

### Terminal 3 - Verify Ollama:
```bash
# Check Ollama status
curl http://localhost:11434/api/tags

# If not running, start it:
ollama serve
```

## Step 6: Open the Application

Open your browser and go to: **http://localhost:5173**

## Troubleshooting

### "npm is not recognized"
- Install Node.js from https://nodejs.org/
- Restart your terminal after installation

### "Ollama is not running"
- Make sure Ollama is installed
- Run `ollama serve` in a terminal
- Check http://localhost:11434/api/tags

### "API key error"
- Double-check your `.env` file has the correct keys
- Make sure there are no extra spaces or quotes
- Restart the backend server after changing `.env`

### Port already in use
- Backend (3000): Change `PORT=3001` in `.env`
- Frontend (5173): It will automatically use 5174

## Usage Flow

1. **Select Category**: Choose from 12 video categories
2. **Generate Script**: 
   - Enter your video idea
   - Select language and tone
   - Click "Generate Script with AI"
3. **Match Videos**: (Coming soon)
   - Review auto-matched stock footage
   - Replace with alternatives or upload your own
4. **Edit Timeline**: (Coming soon)
   - Arrange clips
   - Add transitions and effects
5. **Export**: (Coming soon)
   - Choose resolution and format
   - Download or upload to social media

## Next Steps

- Add your API keys to `.env`
- Explore the 12 video categories
- Generate your first AI script
- Check the README.md for full documentation

## Need Help?

- Check the main README.md
- Verify all prerequisites are installed
- Make sure Ollama is running with a model pulled
- Ensure API keys are correctly configured in `.env`
