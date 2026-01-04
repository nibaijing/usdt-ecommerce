#!/bin/bash

# USDT E-commerce Platform 启动脚本

set -e

echo "🚀 Starting USDT E-commerce Platform..."

# 检查Node.js版本
node_version=$(node -v | cut -d'v' -f2)
required_version="18.0.0"

if [ "$(printf '%s\n' "$required_version" "$node_version" | sort -V | head -n1)" != "$required_version" ]; then
    echo "❌ Node.js version $node_version is not supported. Please use Node.js 18 or higher."
    exit 1
fi

echo "✅ Node.js version check passed: $node_version"

# 检查环境文件
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    cp .env.example .env
    echo "📝 Please edit .env file with your configuration before proceeding."
    echo "⚠️  Especially configure your database and blockchain settings!"
    read -p "Press Enter to continue after editing .env file..."
fi

# 检查必要的依赖
echo "📦 Installing dependencies..."
npm install

# 生成Prisma客户端
echo "🔧 Generating Prisma client..."
npx prisma generate

# 检查数据库连接
echo "🗄️  Checking database connection..."
if ! npm run db:check 2>/dev/null; then
    echo "⚠️  Database connection failed. Please ensure your DATABASE_URL is correct."
    echo "💡 Running database setup..."
    npx prisma db push
fi

# 运行数据库迁移
echo "🔄 Running database migrations..."
npx prisma db push

# 构建应用
echo "🏗️  Building application..."
npm run build

# 启动应用
echo "🌟 Starting application..."
echo "📍 Application will be available at http://localhost:3000"
echo "📍 Admin interface will be available at http://localhost:3000/admin"
echo "📍 API documentation will be available at http://localhost:3000/api"

if [ "$1" == "--dev" ]; then
    echo "🔧 Starting in development mode..."
    npm run dev
else
    echo "🚀 Starting in production mode..."
    npm start
fi

echo "✅ USDT E-commerce Platform started successfully!"