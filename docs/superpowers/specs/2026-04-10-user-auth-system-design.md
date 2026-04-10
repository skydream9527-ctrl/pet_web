# 用户与认证系统设计文档

## 项目概述

基于现有 pet-shop 项目扩展，采用现代技术栈构建生产级用户与认证系统。这是完整电商平台的第一个子项目。

---

## 一、系统架构

```
┌─────────────────────────────────────────────────────────┐
│                      前端应用                           │
│                 (Vue3 / React SPA)                      │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│                    API Gateway                          │
│              (Express + 中间件层)                        │
│  ┌──────────┬──────────┬──────────┬──────────┐        │
│  │ 认证中间件 │ 权限中间件 │ 日志中间件 │ 限流中间件 │        │
│  └──────────┴──────────┴──────────┴──────────┘        │
└─────────────────────────────────────────────────────────┘
                            │
          ┌─────────────────┼─────────────────┐
          ▼                 ▼                 ▼
   ┌────────────┐    ┌────────────┐    ┌────────────┐
   │  Auth 服务  │    │ User 服务  │    │ Admin 服务 │
   │            │    │            │    │            │
   │ 注册/登录   │    │ 个人中心   │    │ 用户管理   │
   │ Token管理  │    │ 地址管理   │    │ 角色管理   │
   │ 密码找回   │    │ 收藏/历史  │    │ 权限分配   │
   └────────────┘    └────────────┘    └────────────┘
          │                 │                 │
          └─────────────────┼─────────────────┘
                            ▼
          ┌─────────────────────────────────────┐
          │            数据层                    │
          │  ┌────────────┐    ┌────────────┐   │
          │  │   MySQL    │    │   Redis    │   │
          │  │ (持久存储) │    │ (缓存/会话)│   │
          │  └────────────┘    └────────────┘   │
          └─────────────────────────────────────┘
```

### 技术栈

| 层面 | 技术选型 | 版本 |
|------|----------|------|
| 框架 | Express.js | 4.x |
| ORM | Sequelize | 6.x |
| 数据库 | MySQL | 8.0 |
| 缓存 | Redis | 7.x |
| 认证 | JWT (jsonwebtoken) | - |
| 加密 | bcrypt | - |
| 邮件 | Nodemailer | - |
| 校验 | Joi / express-validator | - |

---

## 二、用户角色与权限

### 四角色 RBAC 体系

| 角色 | 标识 | 说明 |
|------|------|------|
| 普通用户 | user | 浏览商品、下单、管理个人信息 |
| 商家 | merchant | 商品管理、订单处理、数据查看 |
| 运营 | operator | 用户管理、内容审核、数据统计 |
| 超级管理员 | admin | 所有权限、系统配置、角色权限管理 |

### 权限模块划分

| 模块 | 权限示例 |
|------|----------|
| 用户管理 | user:read, user:create, user:update, user:delete, user:status |
| 角色管理 | role:read, role:update |
| 商品管理 | product:read, product:create, product:update, product:delete |
| 订单管理 | order:read, order:update, order:cancel |
| 数据统计 | stats:view, stats:export |

---

## 三、数据模型

### 用户表 (users)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK AUTO | 主键 |
| email | VARCHAR(100) UNIQUE | 邮箱（登录账号） |
| password | VARCHAR(255) | bcrypt 加密密码 |
| nickname | VARCHAR(50) | 昵称 |
| avatar | VARCHAR(255) | 头像 URL |
| status | TINYINT | 状态：0禁用 1正常 |
| email_verified | BOOLEAN | 邮箱是否验证 |
| last_login_at | DATETIME | 最后登录时间 |
| last_login_ip | VARCHAR(45) | 最后登录 IP |
| created_at | DATETIME | 注册时间 |
| updated_at | DATETIME | 更新时间 |

### 角色表 (roles)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK AUTO | 主键 |
| name | VARCHAR(50) | 角色名：user/merchant/operator/admin |
| display_name | VARCHAR(50) | 显示名称 |
| description | VARCHAR(255) | 描述 |
| created_at | DATETIME | 创建时间 |

### 权限表 (permissions)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK AUTO | 主键 |
| name | VARCHAR(100) | 权限标识：user:read, order:create 等 |
| description | VARCHAR(255) | 描述 |
| module | VARCHAR(50) | 所属模块：user/order/product 等 |

### 用户角色关联表 (user_roles)

| 字段 | 类型 | 说明 |
|------|------|------|
| user_id | INT FK | 用户 ID |
| role_id | INT FK | 角色 ID |
| created_at | DATETIME | 分配时间 |

### 角色权限关联表 (role_permissions)

| 字段 | 类型 | 说明 |
|------|------|------|
| role_id | INT FK | 角色 ID |
| permission_id | INT FK | 权限 ID |

### 收货地址表 (addresses)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK AUTO | 主键 |
| user_id | INT FK | 用户 ID |
| name | VARCHAR(50) | 收货人姓名 |
| phone | VARCHAR(20) | 联系电话 |
| province | VARCHAR(50) | 省份 |
| city | VARCHAR(50) | 城市 |
| district | VARCHAR(50) | 区/县 |
| address | VARCHAR(255) | 详细地址 |
| is_default | BOOLEAN | 是否默认地址 |
| created_at | DATETIME | 创建时间 |

### 收藏表 (favorites)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK AUTO | 主键 |
| user_id | INT FK | 用户 ID |
| product_id | INT FK | 商品 ID |
| created_at | DATETIME | 收藏时间 |

### 浏览历史表 (browse_history)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK AUTO | 主键 |
| user_id | INT FK | 用户 ID |
| product_id | INT FK | 商品 ID |
| viewed_at | DATETIME | 浏览时间 |

### 密码重置表 (password_resets)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK AUTO | 主键 |
| user_id | INT FK | 用户 ID |
| token | VARCHAR(255) | 重置令牌 |
| expires_at | DATETIME | 过期时间 |
| used | BOOLEAN | 是否已使用 |

---

## 四、API 接口设计

### 认证模块 `/api/auth`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | /register | 用户注册 | 公开 |
| POST | /login | 用户登录 | 公开 |
| POST | /logout | 用户登出 | 登录用户 |
| POST | /refresh-token | 刷新 Token | 登录用户 |
| POST | /forgot-password | 发送重置邮件 | 公开 |
| POST | /reset-password | 重置密码 | 公开 |
| GET | /me | 获取当前用户信息 | 登录用户 |

### 用户中心 `/api/user`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /profile | 获取个人资料 | 登录用户 |
| PUT | /profile | 更新个人资料 | 登录用户 |
| PUT | /password | 修改密码 | 登录用户 |
| PUT | /avatar | 上传头像 | 登录用户 |
| DELETE | /account | 注销账号 | 登录用户 |

### 地址管理 `/api/user/addresses`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | / | 获取地址列表 | 登录用户 |
| POST | / | 新增收货地址 | 登录用户 |
| PUT | /:id | 更新地址 | 登录用户 |
| DELETE | /:id | 删除地址 | 登录用户 |
| PUT | /:id/default | 设为默认地址 | 登录用户 |

### 收藏与历史 `/api/user`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /favorites | 获取收藏列表 | 登录用户 |
| POST | /favorites | 添加收藏 | 登录用户 |
| DELETE | /favorites/:productId | 取消收藏 | 登录用户 |
| GET | /history | 获取浏览历史 | 登录用户 |
| DELETE | /history | 清空浏览历史 | 登录用户 |

### 后台管理 - 用户管理 `/api/admin/users`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | / | 获取用户列表 | admin/operator |
| GET | /:id | 获取用户详情 | admin/operator |
| PUT | /:id/status | 启用/禁用用户 | admin |
| PUT | /:id/role | 修改用户角色 | admin |

### 后台管理 - 角色权限 `/api/admin/roles`

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | / | 获取角色列表 | admin |
| GET | /:id/permissions | 获取角色权限 | admin |
| PUT | /:id/permissions | 更新角色权限 | admin |

### 统一响应格式

```json
{
  "code": 0,
  "message": "success",
  "data": { }
}
```

```json
{
  "code": 1001,
  "message": "邮箱已存在",
  "data": null
}
```

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 100,
      "totalPages": 5
    }
  }
}
```

---

## 五、核心业务流程

### 注册流程

```
用户输入邮箱+密码+昵称 → 参数校验 → 检查邮箱 → 密码加密 → 创建用户(默认角色user) → 生成Token → 返回用户信息+Token
```

### 登录流程

```
用户输入邮箱+密码 → 查询用户 → 检查状态 → 验证密码 → 更新登录信息 → 生成Token(存储refreshToken到Redis) → 返回用户信息+Token+角色权限
```

### 密码重置流程

```
用户输入邮箱 → 查询用户 → 生成Token(32位,1小时有效) → 存储Token → 发送邮件 → 返回成功提示

用户点击链接 → 输入新密码 → 验证Token → 更新密码
```

### Token 刷新流程

```
客户端发送refreshToken → 验证Token → 检查Redis → 生成新Token → 更新Redis → 返回新Token
```

### 权限校验流程

```
请求到达 → 认证中间件(解析Token/验证Token/查询用户/加载权限) → 权限检查 → 继续处理请求
```

---

## 六、项目目录结构

```
pet-shop-v2/
├── src/
│   ├── config/
│   │   ├── index.js
│   │   ├── database.js
│   │   ├── redis.js
│   │   └── email.js
│   ├── models/
│   │   ├── index.js
│   │   ├── User.js
│   │   ├── Role.js
│   │   ├── Permission.js
│   │   ├── Address.js
│   │   ├── Favorite.js
│   │   ├── History.js
│   │   └── PasswordReset.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── user.controller.js
│   │   └── admin.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── email.service.js
│   │   └── permission.service.js
│   ├── middlewares/
│   │   ├── auth.js
│   │   ├── permission.js
│   │   ├── validator.js
│   │   ├── rateLimiter.js
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   └── admin.routes.js
│   ├── validators/
│   │   ├── auth.validator.js
│   │   └── user.validator.js
│   ├── utils/
│   │   ├── jwt.js
│   │   ├── bcrypt.js
│   │   ├── response.js
│   │   └── logger.js
│   └── app.js
├── tests/
│   ├── unit/
│   └── integration/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 七、安全措施

| 安全项 | 实现方式 |
|--------|----------|
| 密码安全 | bcrypt 加密，cost factor = 10 |
| Token 安全 | accessToken 2h 过期，refreshToken 7d，存储于 Redis |
| 限流防护 | express-rate-limit：登录 5次/分钟，API 100次/分钟 |
| SQL 注入 | Sequelize 参数化查询 |
| XSS 防护 | 输入过滤 + helmet 中间件 |
| CSRF 防护 | SameSite Cookie + Token 验证 |
| 密码重置 | Token 1小时过期，单次使用，作废后删除 |
| 敏感信息 | .env 环境变量管理，不提交到 Git |
| 日志审计 | 记录登录、操作、错误日志 |

---

## 八、错误码设计

| 范围 | 模块 |
|------|------|
| 0 | 成功 |
| 1000-1999 | 认证相关 |
| 2000-2999 | 用户相关 |
| 3000-3999 | 权限相关 |
| 5000-5999 | 系统错误 |

### 常用错误码

| 错误码 | 说明 |
|--------|------|
| 1001 | 邮箱已存在 |
| 1002 | 用户不存在 |
| 1003 | 密码错误 |
| 1004 | 账号已禁用 |
| 1005 | Token 无效 |
| 1006 | Token 已过期 |
| 1007 | 邮箱未验证 |
| 2001 | 地址不存在 |
| 2002 | 地址数量超限（最多10个） |
| 3001 | 无权限访问 |
| 3002 | 角色不存在 |
| 5001 | 服务器内部错误 |
| 5002 | 数据库错误 |
| 5003 | 邮件发送失败 |

---

## 九、用户中心功能

### 标准版功能列表

| 功能 | 说明 |
|------|------|
| 个人信息 | 查看/修改昵称、邮箱 |
| 修改密码 | 需验证旧密码 |
| 头像上传 | 支持图片格式，大小限制 2MB |
| 收货地址 | 增删改查，设为默认，最多10个 |
| 收藏夹 | 添加/取消收藏，查看收藏列表 |
| 浏览历史 | 自动记录，可清空 |
| 账号注销 | 软删除，数据保留30天后永久删除 |

---

## 十、后续子项目

| 阶段 | 子项目 | 核心模块 |
|------|--------|----------|
| 2 | 商品管理系统 | 商品CRUD、分类、库存、图片上传、规格SKU |
| 3 | 订单交易系统 | 购物车、订单流程、地址管理、状态流转 |
| 4 | 支付系统 | 支付网关集成、退款、账单 |
| 5 | 营销系统 | 优惠券、秒杀、推荐、积分 |
| 6 | 数据分析系统 | 销售报表、用户行为、热力图 |
| 7 | 后台管理系统 | 管理员界面、权限控制、操作日志 |