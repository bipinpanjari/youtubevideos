#!/bin/bash
# Auto-Recap Builder - Start Script for macOS/Linux

cd "$(dirname "$0")"

# Check if venv exists
if [ ! -d "venv" ]; then
    echo "Virtual environment not found. Running setup..."
    chmod +x setup.sh
    ./setup.sh
fi

# Activate venv
source venv/bin/activate

# Start the app
echo "🎬 Starting Auto-Recap Builder..."
echo "Opening browser to http://localhost:8501"
echo ""

streamlit run recap_builder.py
