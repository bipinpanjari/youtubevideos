#!/bin/bash
# Auto-Recap Builder - Setup Script for macOS/Linux

echo "🎬 Auto-Recap Builder Setup"
echo "============================"

# Check Python version
echo "📝 Checking Python version..."
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "✅ Python $python_version found"

# Check FFmpeg
echo "📹 Checking FFmpeg..."
if ! command -v ffmpeg &> /dev/null; then
    echo "❌ FFmpeg not found. Installing..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if ! command -v brew &> /dev/null; then
            echo "Installing Homebrew..."
            /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        fi
        brew install ffmpeg
    else
        # Linux
        sudo apt-get update
        sudo apt-get install -y ffmpeg
    fi
    echo "✅ FFmpeg installed"
else
    echo "✅ FFmpeg found"
fi

# Create virtual environment
echo "🔧 Creating virtual environment..."
python3 -m venv venv
source venv/bin/activate
echo "✅ Virtual environment created"

# Upgrade pip
echo "📦 Upgrading pip..."
pip install --upgrade pip
echo "✅ Pip upgraded"

# Install dependencies
echo "📦 Installing dependencies..."
pip install -r requirements.txt
echo "✅ Dependencies installed"

# Verify installation
echo ""
echo "✅ Setup complete!"
echo ""
echo "To run the application:"
echo "  1. Activate environment: source venv/bin/activate"
echo "  2. Start app: streamlit run recap_builder.py"
echo ""
echo "Your app will open at: http://localhost:8501"
