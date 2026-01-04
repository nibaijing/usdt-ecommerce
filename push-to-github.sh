#!/bin/bash

# 替换 YOUR_USERNAME 为你的 GitHub 用户名
GITHUB_USERNAME="nibaijing"

echo "推送到 GitHub..."
echo "请确保已在 GitHub 上创建了仓库：https://github.com/$GITHUB_USERNAME/usdt-ecommerce"
echo ""
read -p "按 Enter 继续..."

# 添加远程仓库
git remote add origin https://github.com/$GITHUB_USERNAME/usdt-ecommerce.git

# 推送到 GitHub
git push -u origin main

echo "✅ 项目已成功上传到 GitHub！"
echo "仓库地址：https://github.com/$GITHUB_USERNAME/usdt-ecommerce"