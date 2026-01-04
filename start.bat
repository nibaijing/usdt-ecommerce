@echo off
REM USDT E-commerce Platform 启动脚本 (Windows)

echo 🚀 Starting USDT E-commerce Platform...

REM 检查Node.js
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18 or higher.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set node_version=%%i
echo ✅ Node.js version: %node_version%

REM 检查环境文件
if not exist .env (
    echo ⚠️  .env file not found. Creating from .env.example...
    copy .env.example .env
    echo 📝 Please edit .env file with your configuration before proceeding.
    echo ⚠️  Especially configure your database and blockchain settings!
    pause
)

REM 安装依赖
echo 📦 Installing dependencies...
call npm install
if %ERRORLEVEL% neq 0 (
    echo ❌ Failed to install dependencies.
    pause
    exit /b 1
)

REM 生成Prisma客户端
echo 🔧 Generating Prisma client...
call npx prisma generate
if %ERRORLEVEL% neq 0 (
    echo ❌ Failed to generate Prisma client.
    pause
    exit /b 1
)

REM 运行数据库迁移
echo 🔄 Running database migrations...
call npx prisma db push
if %ERRORLEVEL% neq 0 (
    echo ❌ Failed to run database migrations.
    pause
    exit /b 1
)

REM 构建应用
echo 🏗️  Building application...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo ❌ Failed to build application.
    pause
    exit /b 1
)

REM 启动应用
echo 🌟 Starting application...
echo 📍 Application will be available at http://localhost:3000
echo 📍 Admin interface will be available at http://localhost:3000/admin
echo 📍 API documentation will be available at http://localhost:3000/api

if "%1"=="--dev" (
    echo 🔧 Starting in development mode...
    call npm run dev
) else (
    echo 🚀 Starting in production mode...
    call npm start
)

echo ✅ USDT E-commerce Platform started successfully!
pause