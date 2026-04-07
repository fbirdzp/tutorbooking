#!/bin/bash
# =====================================================
# 学科辅导约课平台 - 一键部署脚本
# 适用：阿里云 ECS (Ubuntu 20.04 / CentOS 7+)
# 用法：chmod +x deploy.sh && sudo ./deploy.sh
# =====================================================

set -e
APP_DIR="/var/www/tutor-booking"
NODE_VERSION="20"

echo "🚀 开始部署..."

# ── 1. 安装 Node.js ───────────────────────────────────
if ! command -v node &> /dev/null; then
    echo "📦 安装 Node.js ${NODE_VERSION}..."
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
    apt-get install -y nodejs
fi
echo "✅ Node.js $(node -v)"

# ── 2. 安装 PM2（进程守护） ───────────────────────────
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
fi

# ── 3. 安装 Nginx ─────────────────────────────────────
if ! command -v nginx &> /dev/null; then
    apt-get install -y nginx
fi

# ── 4. 创建 MySQL 数据库和用户 ────────────────────────
echo "🗄️  请手动执行以下MySQL命令（替换密码）："
echo "  CREATE USER 'tutor_user'@'localhost' IDENTIFIED BY 'your_strong_password';"
echo "  GRANT ALL PRIVILEGES ON tutor_booking.* TO 'tutor_user'@'localhost';"
echo "  FLUSH PRIVILEGES;"
echo "  source ${APP_DIR}/database/init.sql;"
echo ""

# ── 5. 部署后端 ───────────────────────────────────────
echo "📁 部署后端..."
mkdir -p ${APP_DIR}/backend/uploads
cd ${APP_DIR}/backend
npm install --production

# 检查 .env 是否存在
if [ ! -f .env ]; then
    cp .env.example .env
    echo "⚠️  请编辑 ${APP_DIR}/backend/.env 填写正确配置！"
    exit 1
fi

# PM2 启动/重启
pm2 describe tutor-api > /dev/null 2>&1 && pm2 restart tutor-api || pm2 start src/app.js --name tutor-api
pm2 save
pm2 startup

# ── 6. 构建前端 ───────────────────────────────────────
echo "🔨 构建前端..."
cd ${APP_DIR}/frontend
npm install
npm run build

# ── 7. 配置 Nginx ─────────────────────────────────────
cp ${APP_DIR}/deploy/nginx.conf /etc/nginx/conf.d/tutor-booking.conf
nginx -t && systemctl reload nginx

echo ""
echo "✅ 部署完成！"
echo "📌 接下来请："
echo "   1. 编辑 ${APP_DIR}/backend/.env 填写数据库密码、JWT密钥、支付参数"
echo "   2. 将 SSL 证书放到 /etc/nginx/ssl/ 目录"
echo "   3. 将 nginx.conf 中的 yourdomain.com 替换为真实域名"
echo "   4. pm2 restart tutor-api 重启后端"
echo "   5. 访问 https://yourdomain.com 验证"
