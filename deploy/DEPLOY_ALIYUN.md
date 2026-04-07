# 阿里云服务器部署指南
# 从零到上线完整步骤

---

## 第一步：购买阿里云 ECS 服务器

### 配置推荐
| 项目 | 推荐配置 |
|------|----------|
| **地域** | 选择离用户最近的（如你在上海，选华东2）|
| **实例规格** | ecs.t6-c1m1.large（2核2G，学生够用）|
| **系统** | CentOS 7.9 或 Ubuntu 20.04 LTS |
| **带宽** | 1-5M（根据访问量）|
| **存储** | 40GB SSD云盘 |

### 开放安全组端口
在阿里云控制台 → 安全组 → 配置规则，添加：

| 协议 | 端口 | 说明 |
|------|------|------|
| TCP | 22 | SSH远程连接 |
| TCP | 80 | HTTP网站访问 |
| TCP | 443 | HTTPS网站访问 |
| TCP | 3306 | MySQL（可选，建议只内网访问）|
| TCP | 5000 | 后端API（只内网）|

---

## 第二步：SSH 连接到服务器

```bash
# Mac/Linux 终端
ssh root@你的服务器IP

# 首次连接会提示确认，输入 yes
# 然后输入购买时设置的密码
```

> 💡 **技巧**：推荐配置 SSH 密钥登录，省得每次输入密码

---

## 第三步：安装基础软件

### 3.1 更新系统（Ubuntu）

```bash
apt update && apt upgrade -y
```

### 3.2 安装 Node.js 18

```bash
# 方法一：使用 NodeSource（推荐）
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# 验证
node -v   # 应该显示 v18.x.x
npm -v
```

### 3.3 安装 MySQL

```bash
# Ubuntu
apt install -y mysql-server

# 启动并设置开机自启
systemctl start mysql
systemctl enable mysql

# 初始化设置（按提示设置root密码）
mysql_secure_installation
```

### 3.4 安装 Nginx

```bash
apt install -y nginx

# 启动并设置开机自启
systemctl start nginx
systemctl enable nginx

# 验证
nginx -v
```

### 3.5 安装 Git

```bash
apt install -y git
```

---

## 第四步：配置 MySQL 数据库

### 4.1 登录 MySQL

```bash
mysql -u root -p
# 输入密码
```

### 4.2 创建数据库和用户

```sql
-- 创建数据库
CREATE DATABASE tutor_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建应用专用用户（安全起见，不要用root）
CREATE USER 'tutorapp'@'localhost' IDENTIFIED BY '这里改成你的强密码';

-- 授权
GRANT ALL PRIVILEGES ON tutor_booking.* TO 'tutorapp'@'localhost';

-- 刷新权限
FLUSH PRIVILEGES;

-- 退出
EXIT;
```

### 4.3 导入数据表

```bash
# 把本地 init.sql 上传到服务器
# 然后执行
mysql -u tutorapp -p tutor_booking < /root/tutor-booking/database/init.sql
```

---

## 第五步：上传项目代码

### 方式 A：通过 Git 拉取（推荐）

```bash
# 先在 GitHub/GitLab 创建仓库，上传代码
# 然后在服务器上克隆

cd /var/www
git clone https://github.com/你的用户名/tutor-booking.git
cd tutor-booking

# 安装后端依赖
cd backend
npm install --production

# 回到项目根目录
cd ..
```

### 方式 B：rsync 手动上传

```bash
# 在本地执行（Mac/Linux）
rsync -avz --exclude='node_modules' --exclude='.git' ./tutor-booking/ root@你的服务器IP:/var/www/tutor-booking/
```

---

## 第六步：配置后端环境变量

```bash
cd /var/www/tutor-booking/backend
cp .env.example .env
nano .env
```

修改以下内容：

```env
# 数据库
DB_HOST=localhost
DB_PORT=3306
DB_USER=tutorapp
DB_PASSWORD=你刚才设置的密码
DB_NAME=tutor_booking

# JWT密钥（改成随机字符串）
JWT_SECRET=改成随机字符串，可用 openssl rand -hex 32 生成

# 微信支付（后续填写）
WECHAT_APPID=your_appid
WECHAT_MCHID=your_mchid
WECHAT_API_KEY=your_api_key

# 支付宝（后续填写）
ALIPAY_APPID=your_appid
ALIPAY_PRIVATE_KEY=your_private_key
ALIPAY_PUBLIC_KEY=alipay_public_key

# 域名
DOMAIN=https://yourdomain.com
```

---

## 第七步：配置 Systemd 服务（开机自启）

```bash
nano /etc/systemd/system/tutor-booking.service
```

写入：

```ini
[Unit]
Description=Tutor Booking API
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/tutor-booking/backend
ExecStart=/usr/bin/node /var/www/tutor-booking/backend/src/app.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
# 重新加载 systemd
systemctl daemon-reload

# 启动服务
systemctl start tutor-booking

# 设置开机自启
systemctl enable tutor-booking

# 查看状态
systemctl status tutor-booking
```

---

## 第八步：配置 Nginx

### 8.1 创建配置文件

```bash
nano /etc/nginx/sites-available/tutor-booking
```

写入：

```nginx
# 前端静态文件
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # 重定向到 HTTPS（等下配好SSL后开启）
    # return 301 https://$server_name$request_uri;
    
    root /var/www/tutor-booking/frontend/dist;
    index index.html;
    
    # 前端路由支持（SPA）
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # API 反向代理
    location /api {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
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
```

### 8.2 启用配置

```bash
# 创建软链接
ln -s /etc/nginx/sites-available/tutor-booking /etc/nginx/sites-enabled/

# 测试配置
nginx -t

# 重启 Nginx
systemctl restart nginx
```

---

## 第九步：申请 SSL 证书（免费）

### 方案一：Let's Encrypt（推荐）

```bash
# 安装 certbot
apt install -y certbot python3-certbot-nginx

# 自动申请并配置
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 按提示输入邮箱，选择同意条款
# 成功后自动配置 HTTPS 并设置自动续期
```

### 方案二：阿里云免费证书

1. 登录阿里云 → SSL证书 → 购买 → 免费型
2. 申请证书 → 填写域名 → 验证
3. 下载 nginx 格式证书
4. 上传到服务器 `/etc/nginx/ssl/`
5. 修改 Nginx 配置启用 HTTPS

### HTTPS 配置示例

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;
    
    # 其他配置同上...
}

# HTTP 自动跳转 HTTPS
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}
```

---

## 第十步：验证部署

```bash
# 1. 检查后端服务
curl http://localhost:5000/api/health

# 2. 检查前端
curl http://localhost

# 3. 检查 Nginx
nginx -t

# 4. 查看服务状态
systemctl status tutor-booking
systemctl status nginx
```

---

## 常见问题排查

### 问题 1：502 Bad Gateway
```bash
# 检查后端是否启动
systemctl status tutor-booking

# 查看日志
journalctl -u tutor-booking -n 50
```

### 问题 2：数据库连接失败
```bash
# 测试数据库连接
mysql -u tutorapp -p -h localhost tutor_booking

# 检查 .env 配置
cat /var/www/tutor-booking/backend/.env
```

### 问题 3：前端刷新 404
```bash
# 确保 try_files 配置正确
# 应该是：try_files $uri $uri/ /index.html;
```

### 问题 4：SSL 证书失效
```bash
# 手动续期
certbot renew

# 测试自动续期（dry-run）
certbot renew --dry-run
```

---

## 一键部署脚本

项目已包含 `deploy/deploy.sh`，在服务器上执行：

```bash
cd /var/www/tutor-booking/deploy
chmod +x deploy.sh
./deploy.sh
```

---

## 后续维护

| 操作 | 命令 |
|------|------|
| 重启后端 | `systemctl restart tutor-booking` |
| 查看后端日志 | `journalctl -u tutor-booking -f` |
| 重启 Nginx | `systemctl restart nginx` |
| 查看 Nginx 日志 | `tail -f /var/log/nginx/error.log` |
| 备份数据库 | `mysqldump -u tutorapp -p tutor_booking > backup.sql` |