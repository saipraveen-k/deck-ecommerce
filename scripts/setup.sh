#!/bin/bash

# Deck E-Commerce Setup Script
set -e
cd "$(dirname "$0")/.."
echo "🚀 Setting up Deck E-Commerce Store..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Give a new settings file its own random secrets
fill_secrets() {
    node -e "
        const fs = require('fs'), { randomBytes } = require('crypto'), file = process.argv[1];
        const text = fs.readFileSync(file, 'utf8');
        fs.writeFileSync(file, text.replace(/^((ADMIN_)?JWT_SECRET)=\\s*?\$/gm, (_, name) => name + '=' + randomBytes(32).toString('hex')));
    " "$1"
}

# Copy environment files
echo "📋 Setting up environment files..."
if [ ! -f .env ]; then
    cp .env.example .env
    fill_secrets .env
    echo "✅ Created .env file"
fi

if [ ! -f apps/backend/.env ]; then
    cp apps/backend/.env.example apps/backend/.env
    fill_secrets apps/backend/.env
    echo "✅ Created backend .env file"
fi

if [ ! -f apps/frontend/.env.local ]; then
    cp apps/frontend/.env.local.example apps/frontend/.env.local
    echo "✅ Created frontend .env.local file"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Start services
echo "🐳 Starting Docker services..."
docker compose up -d --wait postgres

# Setup backend database
echo "🗄️ Setting up backend database..."
npm run setup

echo "✅ Setup complete!"
echo ""
echo "🎉 Deck E-Commerce Store is ready!"
echo ""
echo "📱 Services:"
echo "   Frontend: http://localhost:3000"
echo "   Admin:    http://localhost:3000/deck-control"
echo "   Backend:  http://localhost:4000"
echo "   Database: localhost:5432"
echo ""
echo "👤 To add an admin, set ADMIN_EMAIL and ADMIN_PASSWORD in apps/backend/.env"
echo "   and run: npm run setup"
echo ""
echo "🚀 To start the development servers:"
echo "   npm run dev"
echo ""
echo "🛑 To stop services:"
echo "   docker compose down"
