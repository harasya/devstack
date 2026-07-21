#!/bin/bash
# Build VS Code extension dari Devstack
# Hasil: vscode-extension/*.vsix

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
EXT_DIR="$SCRIPT_DIR/../vscode-extension"

echo "📦 Building AI Profiles VS Code Extension..."

# Install dependencies
cd "$EXT_DIR"
if [ ! -d "node_modules" ]; then
  echo "📥 Installing dependencies..."
  npm install
fi

# Compile TypeScript
echo "🔧 Compiling..."
npx tsc -p ./ --noEmit false

# Package VSIX
echo "📦 Packaging..."
if command -v npx &> /dev/null && npx --yes @vscode/vsce --version &> /dev/null 2>&1; then
  npx @vscode/vsce package -o ai-profiles-devstack.vsix
else
  echo "⚠️  vsce tidak ditemukan. Install dulu: npm install -g @vscode/vsce"
  echo "   Lalu jalankan: vsce package"
  exit 1
fi

echo ""
echo "✅ Build selesai!"
echo "   File: $EXT_DIR/ai-profiles-devstack.vsix"
echo ""
echo "   Install: code --install-extension ai-profiles-devstack.vsix"
