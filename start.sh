#!/bin/bash
# VoiceTask Startup Script

echo ""
echo "🎙️  VoiceTask Manager"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌  Node.js is not installed."
    echo "   Download it at: https://nodejs.org"
    exit 1
fi

echo "✅  Node.js $(node -v) found"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦  Installing dependencies..."
    npm install
fi

echo "🚀  Starting server on http://localhost:3000"
echo ""
echo "   Open your browser and go to:"
echo "   👉  http://localhost:3000"
echo ""
echo "   Press Ctrl+C to stop the server."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Open browser automatically (works on mac/linux/windows-wsl)
(sleep 2 && (open http://localhost:3000 2>/dev/null || xdg-open http://localhost:3000 2>/dev/null || start http://localhost:3000 2>/dev/null)) &

node server.js
