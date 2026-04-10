# 用户与认证系统实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建生产级用户认证与管理系统，支持四角色 RBAC 权限体系，实现注册/登录、个人中心、地址管理、收藏/浏览历史、后台用户管理等功能

**Architecture:** Express.js + Sequelize ORM + MySQL 持久化存储 + Redis 缓存会话 + JWT 双 Token 认证

**Tech Stack:** Express.js 4.x, Sequelize 6.x, MySQL 8.0, Redis 7.x, jsonwebtoken, bcrypt, Nodemailer, Joi, Jest, Supertest

---

## 文件映射总览

### 配置文件
- `src/config/index.js` - 配置入口
- `src/config/database.js` - Sequelize MySQL 连接
- `src/config/redis.js` - Redis 连接
- `src/config/email.js` - Nodemailer 配置

### 数据模型
- `src/models/index.js` - 模型初始化与关联
- `src/models/User.js` - 用户模型
- `src/models/Role.js` - 角色模型
- `src/models/Permission.js` - 权限模型
- `src/models/UserRole.js` - 用户角色关联
- `src/models/RolePermission.js` - 角色权限关联
- `src/models/Address.js` - 地址模型
- `src/models/Favorite.js` - 收藏模型
- `src/models/History.js` - 浏览历史模型
- `src/models/PasswordReset.js` - 密码重置模型

### 工具类
- `src/utils/jwt.js` - JWT 生成与验证
- `src/utils/bcrypt.js` - 密码加密与验证
- `src/utils/response.js` - 统一响应格式
- `src/utils/logger.js` - 日志工具

### 中间件
- `src/middlewares/auth.js` - JWT 认证中间件
- `src/middlewares/permission.js` - RBAC 权限检查中间件
- `src/middlewares/validator.js` - 请求参数校验
- `src/middlewares/rateLimiter.js` - 请求限流
- `src/middlewares/errorHandler.js` - 全局错误处理

### 服务层
- `src/services/auth.service.js` - 认证服务
- `src/services/user.service.js` - 用户服务
- `src/services/email.service.js` - 邮件服务
- `src/services/permission.service.js` - 权限服务

### 控制器
- `src/controllers/auth.controller.js` - 认证控制器
- `src/controllers/user.controller.js` - 用户控制器
- `src/controllers/admin.controller.js` - 管理控制器

### 路由
- `src/routes/index.js` - 路由入口
- `src/routes/auth.routes.js` - 认证路由
- `src/routes/user.routes.js` - 用户路由
- `src/routes/admin.routes.js` - 管理路由

### 校验器
- `src/validators/auth.validator.js` - 认证参数校验
- `src/validators/user.validator.js` - 用户参数校验

### 入口与测试
- `src/app.js` - Express 应用入口
- `tests/unit/` - 单元测试
- `tests/integration/` - 集成测试
- `.env.example` - 环境变量示例
- `package.json` - 项目依赖

---

### Task 1: 项目初始化与配置

**Files:**
- Create: `package.json`
- Create: `.env.example`
- Create: `src/config/index.js`
- Create: `src/config/database.js`
- Create: `src/config/redis.js`
- Create: `src/config/email.js`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "pet-shop-v2",
  "version": "1.0.0",
  "description": "宠物电商平台 - 用户认证系统",
  "main": "src/app.js",
  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js",
    "test": "jest --forceExit --detectOpenHandles",
    "test:unit": "jest tests/unit",
    "test:integration": "jest tests/integration",
    "db:migrate": "npx sequelize-cli db:migrate",
    "db:seed": "npx sequelize-cli db:seed:all"
  },
  "dependencies": {
    "express": "^4.18.2",
    "sequelize": "^6.35.1",
    "mysql2": "^3.6.3",
    "redis": "^4.6.10",
    "jsonwebtoken": "^9.0.2",
    "bcrypt": "^5.1.1",
    "nodemailer": "^6.9.7",
    "joi": "^17.11.0",
    "helmet": "^7.1.0",
    "cors": "^2.8.5",
    "express-rate-limit": "^7.1.4",
    "morgan": "^1.10.0",
    "dotenv": "^16.3.1"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "supertest": "^6.3.3",
    "nodemon": "^3.0.2"
  }
}
```

- [ ] **Step 2: 创建 .env.example**

```env
# Server
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=pet_shop
DB_USER=root
DB_PASSWORD=

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_SECRET=your-super-secret-key-change-in-production
JWT_ACCESS_EXPIRES_IN=2h
JWT_REFRESH_EXPIRES_IN=7d

# Email
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your-email@example.com
EMAIL_PASSWORD=your-email-password
EMAIL_FROM=noreply@example.com

# Frontend URL (for password reset links)
FRONTEND_URL=http://localhost:5173
```

- [ ] **Step 3: 创建 src/config/index.js**

```javascript
require('dotenv').config();

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  jwt: {
    secret: process.env.JWT_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '2h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
};
```

- [ ] **Step 4: 创建 src/config/database.js**

```javascript
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    define: { timestamps: true, underscored: true, freezeTableName: true },
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL connected');
  } catch (error) {
    console.error('❌ MySQL connection error:', error.message);
    process.exit(1);
  }
};

module.exports = { sequelize, connectDB };
```

- [ ] **Step 5: 创建 src/config/redis.js**

```javascript
const { createClient } = require('redis');

const redisClient = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  },
  password: process.env.REDIS_PASSWORD || undefined,
});

redisClient.on('error', (err) => console.error('❌ Redis Error:', err.message));
redisClient.on('connect', () => console.log('✅ Redis connected'));

const connectRedis = async () => { await redisClient.connect(); };

module.exports = { redisClient, connectRedis };
```

- [ ] **Step 6: 创建 src/config/email.js**

```javascript
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT, 10) || 587,
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
});

const verifyConnection = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email service ready');
  } catch (error) {
    console.error('❌ Email service error:', error.message);
  }
};

module.exports = { transporter, verifyConnection };
```

- [ ] **Step 7: 安装依赖并 Commit**

```bash
npm install
git add package.json .env.example src/config/
git commit -m "feat: 初始化项目配置"
```

---

### Task 2: 工具类实现

**Files:**
- Create: `src/utils/jwt.js`
- Create: `src/utils/bcrypt.js`
- Create: `src/utils/response.js`
- Create: `src/utils/logger.js`

- [ ] **Step 1: 创建 src/utils/jwt.js**

```javascript
const jwt = require('jsonwebtoken');
const config = require('../config');

const generateAccessToken = (payload) => {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.accessExpiresIn });
};

const generateRefreshToken = (payload) => {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.refreshExpiresIn });
};

const verifyToken = (token) => { return jwt.verify(token, config.jwt.secret); };
const decodeToken = (token) => { return jwt.decode(token); };

module.exports = { generateAccessToken, generateRefreshToken, verifyToken, decodeToken };
```

- [ ] **Step 2: 创建 src/utils/bcrypt.js**

```javascript
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

const hashPassword = async (password) => { return bcrypt.hash(password, SALT_ROUNDS); };
const comparePassword = async (password, hash) => { return bcrypt.compare(password, hash); };

module.exports = { hashPassword, comparePassword };
```

- [ ] **Step 3: 创建 src/utils/response.js**

```javascript
const success = (res, data = null, message = 'success', statusCode = 200) => {
  return res.status(statusCode).json({ code: 0, message, data });
};

const error = (res, code, message, statusCode = 200) => {
  return res.status(statusCode).json({ code, message, data: null });
};

const paginated = (res, list, pagination, message = 'success') => {
  return res.status(200).json({ code: 0, message, data: { list, pagination } });
};

module.exports = { success, error, paginated };
```

- [ ] **Step 4: 创建 src/utils/logger.js**

```javascript
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');

const logDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

const accessLogStream = fs.createWriteStream(path.join(logDir, 'access.log'), { flags: 'a' });
const logger = morgan('combined', { stream: accessLogStream });

const logInfo = (message) => console.log(`[INFO] ${new Date().toISOString()} - ${message}`);
const logError = (message) => console.error(`[ERROR] ${new Date().toISOString()} - ${message}`);

module.exports = { logger, logInfo, logError };
```

- [ ] **Step 5: Commit**

```bash
git add src/utils/
git commit -m "feat: 实现工具类(JWT/加密/响应/日志)"
```

---

### Task 3: 数据模型实现

**Files:** Create all files under `src/models/`

- [ ] **Step 1: 创建 User.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  email: { type: DataTypes.STRING(100), unique: true, allowNull: false },
  password: { type: DataTypes.STRING(255), allowNull: false },
  nickname: { type: DataTypes.STRING(50), allowNull: false },
  avatar: { type: DataTypes.STRING(255), defaultValue: null },
  status: { type: DataTypes.TINYINT, defaultValue: 1 },
  emailVerified: { type: DataTypes.BOOLEAN, field: 'email_verified', defaultValue: false },
  lastLoginAt: { type: DataTypes.DATE, field: 'last_login_at', allowNull: true },
  lastLoginIp: { type: DataTypes.STRING(45), field: 'last_login_ip', allowNull: true },
}, { tableName: 'users', underscored: true, timestamps: true });

module.exports = User;
```

- [ ] **Step 2: 创建 Role.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Role = sequelize.define('Role', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(50), unique: true, allowNull: false },
  displayName: { type: DataTypes.STRING(50), field: 'display_name', allowNull: false },
  description: { type: DataTypes.STRING(255), allowNull: true },
}, { tableName: 'roles', underscored: true, timestamps: true });

module.exports = Role;
```

- [ ] **Step 3: 创建 Permission.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Permission = sequelize.define('Permission', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(100), unique: true, allowNull: false },
  description: { type: DataTypes.STRING(255), allowNull: true },
  module: { type: DataTypes.STRING(50), allowNull: false },
}, { tableName: 'permissions', underscored: true, timestamps: true });

module.exports = Permission;
```

- [ ] **Step 4: 创建 UserRole.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserRole = sequelize.define('UserRole', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, field: 'user_id', allowNull: false },
  roleId: { type: DataTypes.INTEGER, field: 'role_id', allowNull: false },
}, { tableName: 'user_roles', underscored: true, timestamps: true, indexes: [{ unique: true, fields: ['userId', 'roleId'] }] });

module.exports = UserRole;
```

- [ ] **Step 5: 创建 RolePermission.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RolePermission = sequelize.define('RolePermission', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  roleId: { type: DataTypes.INTEGER, field: 'role_id', allowNull: false },
  permissionId: { type: DataTypes.INTEGER, field: 'permission_id', allowNull: false },
}, { tableName: 'role_permissions', underscored: true, timestamps: true, indexes: [{ unique: true, fields: ['roleId', 'permissionId'] }] });

module.exports = RolePermission;
```

- [ ] **Step 6: 创建 Address.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Address = sequelize.define('Address', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, field: 'user_id', allowNull: false },
  name: { type: DataTypes.STRING(50), allowNull: false },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  province: { type: DataTypes.STRING(50), allowNull: false },
  city: { type: DataTypes.STRING(50), allowNull: false },
  district: { type: DataTypes.STRING(50), allowNull: false },
  address: { type: DataTypes.STRING(255), allowNull: false },
  isDefault: { type: DataTypes.BOOLEAN, field: 'is_default', defaultValue: false },
}, { tableName: 'addresses', underscored: true, timestamps: true });

module.exports = Address;
```

- [ ] **Step 7: 创建 Favorite.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Favorite = sequelize.define('Favorite', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, field: 'user_id', allowNull: false },
  productId: { type: DataTypes.INTEGER, field: 'product_id', allowNull: false },
}, { tableName: 'favorites', underscored: true, timestamps: true, indexes: [{ unique: true, fields: ['userId', 'productId'] }] });

module.exports = Favorite;
```

- [ ] **Step 8: 创建 History.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const History = sequelize.define('History', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, field: 'user_id', allowNull: false },
  productId: { type: DataTypes.INTEGER, field: 'product_id', allowNull: false },
  viewedAt: { type: DataTypes.DATE, field: 'viewed_at', defaultValue: DataTypes.NOW },
}, { tableName: 'browse_history', underscored: true, timestamps: false });

module.exports = History;
```

- [ ] **Step 9: 创建 PasswordReset.js**

```javascript
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PasswordReset = sequelize.define('PasswordReset', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, field: 'user_id', allowNull: false },
  token: { type: DataTypes.STRING(255), allowNull: false },
  expiresAt: { type: DataTypes.DATE, field: 'expires_at', allowNull: false },
  used: { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: 'password_resets', underscored: true, timestamps: true });

module.exports = PasswordReset;
```

- [ ] **Step 10: 创建 index.js（模型关联）**

```javascript
const User = require('./User');
const Role = require('./Role');
const Permission = require('./Permission');
const UserRole = require('./UserRole');
const RolePermission = require('./RolePermission');
const Address = require('./Address');
const Favorite = require('./Favorite');
const History = require('./History');
const PasswordReset = require('./PasswordReset');

User.belongsToMany(Role, { through: UserRole, foreignKey: 'userId' });
Role.belongsToMany(User, { through: UserRole, foreignKey: 'roleId' });
Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'roleId' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permissionId' });
User.hasMany(Address, { foreignKey: 'userId', as: 'addresses' });
Address.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(Favorite, { foreignKey: 'userId', as: 'favorites' });
Favorite.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(History, { foreignKey: 'userId', as: 'history' });
History.belongsTo(User, { foreignKey: 'userId' });
User.hasMany(PasswordReset, { foreignKey: 'userId' });
PasswordReset.belongsTo(User, { foreignKey: 'userId' });

module.exports = { User, Role, Permission, UserRole, RolePermission, Address, Favorite, History, PasswordReset };
```

- [ ] **Step 11: Commit**

```bash
git add src/models/
git commit -m "feat: 实现全部数据模型"
```

---

### Task 4: 数据库种子文件

**Files:**
- Create: `src/seeders/01-init-roles.js`
- Create: `src/seeders/02-init-permissions.js`
- Create: `src/seeders/03-init-admin.js`
- Create: `src/seeders/04-init-role-permissions.js`
- Create: `src/scripts/seed.js`

- [ ] **Step 1: 创建 01-init-roles.js**

```javascript
const roles = [
  { name: 'user', display_name: '普通用户', description: '浏览商品、下单、管理个人信息' },
  { name: 'merchant', display_name: '商家', description: '商品管理、订单处理、数据查看' },
  { name: 'operator', display_name: '运营', description: '用户管理、内容审核、数据统计' },
  { name: 'admin', display_name: '超级管理员', description: '所有权限、系统配置、角色权限管理' },
];

const initRoles = async () => {
  const { Role } = require('../models');
  for (const role of roles) await Role.findOrCreate({ where: { name: role.name }, defaults: role });
  console.log('✅ Roles seeded');
};

module.exports = { initRoles };
```

- [ ] **Step 2: 创建 02-init-permissions.js**

```javascript
const permissions = [
  { name: 'user:read', description: '查看用户信息', module: 'user' },
  { name: 'user:create', description: '创建用户', module: 'user' },
  { name: 'user:update', description: '更新用户信息', module: 'user' },
  { name: 'user:delete', description: '删除用户', module: 'user' },
  { name: 'user:status', description: '修改用户状态', module: 'user' },
  { name: 'role:read', description: '查看角色', module: 'role' },
  { name: 'role:update', description: '更新角色权限', module: 'role' },
  { name: 'product:read', description: '查看商品', module: 'product' },
  { name: 'product:create', description: '创建商品', module: 'product' },
  { name: 'product:update', description: '更新商品', module: 'product' },
  { name: 'product:delete', description: '删除商品', module: 'product' },
  { name: 'order:read', description: '查看订单', module: 'order' },
  { name: 'order:update', description: '更新订单', module: 'order' },
  { name: 'order:cancel', description: '取消订单', module: 'order' },
  { name: 'stats:view', description: '查看统计', module: 'stats' },
  { name: 'stats:export', description: '导出统计', module: 'stats' },
];

const initPermissions = async () => {
  const { Permission } = require('../models');
  for (const perm of permissions) await Permission.findOrCreate({ where: { name: perm.name }, defaults: perm });
  console.log('✅ Permissions seeded');
};

module.exports = { initPermissions };
```

- [ ] **Step 3: 创建 03-init-admin.js**

```javascript
const bcrypt = require('bcrypt');

const initAdmin = async () => {
  const { User, Role, UserRole } = require('../models');
  const [adminUser, created] = await User.findOrCreate({
    where: { email: 'admin@petshop.com' },
    defaults: { email: 'admin@petshop.com', password: await bcrypt.hash('admin123456', 10), nickname: '超级管理员', status: 1 },
  });
  if (created) {
    const adminRole = await Role.findOne({ where: { name: 'admin' } });
    await UserRole.findOrCreate({ where: { userId: adminUser.id, roleId: adminRole.id } });
    console.log('✅ Admin user created');
  }
};

module.exports = { initAdmin };
```

- [ ] **Step 4: 创建 04-init-role-permissions.js**

```javascript
const initRolePermissions = async () => {
  const { Role, Permission, RolePermission } = require('../models');
  const rolePermissions = {
    admin: 'all',
    operator: ['user:read', 'user:update', 'product:read', 'order:read', 'order:update', 'stats:view', 'stats:export'],
    merchant: ['product:read', 'product:create', 'product:update', 'product:delete', 'order:read', 'order:update'],
    user: ['product:read', 'order:read', 'order:update', 'order:cancel'],
  };
  for (const [roleName, perms] of Object.entries(rolePermissions)) {
    const role = await Role.findOne({ where: { name: roleName } });
    if (perms === 'all') {
      const allPerms = await Permission.findAll();
      for (const perm of allPerms) await RolePermission.findOrCreate({ where: { roleId: role.id, permissionId: perm.id } });
    } else {
      for (const permName of perms) {
        const perm = await Permission.findOne({ where: { name: permName } });
        await RolePermission.findOrCreate({ where: { roleId: role.id, permissionId: perm.id } });
      }
    }
  }
  console.log('✅ Role permissions assigned');
};

module.exports = { initRolePermissions };
```

- [ ] **Step 5: 创建 src/scripts/seed.js**

```javascript
require('dotenv').config();
const { connectDB, sequelize } = require('../config/database');
const { initRoles } = require('../seeders/01-init-roles');
const { initPermissions } = require('../seeders/02-init-permissions');
const { initAdmin } = require('../seeders/03-init-admin');
const { initRolePermissions } = require('../seeders/04-init-role-permissions');

const seed = async () => {
  try {
    await connectDB();
    await sequelize.sync({ alter: true });
    console.log('✅ Database synced');
    await initRoles();
    await initPermissions();
    await initAdmin();
    await initRolePermissions();
    console.log('🎉 Database seeding complete');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
};
seed();
```

- [ ] **Step 6: Commit**

```bash
git add src/seeders/ src/scripts/
git commit -m "feat: 添加数据库种子数据"
```

---

### Task 5: 中间件实现

**Files:**
- Create: `src/middlewares/auth.js`
- Create: `src/middlewares/permission.js`
- Create: `src/middlewares/validator.js`
- Create: `src/middlewares/rateLimiter.js`
- Create: `src/middlewares/errorHandler.js`

- [ ] **Step 1: 创建 src/middlewares/auth.js**

```javascript
const { verifyToken } = require('../utils/jwt');
const { error } = require('../utils/response');
const { User, Role } = require('../models');
const { redisClient } = require('../config/redis');
const { logError } = require('../utils/logger');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return error(res, 1005, 'Token 无效', 401);

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    const isBlacklisted = await redisClient.get(`blacklist:${token}`);
    if (isBlacklisted) return error(res, 1005, 'Token 已失效', 401);

    const user = await User.findByPk(decoded.id, { include: [{ model: Role, through: { attributes: [] } }] });
    if (!user || user.status !== 1) return error(res, 1004, '账号已禁用', 401);

    req.user = { id: user.id, email: user.email, nickname: user.nickname, avatar: user.avatar, roles: user.Roles?.map(r => r.name) || [] };
    next();
  } catch (err) {
    logError(`Auth middleware error: ${err.message}`);
    if (err.name === 'TokenExpiredError') return error(res, 1006, 'Token 已过期', 401);
    return error(res, 1005, 'Token 无效', 401);
  }
};

module.exports = authMiddleware;
```

- [ ] **Step 2: 创建 src/middlewares/permission.js**

```javascript
const { error } = require('../utils/response');
const { getPermissionsByRoles } = require('../services/permission.service');

const requirePermission = (...requiredPermissions) => {
  return async (req, res, next) => {
    try {
      if (req.user.roles.includes('admin')) return next();
      const userPermissions = await getPermissionsByRoles(req.user.roles);
      const hasPermission = requiredPermissions.some(perm => userPermissions.includes(perm));
      if (!hasPermission) return error(res, 3001, '无权限访问', 403);
      next();
    } catch (err) { return error(res, 3001, '无权限访问', 403); }
  };
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.some(role => req.user.roles.includes(role))) return error(res, 3001, '无权限访问', 403);
    next();
  };
};

module.exports = { requirePermission, requireRole };
```

- [ ] **Step 3: 创建 src/middlewares/validator.js**

```javascript
const { error } = require('../utils/response');

const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const data = req[source];
    const { error: validationError } = schema.validate(data, { abortEarly: false });
    if (validationError) {
      const message = validationError.details.map(d => d.message).join(', ');
      return error(res, 4000, message, 400);
    }
    next();
  };
};

module.exports = { validate };
```

- [ ] **Step 4: 创建 src/middlewares/rateLimiter.js**

```javascript
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({ windowMs: 60 * 1000, max: 5, message: { code: 1008, message: '请求过于频繁，请稍后再试', data: null }, standardHeaders: true, legacyHeaders: false });
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 100, message: { code: 1008, message: '请求过于频繁，请稍后再试', data: null }, standardHeaders: true, legacyHeaders: false });

module.exports = { loginLimiter, apiLimiter };
```

- [ ] **Step 5: 创建 src/middlewares/errorHandler.js**

```javascript
const { error } = require('../utils/response');
const { logError } = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logError(`${req.method} ${req.url} - ${err.message}`);
  if (err.name === 'SequelizeValidationError') return error(res, 5002, err.errors.map(e => e.message).join(', '), 400);
  if (err.name === 'SequelizeUniqueConstraintError') return error(res, 5002, '数据唯一性冲突', 400);
  error(res, 5001, '服务器内部错误', 500);
};

module.exports = errorHandler;
```

- [ ] **Step 6: Commit**

```bash
git add src/middlewares/
git commit -m "feat: 实现全部中间件"
```

---

### Task 6: 服务层实现

**Files:**
- Create: `src/services/auth.service.js`
- Create: `src/services/user.service.js`
- Create: `src/services/email.service.js`
- Create: `src/services/permission.service.js`

- [ ] **Step 1: 创建 src/services/email.service.js**

```javascript
const { transporter } = require('../config/email');
const config = require('../config');

const sendPasswordResetEmail = async (email, resetToken) => {
  const resetUrl = `${config.frontendUrl}/reset-password?token=${resetToken}`;
  const mailOptions = {
    from: process.env.EMAIL_FROM, to: email, subject: '密码重置 - 宠物优品',
    html: `<h2>密码重置请求</h2><p>您请求重置密码，请点击以下链接：</p><a href="${resetUrl}">重置密码</a><p>此链接将在 1 小时后失效。</p><p>如果不是您本人操作，请忽略此邮件。</p>`,
  };
  await transporter.sendMail(mailOptions);
};

module.exports = { sendPasswordResetEmail };
```

- [ ] **Step 2: 创建 src/services/permission.service.js**

```javascript
const { Role, Permission } = require('../models');

const getPermissionsByRoles = async (roleNames) => {
  const roles = await Role.findAll({ where: { name: roleNames }, include: [{ model: Permission, through: { attributes: [] } }] });
  const permissions = new Set();
  for (const role of roles) for (const perm of role.Permissions) permissions.add(perm.name);
  return Array.from(permissions);
};

module.exports = { getPermissionsByRoles };
```

- [ ] **Step 3: 创建 src/services/auth.service.js**

```javascript
const crypto = require('crypto');
const { User, Role, UserRole, PasswordReset } = require('../models');
const { hashPassword, comparePassword } = require('../utils/bcrypt');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');
const { redisClient } = require('../config/redis');
const { sendPasswordResetEmail } = require('./email.service');

const register = async (email, password, nickname) => {
  const existingUser = await User.findOne({ where: { email } });
  if (existingUser) throw { code: 1001, message: '邮箱已存在' };
  const hashedPassword = await hashPassword(password);
  const user = await User.create({ email, password: hashedPassword, nickname });
  const userRole = await Role.findOne({ where: { name: 'user' } });
  await UserRole.create({ userId: user.id, roleId: userRole.id });
  const accessToken = generateAccessToken({ id: user.id });
  const refreshToken = generateRefreshToken({ id: user.id });
  await redisClient.setEx(`refresh:${user.id}`, 7 * 24 * 60 * 60, refreshToken);
  return { user: { id: user.id, email: user.email, nickname: user.nickname }, accessToken, refreshToken };
};

const login = async (email, password, ip) => {
  const user = await User.findOne({ where: { email }, include: [{ model: Role, through: { attributes: [] } }] });
  if (!user) throw { code: 1002, message: '用户不存在' };
  if (user.status !== 1) throw { code: 1004, message: '账号已禁用' };
  const isValid = await comparePassword(password, user.password);
  if (!isValid) throw { code: 1003, message: '密码错误' };
  await user.update({ lastLoginAt: new Date(), lastLoginIp: ip });
  const accessToken = generateAccessToken({ id: user.id });
  const refreshToken = generateRefreshToken({ id: user.id });
  await redisClient.setEx(`refresh:${user.id}`, 7 * 24 * 60 * 60, refreshToken);
  return { user: { id: user.id, email: user.email, nickname: user.nickname, avatar: user.avatar, roles: user.Roles?.map(r => r.name) || [] }, accessToken, refreshToken };
};

const logout = async (userId, token) => {
  await redisClient.del(`refresh:${userId}`);
  await redisClient.setEx(`blacklist:${token}`, 7200, '1');
};

const refreshToken = async (userId, oldRefreshToken) => {
  const storedToken = await redisClient.get(`refresh:${userId}`);
  if (storedToken !== oldRefreshToken) throw { code: 1005, message: 'Token 无效' };
  const newAccessToken = generateAccessToken({ id: userId });
  const newRefreshToken = generateRefreshToken({ id: userId });
  await redisClient.setEx(`refresh:${userId}`, 7 * 24 * 60 * 60, newRefreshToken);
  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

const forgotPassword = async (email) => {
  const user = await User.findOne({ where: { email } });
  const resetToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  if (user) {
    await PasswordReset.create({ userId: user.id, token: resetToken, expiresAt });
    await sendPasswordResetEmail(email, resetToken);
  }
  return { message: '如果邮箱存在，重置邮件已发送' };
};

const resetPassword = async (token, newPassword) => {
  const resetRecord = await PasswordReset.findOne({ where: { token, used: false } });
  if (!resetRecord || resetRecord.expiresAt < new Date()) throw { code: 1009, message: '重置链接无效或已过期' };
  const hashedPassword = await hashPassword(newPassword);
  await User.update({ password: hashedPassword }, { where: { id: resetRecord.userId } });
  await resetRecord.update({ used: true });
  await redisClient.del(`refresh:${resetRecord.userId}`);
  return { message: '密码重置成功' };
};

const getMe = async (userId) => {
  const user = await User.findByPk(userId, { attributes: { exclude: ['password'] }, include: [{ model: Role, through: { attributes: [] } }] });
  if (!user) throw { code: 1002, message: '用户不存在' };
  return { id: user.id, email: user.email, nickname: user.nickname, avatar: user.avatar, emailVerified: user.emailVerified, roles: user.Roles?.map(r => r.name) || [], lastLoginAt: user.lastLoginAt, createdAt: user.createdAt };
};

module.exports = { register, login, logout, refreshToken, forgotPassword, resetPassword, getMe };
```

- [ ] **Step 4: 创建 src/services/user.service.js**

```javascript
const { User, Address, Favorite, History } = require('../models');
const { comparePassword, hashPassword } = require('../utils/bcrypt');
const { redisClient } = require('../config/redis');

const updateProfile = async (userId, data) => {
  const user = await User.findByPk(userId);
  if (!user) throw { code: 1002, message: '用户不存在' };
  await user.update(data);
  return User.findByPk(userId, { attributes: { exclude: ['password'] } });
};

const updatePassword = async (userId, oldPassword, newPassword) => {
  const user = await User.findByPk(userId);
  const isValid = await comparePassword(oldPassword, user.password);
  if (!isValid) throw { code: 1003, message: '密码错误' };
  await user.update({ password: await hashPassword(newPassword) });
  await redisClient.del(`refresh:${userId}`);
  return { message: '密码修改成功' };
};

const getProfile = async (userId) => User.findByPk(userId, { attributes: { exclude: ['password'] } });

const deleteAccount = async (userId) => {
  await User.update({ status: 0 }, { where: { id: userId } });
  await redisClient.del(`refresh:${userId}`);
  return { message: '账号已注销' };
};

const getAddresses = async (userId) => Address.findAll({ where: { userId }, order: [['isDefault', 'DESC'], ['createdAt', 'DESC']] });

const createAddress = async (userId, data) => {
  const count = await Address.count({ where: { userId } });
  if (count >= 10) throw { code: 2002, message: '地址数量超限（最多10个）' };
  if (data.isDefault) await Address.update({ isDefault: false }, { where: { userId } });
  return Address.create({ userId, ...data });
};

const updateAddress = async (userId, addressId, data) => {
  const address = await Address.findOne({ where: { id: addressId, userId } });
  if (!address) throw { code: 2001, message: '地址不存在' };
  if (data.isDefault) await Address.update({ isDefault: false }, { where: { userId } });
  await address.update(data);
  return address;
};

const deleteAddress = async (userId, addressId) => {
  const address = await Address.findOne({ where: { id: addressId, userId } });
  if (!address) throw { code: 2001, message: '地址不存在' };
  await address.destroy();
  return { message: '地址已删除' };
};

const setDefaultAddress = async (userId, addressId) => {
  const address = await Address.findOne({ where: { id: addressId, userId } });
  if (!address) throw { code: 2001, message: '地址不存在' };
  await Address.update({ isDefault: false }, { where: { userId } });
  await address.update({ isDefault: true });
  return address;
};

const getFavorites = async (userId) => Favorite.findAll({ where: { userId }, order: [['createdAt', 'DESC']] });

const addFavorite = async (userId, productId) => {
  const [favorite, created] = await Favorite.findOrCreate({ where: { userId, productId } });
  return { favorite, isNew: created };
};

const removeFavorite = async (userId, productId) => {
  const deleted = await Favorite.destroy({ where: { userId, productId } });
  if (!deleted) throw { code: 2003, message: '收藏不存在' };
  return { message: '已取消收藏' };
};

const getHistory = async (userId) => History.findAll({ where: { userId }, order: [['viewedAt', 'DESC']], limit: 50 });

const addHistory = async (userId, productId) => {
  await History.destroy({ where: { userId, productId } });
  return History.create({ userId, productId });
};

const clearHistory = async (userId) => {
  await History.destroy({ where: { userId } });
  return { message: '浏览历史已清空' };
};

module.exports = { updateProfile, updatePassword, getProfile, deleteAccount, getAddresses, createAddress, updateAddress, deleteAddress, setDefaultAddress, getFavorites, addFavorite, removeFavorite, getHistory, addHistory, clearHistory };
```

- [ ] **Step 5: Commit**

```bash
git add src/services/
git commit -m "feat: 实现服务层"
```

---

### Task 7: 校验器与控制器

**Files:**
- Create: `src/validators/auth.validator.js`
- Create: `src/validators/user.validator.js`
- Create: `src/controllers/auth.controller.js`
- Create: `src/controllers/user.controller.js`
- Create: `src/controllers/admin.controller.js`

- [ ] **Step 1: 创建 src/validators/auth.validator.js**

```javascript
const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({ 'string.email': '邮箱格式不正确', 'any.required': '邮箱不能为空' }),
  password: Joi.string().min(6).max(32).required().messages({ 'string.min': '密码至少6位', 'string.max': '密码最多32位', 'any.required': '密码不能为空' }),
  nickname: Joi.string().min(2).max(50).required().messages({ 'string.min': '昵称至少2位', 'string.max': '昵称最多50位', 'any.required': '昵称不能为空' }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({ 'string.email': '邮箱格式不正确', 'any.required': '邮箱不能为空' }),
  password: Joi.string().required().messages({ 'any.required': '密码不能为空' }),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({ 'string.email': '邮箱格式不正确', 'any.required': '邮箱不能为空' }),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({ 'any.required': 'token 不能为空' }),
  password: Joi.string().min(6).max(32).required().messages({ 'string.min': '密码至少6位', 'string.max': '密码最多32位', 'any.required': '密码不能为空' }),
});

module.exports = { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema };
```

- [ ] **Step 2: 创建 src/validators/user.validator.js**

```javascript
const Joi = require('joi');

const updateProfileSchema = Joi.object({
  nickname: Joi.string().min(2).max(50).optional(),
  avatar: Joi.string().uri().optional(),
});

const updatePasswordSchema = Joi.object({
  oldPassword: Joi.string().required().messages({ 'any.required': '旧密码不能为空' }),
  newPassword: Joi.string().min(6).max(32).required().messages({ 'string.min': '新密码至少6位', 'any.required': '新密码不能为空' }),
});

const addressSchema = Joi.object({
  name: Joi.string().max(50).required(),
  phone: Joi.string().pattern(/^1[3-9]\d{9}$/).required().messages({ 'string.pattern.base': '手机号格式不正确' }),
  province: Joi.string().max(50).required(),
  city: Joi.string().max(50).required(),
  district: Joi.string().max(50).required(),
  address: Joi.string().max(255).required(),
  isDefault: Joi.boolean().optional(),
});

module.exports = { updateProfileSchema, updatePasswordSchema, addressSchema };
```

- [ ] **Step 3: 创建 src/controllers/auth.controller.js**

```javascript
const { success, error } = require('../utils/response');
const authService = require('../services/auth.service');

const register = async (req, res) => {
  try { const { email, password, nickname } = req.body; const result = await authService.register(email, password, nickname); return success(res, result, '注册成功', 201); }
  catch (err) { return error(res, err.code || 5001, err.message, err.code < 2000 ? 400 : 500); }
};

const login = async (req, res) => {
  try { const { email, password } = req.body; const ip = req.ip || req.connection.remoteAddress; const result = await authService.login(email, password, ip); return success(res, result); }
  catch (err) { return error(res, err.code || 5001, err.message, err.code < 2000 ? 400 : 500); }
};

const logout = async (req, res) => {
  try { const token = req.headers.authorization.split(' ')[1]; await authService.logout(req.user.id, token); return success(res, null, '登出成功'); }
  catch (err) { return error(res, 5001, err.message, 500); }
};

const refresh = async (req, res) => {
  try { const { refreshToken } = req.body; const result = await authService.refreshToken(req.user.id, refreshToken); return success(res, result); }
  catch (err) { return error(res, err.code || 5001, err.message, 401); }
};

const forgotPassword = async (req, res) => {
  try { const { email } = req.body; const result = await authService.forgotPassword(email); return success(res, result); }
  catch (err) { return error(res, err.code || 5001, err.message, 500); }
};

const resetPassword = async (req, res) => {
  try { const { token, password } = req.body; const result = await authService.resetPassword(token, password); return success(res, result); }
  catch (err) { return error(res, err.code || 5001, err.message, 400); }
};

const getMe = async (req, res) => {
  try { const result = await authService.getMe(req.user.id); return success(res, result); }
  catch (err) { return error(res, err.code || 5001, err.message, 500); }
};

module.exports = { register, login, logout, refresh, forgotPassword, resetPassword, getMe };
```

- [ ] **Step 4: 创建 src/controllers/user.controller.js**

```javascript
const { success, error } = require('../utils/response');
const userService = require('../services/user.service');

const getProfile = async (req, res) => { try { return success(res, await userService.getProfile(req.user.id)); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };
const updateProfile = async (req, res) => { try { return success(res, await userService.updateProfile(req.user.id, req.body)); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };
const updatePassword = async (req, res) => { try { const { oldPassword, newPassword } = req.body; return success(res, await userService.updatePassword(req.user.id, oldPassword, newPassword)); } catch (err) { return error(res, err.code || 5001, err.message, 400); } };
const deleteAccount = async (req, res) => { try { return success(res, await userService.deleteAccount(req.user.id)); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };
const getAddresses = async (req, res) => { try { return success(res, await userService.getAddresses(req.user.id)); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };
const createAddress = async (req, res) => { try { return success(res, await userService.createAddress(req.user.id, req.body), '地址创建成功', 201); } catch (err) { return error(res, err.code || 5001, err.message, 400); } };
const updateAddress = async (req, res) => { try { return success(res, await userService.updateAddress(req.user.id, req.params.id, req.body)); } catch (err) { return error(res, err.code || 5001, err.message, 404); } };
const deleteAddress = async (req, res) => { try { return success(res, await userService.deleteAddress(req.user.id, req.params.id)); } catch (err) { return error(res, err.code || 5001, err.message, 404); } };
const setDefaultAddress = async (req, res) => { try { return success(res, await userService.setDefaultAddress(req.user.id, req.params.id)); } catch (err) { return error(res, err.code || 5001, err.message, 404); } };
const getFavorites = async (req, res) => { try { return success(res, await userService.getFavorites(req.user.id)); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };
const addFavorite = async (req, res) => { try { const { productId } = req.body; const result = await userService.addFavorite(req.user.id, productId); return success(res, result, result.isNew ? '收藏成功' : '已收藏', 201); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };
const removeFavorite = async (req, res) => { try { return success(res, await userService.removeFavorite(req.user.id, req.params.productId)); } catch (err) { return error(res, err.code || 5001, err.message, 404); } };
const getHistory = async (req, res) => { try { return success(res, await userService.getHistory(req.user.id)); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };
const clearHistory = async (req, res) => { try { return success(res, await userService.clearHistory(req.user.id)); } catch (err) { return error(res, err.code || 5001, err.message, 500); } };

module.exports = { getProfile, updateProfile, updatePassword, deleteAccount, getAddresses, createAddress, updateAddress, deleteAddress, setDefaultAddress, getFavorites, addFavorite, removeFavorite, getHistory, clearHistory };
```

- [ ] **Step 5: 创建 src/controllers/admin.controller.js**

```javascript
const { success, error, paginated } = require('../utils/response');
const { User, Role, UserRole, Permission, RolePermission } = require('../models');

const getUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; const pageSize = parseInt(req.query.pageSize) || 20;
    const { count, rows } = await User.findAndCountAll({ attributes: { exclude: ['password'] }, include: [{ model: Role, through: { attributes: [] } }], limit: pageSize, offset: (page - 1) * pageSize, order: [['createdAt', 'DESC']] });
    return paginated(res, rows, { page, pageSize, total: count, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { return error(res, 5001, err.message, 500); }
};

const getUserDetail = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, { attributes: { exclude: ['password'] }, include: [{ model: Role, through: { attributes: [] } }] });
    if (!user) return error(res, 1002, '用户不存在', 404);
    return success(res, user);
  } catch (err) { return error(res, 5001, err.message, 500); }
};

const updateUserStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return error(res, 1002, '用户不存在', 404);
    await user.update({ status: req.body.status === 1 ? 1 : 0 });
    return success(res, { message: req.body.status === 1 ? '用户已启用' : '用户已禁用' });
  } catch (err) { return error(res, 5001, err.message, 500); }
};

const updateUserRole = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    const newRole = await Role.findOne({ where: { name: req.body.role } });
    if (!user || !newRole) return error(res, 1002, '用户或角色不存在', 404);
    await UserRole.destroy({ where: { userId: user.id } });
    await UserRole.create({ userId: user.id, roleId: newRole.id });
    return success(res, { message: '角色更新成功' });
  } catch (err) { return error(res, 5001, err.message, 500); }
};

const getRoles = async (req, res) => { try { return success(res, await Role.findAll()); } catch (err) { return error(res, 5001, err.message, 500); } };

const getRolePermissions = async (req, res) => {
  try {
    const role = await Role.findByPk(req.params.id, { include: [{ model: Permission, through: { attributes: [] } }] });
    if (!role) return error(res, 3002, '角色不存在', 404);
    return success(res, { role: role.name, permissions: role.Permissions });
  } catch (err) { return error(res, 5001, err.message, 500); }
};

const updateRolePermissions = async (req, res) => {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) return error(res, 3002, '角色不存在', 404);
    await RolePermission.destroy({ where: { roleId: role.id } });
    for (const permId of req.body.permissionIds) await RolePermission.create({ roleId: role.id, permissionId: permId });
    return success(res, { message: '权限更新成功' });
  } catch (err) { return error(res, 5001, err.message, 500); }
};

module.exports = { getUsers, getUserDetail, updateUserStatus, updateUserRole, getRoles, getRolePermissions, updateRolePermissions };
```

- [ ] **Step 6: Commit**

```bash
git add src/validators/ src/controllers/
git commit -m "feat: 实现校验器与控制器"
```

---

### Task 8: 路由与主应用入口

**Files:**
- Create: `src/routes/auth.routes.js`
- Create: `src/routes/user.routes.js`
- Create: `src/routes/admin.routes.js`
- Create: `src/routes/index.js`
- Create: `src/app.js`

- [ ] **Step 1: 创建 src/routes/auth.routes.js**

```javascript
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authValidator = require('../validators/auth.validator');
const { validate } = require('../middlewares/validator');
const authMiddleware = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimiter');

router.post('/register', validate(authValidator.registerSchema), authController.register);
router.post('/login', loginLimiter, validate(authValidator.loginSchema), authController.login);
router.post('/logout', authMiddleware, authController.logout);
router.post('/refresh-token', authMiddleware, authController.refresh);
router.post('/forgot-password', validate(authValidator.forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(authValidator.resetPasswordSchema), authController.resetPassword);
router.get('/me', authMiddleware, authController.getMe);

module.exports = router;
```

- [ ] **Step 2: 创建 src/routes/user.routes.js**

```javascript
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const userValidator = require('../validators/user.validator');
const { validate } = require('../middlewares/validator');
const authMiddleware = require('../middlewares/auth');

router.use(authMiddleware);
router.get('/profile', userController.getProfile);
router.put('/profile', validate(userValidator.updateProfileSchema), userController.updateProfile);
router.put('/password', validate(userValidator.updatePasswordSchema), userController.updatePassword);
router.delete('/account', userController.deleteAccount);
router.get('/addresses', userController.getAddresses);
router.post('/addresses', validate(userValidator.addressSchema), userController.createAddress);
router.put('/addresses/:id', validate(userValidator.addressSchema), userController.updateAddress);
router.delete('/addresses/:id', userController.deleteAddress);
router.put('/addresses/:id/default', userController.setDefaultAddress);
router.get('/favorites', userController.getFavorites);
router.post('/favorites', userController.addFavorite);
router.delete('/favorites/:productId', userController.removeFavorite);
router.get('/history', userController.getHistory);
router.delete('/history', userController.clearHistory);

module.exports = router;
```

- [ ] **Step 3: 创建 src/routes/admin.routes.js**

```javascript
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const authMiddleware = require('../middlewares/auth');
const { requireRole } = require('../middlewares/permission');

router.use(authMiddleware);
router.get('/users', requireRole('admin', 'operator'), adminController.getUsers);
router.get('/users/:id', requireRole('admin', 'operator'), adminController.getUserDetail);
router.put('/users/:id/status', requireRole('admin'), adminController.updateUserStatus);
router.put('/users/:id/role', requireRole('admin'), adminController.updateUserRole);
router.get('/roles', requireRole('admin'), adminController.getRoles);
router.get('/roles/:id/permissions', requireRole('admin'), adminController.getRolePermissions);
router.put('/roles/:id/permissions', requireRole('admin'), adminController.updateRolePermissions);

module.exports = router;
```

- [ ] **Step 4: 创建 src/routes/index.js**

```javascript
const express = require('express');
const router = express.Router();
const { apiLimiter } = require('../middlewares/rateLimiter');

router.use('/auth', require('./auth.routes'));
router.use('/user', require('./user.routes'));
router.use('/admin', require('./admin.routes'));
router.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

module.exports = router;
```

- [ ] **Step 5: 创建 src/app.js**

```javascript
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { logger } = require('./utils/logger');
const errorHandler = require('./middlewares/errorHandler');
const routes = require('./routes');
const { connectDB } = require('./config/database');
const { connectRedis } = require('./config/redis');
const { verifyConnection } = require('./config/email');
const config = require('./config');

const app = express();
app.use(helmet());
app.use(cors({ origin: config.frontendUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(logger);
app.use('/api', routes);
app.use(errorHandler);

const start = async () => {
  await connectDB();
  await connectRedis();
  await verifyConnection();
  app.listen(config.port, '0.0.0.0', () => { console.log(`🚀 Server running on http://0.0.0.0:${config.port}`); console.log(`📧 Environment: ${config.env}`); });
};

start();
module.exports = app;
```

- [ ] **Step 6: Commit**

```bash
git add src/routes/ src/app.js
git commit -m "feat: 实现路由与主应用入口"
```

---

### Task 9: 集成测试

**Files:**
- Create: `tests/integration/auth.test.js`
- Create: `tests/integration/user.test.js`
- Create: `jest.config.js`

- [ ] **Step 1: 创建 jest.config.js**

```javascript
module.exports = { testEnvironment: 'node', testTimeout: 30000, verbose: true, forceExit: true, detectOpenHandles: true };
```

- [ ] **Step 2: 创建 tests/integration/auth.test.js**

```javascript
const request = require('supertest');
const app = require('../../src/app');

describe('Auth API', () => {
  const testUser = { email: 'test@example.com', password: 'test123456', nickname: '测试用户' };
  let accessToken;

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app).post('/api/auth/register').send(testUser);
      expect(res.status).toBe(201); expect(res.body.code).toBe(0);
      expect(res.body.data.user.email).toBe(testUser.email);
      accessToken = res.body.data.accessToken;
    });
    it('should fail with duplicate email', async () => {
      const res = await request(app).post('/api/auth/register').send(testUser);
      expect(res.status).toBe(400); expect(res.body.code).toBe(1001);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with correct credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: testUser.email, password: testUser.password });
      expect(res.status).toBe(200); expect(res.body.code).toBe(0);
    });
    it('should fail with wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: testUser.email, password: 'wrongpassword' });
      expect(res.status).toBe(400); expect(res.body.code).toBe(1003);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should get current user info', async () => {
      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${accessToken}`);
      expect(res.status).toBe(200); expect(res.body.data.email).toBe(testUser.email);
    });
    it('should fail without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401); expect(res.body.code).toBe(1005);
    });
  });
});
```

- [ ] **Step 3: 创建 tests/integration/user.test.js**

```javascript
const request = require('supertest');
const app = require('../../src/app');

describe('User API', () => {
  let accessToken;

  beforeAll(async () => {
    await request(app).post('/api/auth/register').send({ email: 'useraddr@test.com', password: 'addr123456', nickname: '地址用户' });
    const res = await request(app).post('/api/auth/login').send({ email: 'useraddr@test.com', password: 'addr123456' });
    accessToken = res.body.data.accessToken;
  });

  describe('POST /api/user/addresses', () => {
    it('should create a new address', async () => {
      const res = await request(app).post('/api/user/addresses').set('Authorization', `Bearer ${accessToken}`)
        .send({ name: '张三', phone: '13800138000', province: '广东省', city: '深圳市', district: '南山区', address: '科技园路100号', isDefault: true });
      expect(res.status).toBe(201); expect(res.body.code).toBe(0); expect(res.body.data.name).toBe('张三');
    });
  });

  describe('PUT /api/user/password', () => {
    it('should update password', async () => {
      const res = await request(app).put('/api/user/password').set('Authorization', `Bearer ${accessToken}`)
        .send({ oldPassword: 'addr123456', newPassword: 'newaddr123' });
      expect(res.status).toBe(200); expect(res.body.code).toBe(0);
    });
  });
});
```

- [ ] **Step 4: 运行测试**

```bash
npm test
```

Expected: All tests pass

- [ ] **Step 5: Commit**

```bash
git add tests/ jest.config.js
git commit -m "test: 添加集成测试"
```

---

### Task 10: 文档与收尾

**Files:**
- Create: `README.md`

- [ ] **Step 1: 创建 README.md**

```markdown
# 宠物电商平台 - 用户认证系统

基于 Express.js + Sequelize + MySQL + Redis 构建的生产级用户认证与管理系统。

## 功能特性

- 用户注册/登录（邮箱 + 密码）
- JWT 双 Token 认证（Access + Refresh）
- 四角色 RBAC 权限体系（user/merchant/operator/admin）
- 个人中心（资料修改、密码修改、头像上传）
- 收货地址管理（增删改查、默认地址）
- 收藏夹与浏览历史
- 密码重置（邮件）
- 后台用户管理

## 技术栈

| 层面 | 技术 |
|------|------|
| 框架 | Express.js 4.x |
| ORM | Sequelize 6.x |
| 数据库 | MySQL 8.0 |
| 缓存 | Redis 7.x |
| 认证 | JWT |
| 加密 | bcrypt |
| 邮件 | Nodemailer |
| 校验 | Joi |
| 测试 | Jest + Supertest |

## 快速开始

### 环境要求

- Node.js >= 16
- MySQL 8.0
- Redis 7.x

### 安装

```bash
git clone https://github.com/skydream9527-ctrl/pet_web.git
cd pet_shop
npm install
cp .env.example .env
# 编辑 .env 填入数据库、Redis、邮件配置
```

### 数据库初始化

```bash
node src/scripts/seed.js
# 管理员账号: admin@petshop.com / admin123456
```

### 启动

```bash
npm run dev    # 开发模式
npm start      # 生产模式
```

### 运行测试

```bash
npm test
```

## API 文档

### 认证模块 `/api/auth`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /register | 注册 |
| POST | /login | 登录 |
| POST | /logout | 登出 |
| POST | /refresh-token | 刷新 Token |
| POST | /forgot-password | 忘记密码 |
| POST | /reset-password | 重置密码 |
| GET | /me | 获取当前用户 |

### 用户模块 `/api/user`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /profile | 获取资料 |
| PUT | /profile | 更新资料 |
| PUT | /password | 修改密码 |
| DELETE | /account | 注销账号 |
| GET | /addresses | 地址列表 |
| POST | /addresses | 新增地址 |
| PUT | /addresses/:id | 更新地址 |
| DELETE | /addresses/:id | 删除地址 |
| GET | /favorites | 收藏列表 |
| POST | /favorites | 添加收藏 |
| DELETE | /favorites/:productId | 取消收藏 |
| GET | /history | 浏览历史 |
| DELETE | /history | 清空历史 |

### 后台管理 `/api/admin`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /users | 用户列表 |
| GET | /users/:id | 用户详情 |
| PUT | /users/:id/status | 启用/禁用 |
| PUT | /users/:id/role | 修改角色 |
| GET | /roles | 角色列表 |
| GET | /roles/:id/permissions | 角色权限 |
| PUT | /roles/:id/permissions | 更新权限 |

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
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: 添加项目文档"
```

---

## 自审清单

### Spec 覆盖检查
- [x] 四角色 RBAC - Task 4 种子 + Task 5 权限中间件
- [x] 用户注册/登录 - Task 6 auth.service + Task 7 auth.controller
- [x] JWT 双 Token - Task 2 jwt.js + Task 6 auth.service
- [x] 密码加密 bcrypt - Task 2
- [x] 密码重置邮件 - Task 6 auth.service + email.service
- [x] 个人中心 - Task 6/7 user.service + user.controller
- [x] 地址管理 - Task 3/6/7 Address
- [x] 收藏与历史 - Task 3/6/7 Favorite/History
- [x] 后台管理 - Task 7 admin.controller
- [x] 统一响应格式 - Task 2 response.js
- [x] 错误码 - Task 7 控制器中实现
- [x] 安全措施 - Task 5 中间件
- [x] 日志 - Task 2 logger.js

### 占位符扫描：无 TBD/TODO
### 类型一致性：所有错误码、API 路径、模型字段与 spec 一致
