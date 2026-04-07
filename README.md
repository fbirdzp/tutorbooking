# 学科辅导约课平台

## 项目结构

```
tutor-booking/
├── backend/              # Node.js + Express 后端
│   ├── config/
│   │   └── database.js   # MySQL连接池
│   ├── src/
│   │   ├── app.js        # 应用入口
│   │   ├── middleware/
│   │   │   └── auth.js   # JWT鉴权
│   │   └── routes/
│   │       ├── auth.js         # 注册/登录
│   │       ├── teachers.js     # 教师管理
│   │       ├── availabilities.js # 时段管理
│   │       ├── bookings.js     # 预约订单（含防并发锁）
│   │       ├── payment.js      # 支付（微信/支付宝）
│   │       ├── reviews.js      # 评价
│   │       ├── users.js        # 用户
│   │       ├── notifications.js # 通知
│   │       └── admin.js        # 管理后台
│   ├── .env.example       # 环境变量模板
│   └── package.json
│
├── frontend/             # React + Vite + Tailwind 前端
│   ├── src/
│   │   ├── App.jsx       # 路由配置（含权限守卫）
│   │   ├── components/
│   │   │   ├── layout/   # 主布局（顶部导航+移动底导）
│   │   │   └── coach/    # 教师卡片
│   │   ├── pages/        # 所有页面
│   │   ├── hooks/        # useAuthStore（Zustand）
│   │   └── utils/        # api.js（Axios封装）
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── database/
│   └── init.sql          # 完整建表SQL（7张表）
│
└── deploy/
    ├── nginx.conf        # Nginx配置（HTTPS+反代）
    └── deploy.sh         # 一键部署脚本
```

## 快速开始

### 第一步：初始化数据库
```bash
mysql -u root -p < database/init.sql
```

### 第二步：启动后端
```bash
cd backend
cp .env.example .env
# 编辑 .env 填写数据库密码等配置
npm install
npm run dev    # 开发模式
# 或
npm start      # 生产模式
```

### 第三步：启动前端
```bash
cd frontend
npm install
npm run dev    # 开发模式：http://localhost:3000
# 或
npm run build  # 生产构建
```

## API 接口列表

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/register | 注册 |
| POST | /api/auth/login | 登录 |
| GET  | /api/teachers | 教师列表（筛选+分页） |
| GET  | /api/teachers/:id | 教师详情+时段+评价 |
| PUT  | /api/teachers/profile | 更新教师资料 |
| POST | /api/availabilities | 教师设置时段 |
| DELETE | /api/availabilities/:id | 删除时段 |
| POST | /api/bookings | 创建预约（防并发锁） |
| GET  | /api/bookings/my | 我的预约列表 |
| POST | /api/bookings/:id/cancel | 取消预约 |
| POST | /api/payment/create | 创建支付订单 |
| POST | /api/payment/wechat/notify | 微信支付回调 |
| POST | /api/payment/alipay/notify | 支付宝回调 |
| POST | /api/reviews | 提交评价 |
| GET  | /api/admin/teachers/pending | 待审核教师 |
| POST | /api/admin/teachers/:id/review | 审核教师 |
| GET  | /api/admin/stats | 数据统计 |

## 待完善功能（TODO注释位置）

1. **短信验证码**：`backend/src/routes/auth.js` - 接入阿里云SMS
2. **微信支付**：`backend/src/routes/payment.js` - 接入微信支付V3 API
3. **支付宝支付**：`backend/src/routes/payment.js` - 接入支付宝PC/H5支付
4. **图片上传**：`backend/src/routes/users.js` - 接入阿里云OSS
5. **上课提醒**：定时任务，提前1小时发送短信提醒
