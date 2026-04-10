# 宠物电商平台用户认证系统

生产级宠物电商平台用户认证系统，基于 Express.js + Sequelize + MySQL + Redis 构建，提供完整的用户注册/登录、JWT 双 Token 认证、RBAC 权限管理、个人中心及后台管理功能。

## 功能特性

- 用户注册/登录（邮箱验证码 + 密码）
- JWT 双 Token 认证（Access Token + Refresh Token）
- 四角色 RBAC 权限体系（user / merchant / operator / admin）
- 个人中心（资料查看与编辑、头像上传）
- 收货地址管理（增删改查、设为默认）
- 收藏夹与浏览历史
- 密码重置邮件
- 后台用户管理（列表查询、状态管理、角色分配）

## 技术栈

| 技术 | 版本/说明 |
|------|-----------|
| Express.js | 4.x - Web 框架 |
| Sequelize | 6.x - ORM |
| MySQL | 8.0 - 关系型数据库 |
| Redis | 7.x - 缓存 / Token 存储 / 会话管理 |
| JWT | jsonwebtoken - Token 签发与验证 |
| bcrypt | 密码加密 |
| Nodemailer | 邮件发送（验证码、密码重置） |
| Joi | 请求参数校验 |
| Jest + Supertest | 单元测试与集成测试 |

## 快速开始

### 环境要求

- Node.js >= 16
- MySQL 8.0
- Redis 7.x

### 安装

```bash
git clone <repository-url>
cd pet-shop-auth
npm install
cp .env.example .env
```

编辑 `.env` 文件，配置数据库连接、Redis 连接、JWT 密钥、邮件服务等参数。

### 数据库初始化

```bash
node src/scripts/seed.js
```

种子脚本执行后会创建默认管理员账号：

- 邮箱：`admin@petshop.com`
- 密码：`admin123456`

### 启动

```bash
# 开发模式（热重载）
npm run dev

# 生产模式
npm start
```

### 测试

```bash
npm test
```

## API 文档

### 认证模块 `/api/auth`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | `/api/auth/register` | 用户注册 | 公开 |
| POST | `/api/auth/login` | 用户登录 | 公开 |
| POST | `/api/auth/send-verify-code` | 发送邮箱验证码 | 公开 |
| POST | `/api/auth/verify-email` | 验证邮箱 | 公开 |
| POST | `/api/auth/reset-password` | 发送密码重置邮件 | 公开 |
| POST | `/api/auth/reset-password/confirm` | 确认密码重置 | 公开 |
| POST | `/api/auth/refresh` | 刷新 Access Token | 公开 |
| POST | `/api/auth/logout` | 退出登录 | 已认证 |

### 用户模块 `/api/user`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/user/profile` | 获取个人资料 | 已认证 |
| PUT | `/api/user/profile` | 更新个人资料 | 已认证 |
| POST | `/api/user/avatar` | 上传头像 | 已认证 |
| PUT | `/api/user/password` | 修改密码 | 已认证 |
| GET | `/api/user/addresses` | 获取地址列表 | 已认证 |
| POST | `/api/user/addresses` | 新增地址 | 已认证 |
| PUT | `/api/user/addresses/:id` | 更新地址 | 已认证 |
| DELETE | `/api/user/addresses/:id` | 删除地址 | 已认证 |
| PUT | `/api/user/addresses/:id/default` | 设为默认地址 | 已认证 |
| GET | `/api/user/favorites` | 获取收藏夹 | 已认证 |
| POST | `/api/user/favorites/:productId` | 添加收藏 | 已认证 |
| DELETE | `/api/user/favorites/:productId` | 取消收藏 | 已认证 |
| GET | `/api/user/history` | 获取浏览历史 | 已认证 |
| POST | `/api/user/history/:productId` | 记录浏览 | 已认证 |

### 后台管理 `/api/admin`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/admin/users` | 用户列表（分页/搜索） | admin |
| GET | `/api/admin/users/:id` | 用户详情 | admin |
| PUT | `/api/admin/users/:id/status` | 启用/禁用用户 | admin |
| PUT | `/api/admin/users/:id/role` | 修改用户角色 | admin |
| DELETE | `/api/admin/users/:id` | 删除用户 | admin |

## 错误码

| 错误码 | 说明 |
|--------|------|
| 1001 | 邮箱已存在 |
| 1002 | 用户不存在 |
| 1003 | 密码错误 |
| 1004 | 账号已禁用 |
| 1005 | Token 无效 |
| 1006 | Token 已过期 |
| 3001 | 无权限访问 |
| 5001 | 服务器内部错误 |

## License

MIT
