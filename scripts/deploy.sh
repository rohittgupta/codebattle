#!/bin/bash
# Production deployment script for EC2

echo "🚀 Deploying CodeBattle to Production..."
echo ""

# Check for production env file
if [ ! -f .env ]; then
    if [ -f .env.production ]; then
        cp .env.production .env
        echo "📝 Copied .env.production → .env"
    else
        echo "❌ No .env or .env.production file found!"
        exit 1
    fi
fi

# Check if secrets are still default
if grep -q "CHANGE_THIS" .env; then
    echo "❌ ERROR: You still have CHANGE_THIS values in .env!"
    echo "   Please update all secrets before deploying."
    exit 1
fi

# Pull latest images
echo "📦 Pulling latest base images..."
docker-compose pull mongo redis nginx 2>/dev/null

# Build application images
echo "🔨 Building application images..."
docker-compose build --no-cache

# Stop old containers
echo "🛑 Stopping old containers..."
docker-compose down

# Start fresh
echo "🚀 Starting services..."
docker-compose up -d

# Wait for health checks
echo "⏳ Waiting for services to be healthy..."
sleep 15

# Check status
echo ""
echo "📊 Service Status:"
docker-compose ps

# Show logs briefly
echo ""
echo "📋 Recent logs:"
docker-compose logs --tail=5

echo ""
echo "================================================"
echo "  ✅ CodeBattle Deployed Successfully!"
echo "================================================"
echo ""
echo "   🌐 App:     http://$(curl -s ifconfig.me 2>/dev/null || echo 'YOUR_IP')"
echo "   🔌 API:     http://$(curl -s ifconfig.me 2>/dev/null || echo 'YOUR_IP')/api/health"
echo ""
echo "   📋 Full logs:  docker-compose logs -f"
echo "   🛑 Stop:       docker-compose down"
echo "   🔄 Restart:    docker-compose restart"
echo ""