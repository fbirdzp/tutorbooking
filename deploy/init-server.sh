#!/bin/bash
# ============================================
# 阿里云服务器初始化脚本
# 适用于 Ubuntu 20.04+ / CentOS 7+
# ============================================

set -e

echo "========================================"
echo "  Tutor Booking 服务器初始化脚本"
echo "========================================"

# ----------------------------------------
# 检测操作系统
# ----------------------------------------
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$ID
    VER=$VERSION_ID
else
    echo "无法检测操作系统"
    exit 1
fi

echo "检测到系统: $OS $VER"

# ----------------------------------------
# 配置变量（根据你的实际情况修改）
# ----------------------------------------
PROJECT_DIR="/var/www/tutor-booking"
DB_NAME="tutor_booking"
DB_USER="tutorapp"
DB_PASS="ChangeThisPassword123!"  # TODO: 修改为强密码
DOMAIN="yourdomain.com"           # TODO: 修改为你的域名
EMAIL="your@email.com"             # TODO: 修改为你的邮箱

# ----------------------------------------
# 更新系统
# ----------------------------------------
echo "[1/8] 更新系统..."
if [ "$OS" = "ubuntu" ]; then
    apt update && apt upgrade -y
elif [ "$OS" = "centos" ]; then
    yum update -y
fi

# ----------------------------------------
# 安装基础软件
# ----------------------------------------
echo "[2/8] 安装基础软件..."

if [ "$OS" = "ubuntu" ]; then
    apt install -y curl wget git nginx mysql-server certbot python3-certbot-nginx
elif [ "$OS" = "centos" ]; then
    yum install -y curl wget git nginx mariadb-server
fi

# ----------------------------------------
# 安装 Node.js 18
# ----------------------------------------
echo "[3/8] 安装 Node.js 18..."

if [ "$OS" = "ubuntu" ]; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
    apt install -y nodejs
elif [ "$OS" = "centos" ]; then
    curl -fsSL https://rpm.nodesource.com/setup_18.x | bash -
    yum install -y nodejs
fi

node -v
npm -v

# ----------------------------------------
# 配置 MySQL/MariaDB
# ----------------------------------------
echo "[4/8] 配置数据库..."

if [ "$OS" = "ubuntu" ]; then
    systemctl start mysql
    systemctl enable mysql
elif [ "$OS" = "centos" ]; then
    systemctl start mariadb
    systemctl enable mariadb
fi

# 创建数据库和用户
mysql -e "CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -e "CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';"
mysql -e "GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';"
mysql -e "FLUSH PRIVILEGES;"

echo "数据库创建完成: ${DB_NAME} / ${DB_USER}"

# ----------------------------------------
# 创建项目目录
# ----------------------------------------
echo "[5/8] 创建项目目录..."

mkdir -p ${PROJECT_DIR}
mkdir -p ${PROJECT_DIR}/backend
mkdir -p ${PROJECT_DIR}/frontend
mkdir -p ${PROJECT_DIR}/logs

# ----------------------------------------
# 配置 Nginx
# ----------------------------------------
echo "[6/8] 配置 Nginx..."

# 创建 Nginx 配置
cat > /etc/nginx/sites-available/tutor-booking << EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};

    root ${PROJECT_DIR}/frontend/dist;
    index index.html;

    # 前端路由支持（SPA）
    location / {
        try_files \$uri \$uri/ /index.html;
    }

    # API 反向代理
    location /api {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_cache_bypass \$http_upgrade;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
}
EOF

# 启用配置
ln -sf /etc/nginx/sites-available/tutor-booking /etc/nginx/sites-enabled/

# 测试配置
nginx -t

# 重启 Nginx
systemctl restart nginx
systemctl enable nginx

# ----------------------------------------
# 配置 SSL 证书（可选）
# ----------------------------------------
echo "[7/8] 配置 SSL 证书（可选）..."

if [ "$DOMAIN" != "yourdomain.com" ]; then
    echo "跳过 SSL 配置（请手动运行 certbot）"
    echo "运行: certbot --nginx -d ${DOMAIN}"
else
    echo "请在配置正确的域名后申请 SSL 证书"
fi

# ----------------------------------------
# 配置 Systemd 服务
# ----------------------------------------
echo "[8/8] 配置 Systemd 服务..."

# 创建 www-data 用户（如果不存在）
id -u www-data &>/dev/null || useradd -r -s /usr/sbin/nologin www-data

# 设置目录权限
chown -R www-data:www-data ${PROJECT_DIR}

# 创建服务文件
cat > /etc/systemd/system/tutor-booking.service << EOF
[Unit]
Description=Tutor Booking API Service
After=network.target mysql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=${PROJECT_DIR}/backend
ExecStart=/usr/bin/node ${PROJECT_DIR}/backend/src/app.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

# 重新加载 systemd
systemctl daemon-reload
systemctl enable tutor-booking

# ----------------------------------------
# 完成
# ----------------------------------------
echo ""
echo "========================================"
echo "  初始化完成！"
echo "========================================"
echo ""
echo "后续步骤："
echo "1. 上传项目代码到 ${PROJECT_DIR}"
echo "2. 配置后端环境变量: ${PROJECT_DIR}/backend/.env"
echo "3. 导入数据库表"
echo "4. 启动服务: systemctl start tutor-booking"
echo "5. 申请 SSL: certbot --nginx -d ${DOMAIN}"
echo ""
echo "数据库信息:"
echo "  数据库名: ${DB_NAME}"
echo "  用户名:   ${DB_USER}"
echo "  密码:     ${DB_PASS}"
echo ""