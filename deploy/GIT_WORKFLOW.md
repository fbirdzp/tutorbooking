# Tutor Booking 项目 Git 工作流规范

## 🚀 快速开始

### 1. 初始化 Git 仓库（首次）

```bash
cd tutor-booking

# 初始化仓库
git init

# 配置用户信息
git config user.name "你的名字"
git config user.email "your@email.com"

# 添加所有文件
git add .

# 首次提交
git commit -m "feat: 初始项目骨架

- 后端：Node.js + Express API
- 前端：React + Tailwind + Vite
- 数据库：MySQL 核心表设计
- 部署：Nginx 配置"
```

### 2. 关联远程仓库

#### 方案 A：GitHub（推荐个人项目）
```bash
# 在 GitHub 创建新仓库后
git remote add origin https://github.com/你的用户名/tutor-booking.git
git branch -M main
git push -u origin main
```

#### 方案 B：GitLab（推荐企业/私有项目）
```bash
# 在 GitLab 创建新仓库后
git remote add origin git@gitlab.com:你的用户名/tutor-booking.git
git branch -M main
git push -u origin main
```

---

## 📐 分支策略

采用 Git Flow 简化版：

| 分支 | 用途 | 命名规则 |
|------|------|----------|
| `main` | 生产环境代码 | 只能通过 MR 合并 |
| `develop` | 开发环境代码 | 功能分支合并至此 |
| `feature/*` | 新功能开发 | feature/功能名 |
| `fix/*` | Bug修复 | fix/bug描述 |
| `hotfix/*` | 紧急修复 | hotfix/问题描述 |

### 开发流程

```bash
# 1. 从 develop 创建功能分支
git checkout develop
git pull origin develop
git checkout -f feature/教师详情页

# 2. 开发完成后提交
git add .
git commit -m "feat: 添加教师详情页和日历选择组件"

# 3. 推送到远程
git push origin feature/教师详情页

# 4. 在 GitLab/GitHub 创建 Merge Request
# 合并到 develop 分支
```

---

## 📝 提交规范

### 提交信息格式

```
<类型>(<范围>): <描述>

[可选的详细说明]

[可选的关联Issue]
```

### 类型说明

| 类型 | 含义 | 示例 |
|------|------|------|
| `feat` | 新功能 | feat(booking): 添加支付功能 |
| `fix` | Bug修复 | fix(calendar): 修复时段选择冲突 |
| `docs` | 文档更新 | docs: 更新部署文档 |
| `style` | 代码格式 | style: 格式化代码 |
| `refactor` | 重构 | refactor(auth): 简化登录逻辑 |
| `perf` | 性能优化 | perf(list): 优化列表渲染 |
| `test` | 测试 | test: 添加单元测试 |
| `chore` | 维护 | chore(deps): 更新依赖版本 |

### 示例

```bash
# 好的提交信息
git commit -m "feat(teacher): 添加教师详情页日历组件

- 集成 FullCalendar 显示可用时段
- 支持移动端触摸滑动
- 关联 #12"

git commit -m "fix(payment): 修复支付宝回调验签失败问题"

git commit -m "docs: 补充 Nginx SSL 配置步骤"
```

---

## 🔧 常用命令速查

```bash
# 查看状态
git status

# 查看提交历史
git log --oneline -10

# 撤销未提交的修改
git checkout -- .

# 查看分支
git branch -a

# 删除本地分支
git branch -d feature/xxx

# 强制删除未合并的分支
git branch -D feature/xxx

# 拉取并合并
git pull origin develop

# 变基（保持提交历史线性）
git rebase develop

# 标签（发布版本）
git tag -a v1.0.0 -m "首次发布"
git push origin v1.0.0
```

---

## 🔐 安全提醒

**不要提交以下内容到仓库：**

1. `.env` 文件（包含数据库密码、API密钥）
2. `node_modules/` 目录
3. `.env.local`, `.env.production`
4. 日志文件 `*.log`
5. IDE 配置文件 `.idea/`, `*.swp`

项目已配置 `.gitignore` 自动排除这些文件。

---

## 📦 后续步骤

1. 创建 GitLab/GitHub 仓库
2. 初始化本地 Git 并推送
3. 配置 CI/CD 自动部署（见 `deploy/.gitlab-ci.yml`）
4. 部署到阿里云服务器
