#!/bin/bash
# Start development environment with Docker

echo "🚀 Starting CodeBattle (Development)..."
echo ""

# Use .env file
if [ ! -f .env ]; then
    echo "⚠️  No .env file found. Copying from .env.example..."
    cp .env.example .env
    echo "📝 Please edit .env with your values, then run again."
    exit 1
fi

# Build and start
docker-compose up --build -d

echo ""
echo "✅ CodeBattle is starting up!"
echo ""
echo "   🌐 Frontend:  http://localhost"
echo "   🔌 API:       http://localhost/api"
echo "   📊 MongoDB:   localhost:27017"
echo "   📡 Redis:     localhost:6379"
echo ""
echo "   📋 Logs: docker-compose logs -f"
echo "   🛑 Stop: docker-compose down"
echo ""