# 🐾 Pet Web — 电子宠物养成 + 电商平台

> 一个集「电子宠物养成 + 电商购物」于一体的全栈 Web 应用：领养专属宠物、课程学习成长、装扮商城搭配、竞技场 PVE 对战、好友婚姻社交，并通过 pet-shop 门户购买实体商品。

![JavaScript](https://img.shields.io/badge/JavaScript-ES2020+-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?logo=mysql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-4.x+-DC382D?logo=redis&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-29.x-C21325?logo=jest&logoColor=white)
![Tests](https://img.shields.io/badge/tests-42%20suites%20%2F%20476%20passed-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## ✨ 核心特性

### 🐶 养成门户（adoption-portal）
- **宠物领养**：多种物种可选，属性衰减 + 成长升级机制
- **课程学习**：6 阶段课程体系，毕业加成战力
- **打工赚钱**：消耗体力赚取金币，丰富经济循环
- **装扮系统**：9 部位自由搭配 + CosmeticSet 套装触发（2/4/6/9 件 tier 加成）
- **任务大厅**：日常任务领取、完成、领奖闭环
- **竞技场 PVE**：三战力（force / intelligence / charm）对战，单属性上限 = 10 + level × 5，15 个虚拟 NPC 对手
- **小游戏中心**：猜拳、骰子比大小，休闲赚金币
- **社交玩法**：好友串门、婚姻殿堂（求婚 → 互动 → 培育蛋 → 孵化）、族谱追溯（递归 3 代，近亲校验 depthA + depthB ≤ 3）

### 🛒 电商门户（pet-shop）
- 商品浏览 / 分类筛选 / 库存查询
- 购物车 + 订单下单 + 历史订单
- 金币经济体系与养成门户互通

### 🛠️ 工程化
- **sequelize-cli migration** 全量数据库版本管理（10 份迁移）
- **Swagger / OpenAPI** 自动生成接口文档（非生产环境暴露）
- **GitHub Actions CI** 持续集成（`.github/workflows/ci.yml`）
- **Jest + Supertest** 单元 + 集成测试，42 套件 / 476 用例全绿
- **JWT + RBAC + Refresh Token** 完整鉴权体系
- **Docker + docker-compose** 一键容器化部署

---

## 🏗️ 系统架构

### 5 层业务架构

| 层级 | 模块 | 核心能力 |
|------|------|----------|
| 1️⃣ 基础层 | 物种 / 宠物 / 用户 | 领养、属性衰减、成长升级 |
| 2️⃣ 成长层 | 课程 / 打工 | 6 阶段课程（毕业加成战力）+ 体力换金币 |
| 3️⃣ 装扮层 | 装扮商城 / CosmeticSet | 9 部位装扮 + 4 档套装 tier（2/4/6/9 件触发） |
| 4️⃣ 玩法层 | 任务 / 竞技场 / 小游戏 | PVE 对战（三战力 / 15 NPC）+ 猜拳 / 骰子 |
| 5️⃣ 社交层 | 好友 / 婚姻 / 族谱 | 串门、求婚培育蛋、3 代族谱近亲校验 |

### 技术栈

| 维度 | 技术选型 |
|------|----------|
| 后端框架 | Node.js + Express 4.x |
| ORM | Sequelize 6.x + sequelize-cli |
| 数据库 | MySQL 8.x |
| 缓存 | Redis 4.x+ |
| 认证 | JWT + RBAC + Refresh Token |
| 校验 | Joi |
| 文档 | swagger-jsdoc + swagger-ui-express |
| 安全 | helmet + cors + express-rate-limit + bcrypt |
| 邮件 | nodemailer |
| 前端 | Vanilla JS（adoption-portal + pet-shop） |
| 测试 | Jest 29 + Supertest |
| CI/CD | GitHub Actions |
| 容器 | Docker + docker-compose |

---

## 📂 项目结构

```
pet_web/
├── src/                          # 后端主源码
│   ├── config/                   # 数据库 / Redis / 邮件 / 全局配置
│   ├── constants/                # 错误码等常量定义
│   ├── controllers/              # 通用控制器（auth/user/admin）
│   ├── middlewares/              # auth / permission / rateLimiter / validator / errorHandler
│   ├── migrations/               # sequelize-cli 迁移（10 份）
│   ├── models/                   # 基础模型（User/Role/Permission...）
│   ├── modules/                  # 业务模块（按域划分）
│   │   ├── pet-game/             # 宠物养成域（pet/course/job/cosmetic/task/game/battle）
│   │   ├── shop/                 # 电商域（product/cart/order/inventory）
│   │   └── social/               # 社交域（friend/marriage/pedigree）
│   ├── routes/                   # 顶层路由聚合
│   ├── seeders/                  # 角色权限初始种子
│   ├── services/                 # 通用服务（auth/user/email/permission）
│   ├── utils/                    # bcrypt / jwt / logger / response
│   ├── validators/               # Joi 校验器
│   ├── docs/                     # Swagger 配置
│   ├── app.js                    # Express 应用入口
│   └── index.js                  # 服务启动入口
├── adoption-portal/              # 养成门户前端（vanilla JS）
│   ├── public/                   # HTML / CSS / JS（adopt/battle/cosmetics/...）
│   └── server.js                 # 静态服务 + /api 代理
├── pet-shop/                     # 电商门户前端
│   ├── public/                   # HTML / CSS / JS
│   └── data/                     # 商品初始数据
├── __tests__/                    # Jest 测试套件（42 套件 / 476 用例）
├── scripts/                      # e2e 验证脚本
├── .github/workflows/ci.yml      # GitHub Actions CI
├── Dockerfile                    # 容器镜像
├── docker-compose.yml            # 容器编排
├── .sequelizerc                  # sequelize-cli 配置
├── .env.example                  # 环境变量样例
├── jest.config.js                # Jest 配置
└── package.json
```

---

## 🚀 快速开始

### 环境要求

| 依赖 | 版本 |
|------|------|
| Node.js | ≥ 18 |
| MySQL | 8.x |
| Redis | 4.x+ |
| Python 3 | 仅 pet-shop 前端静态服务用 |

### 1. 安装依赖

```bash
cd /Users/mi/Desktop/gemini/pet_web
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 填入 DB / Redis / JWT / Email 等真实配置
```

关键字段（参考 `.env.example`）：

| 变量 | 说明 | 默认 |
|------|------|------|
| `NODE_ENV` | 运行环境 | development |
| `PORT` | 后端端口 | 3000 |
| `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` | MySQL 连接 | localhost / 3306 / petshop / root / — |
| `REDIS_URL` | Redis 连接 | redis://localhost:6379 |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | JWT 密钥与过期 | — / 7d |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASS` | SMTP 配置 | smtp.gmail.com / 587 / — / — |
| `FRONTEND_URL` | 前端地址 | http://localhost:5173 |
| `CORS_ORIGINS` | CORS 白名单（逗号分隔） | — |
| `ADMIN_INIT_PASSWORD` | 初始管理员密码 | — |

### 3. 数据库初始化

```bash
# 执行所有迁移
npm run migrate

# 灌入全部种子数据（角色 / 权限 / 管理员 / 装扮 / 课程 / 对手 ...）
npm run seed:all

# 一键重置（撤销 + 迁移 + 种子）
npm run db:reset
```

### 4. 启动后端

```bash
npm start          # 生产模式
# 或
npm run dev        # 开发模式（nodemon 热重载）
# 监听 http://localhost:3000
```

### 5. 启动前端

```bash
# 养成门户（监听 3002，代理 /api → 3000）
cd adoption-portal
node server.js

# 电商门户（监听 8000）
cd ../pet-shop
python3 -m http.server 8000
```

---

## 📡 API 文档

所有接口统一前缀 `/api`，响应体采用 `{ code, message, data }` 结构。

### 路由清单

| 路由 | 模块 | 说明 |
|------|------|------|
| `/api/auth` | 认证 | 注册 / 登录 / 刷新 Token / 登出 |
| `/api/user` | 用户管理 | 用户信息、资料维护 |
| `/api/admin` | 后台管理 | 用户/权限/资源管理 |
| `/api/shop` | 电商 | 商品 / 分类 / 库存 |
| `/api/shop/orders` | 订单 | 下单、订单查询 |
| `/api/pets` | 宠物 | 物种 / 领养 / 详情 / 外观 / 删除 |
| `/api/pets`（互动） | 宠物 | 喂食 / 玩耍 |
| `/api/tasks` | 任务 | 任务领取、完成、领奖 |
| `/api/courses` | 课程 | 6 阶段课程学习 |
| `/api/jobs` | 打工 | 体力换金币 |
| `/api/cosmetics` | 装扮 | 9 部位装扮 + 套装 |
| `/api/games` | 小游戏 | 猜拳 / 骰子比大小 |
| `/api/pet/battles` | 战斗 | 竞技场 PVE 对战 |
| `/api/friends` | 好友 | 添加 / 串门 |
| `/api/marriage` | 婚姻 | 求婚 / 互动 / 培育蛋 / 孵化 |
| `/api/social/pedigree` | 族谱 | 3 代递归族谱 |
| `/api/health` | 健康检查 | 服务存活探测 |
| `/api/api-docs` | Swagger | 接口文档（非生产环境） |

### Swagger 访问

启动后端后，在**非生产环境**下访问：

```
http://localhost:3000/api/api-docs
```

---

## 🧪 测试

### 运行测试

```bash
npm test                  # 运行全部测试
npm run test:coverage     # 生成覆盖率报告
```

### 覆盖说明

- 测试框架：**Jest 29 + Supertest**
- 测试规模：**42 个测试套件 / 476 个用例全部通过**
- 覆盖范围：controllers / services / middlewares / routes / models / modules（pet-game / shop / social）/ utils / config
- 覆盖率报告：执行 `npm run test:coverage` 后于 `coverage/` 目录查看 HTML 报告

---

## 🐳 Docker 部署

项目已提供 `Dockerfile` 与 `docker-compose.yml`，支持一键容器化启动。

```bash
# 构建并启动全部服务（后端 + MySQL + Redis + 双前端）
docker-compose up -d --build

# 查看运行状态
docker-compose ps

# 执行迁移与种子（容器内）
docker-compose exec backend npm run migrate
docker-compose exec backend npm run seed:all

# 查看日志
docker-compose logs -f backend

# 停止并清理
docker-compose down
```

CI 流水线配置见 `.github/workflows/ci.yml`，会在 push / PR 时自动执行安装、迁移、测试流程。

---

## 🔐 错误码体系

统一错误码定义于 `src/constants/errorCodes.js`，命名规则 `{DOMAIN}_{ACTION}_{RESULT}`，响应体 `code` 字段返回。

| 域 | 错误码区间 | 代表性错误码 | 含义 |
|----|------------|-------------|------|
| 通用 | 1xxx | `1001` / `1003` / `1004` / `1005` / `1006` / `5001` | 参数校验失败 / 无权访问 / 资源不存在 / 未提供令牌 / 令牌过期 / 服务器内部错误 |
| 用户 | 2xxx | `2001`–`2005` | 用户不存在 / 已存在 / 密码错误 / 已禁用 / 邮箱未验证 |
| 电商 | 7xxx | `7001`–`7005` | 金币不足 / 库存不足 / 商品下架 / 订单不存在 / 无权操作订单 |
| 宠物 | 71xx | `7101`–`7111` | 物种不存在 / 领养上限 / 饱食度过低 / 体力不足 / 等级不足 / 宠物忙碌 / 未拥有 / 任务不存在 / 未完成 / 奖励已领 / 需指定主宠物 |
| 任务 | 72xx | `7201` | 任务指派不存在 |
| 装扮 | 73xx | `7304` / `7305` | 试穿超 9 件 / 套装不存在 |
| 社交 | 74xx | — | 好友/串门相关错误 |
| 婚姻 | 75xx | — | 求婚/培育蛋相关错误 |
| 游戏 | 76xx | — | 小游戏相关错误 |
| 战斗 | 77xx | `7701`–`7704` | 对手不存在 / 难度不匹配 / 每日次数用完 / 冷却中 |

> 调用方可通过 `errorCodes.getMessage(code)` 获取错误消息文案。

---

## 📜 脚本命令速查表

| 命令 | 作用 |
|------|------|
| `npm start` | 启动生产服务（`node src/index.js`） |
| `npm run dev` | 启动开发服务（nodemon 热重载） |
| `npm test` | 运行 Jest 测试套件 |
| `npm run test:coverage` | 运行测试并生成覆盖率报告 |
| `npm run migrate` | 执行全部未运行的迁移 |
| `npm run migrate:undo` | 回滚最近一次迁移 |
| `npm run migrate:undo:all` | 回滚所有迁移 |
| `npm run seed:all` | 执行全部种子数据 |
| `npm run db:reset` | 重置数据库（回滚 + 迁移 + 种子） |
| `npm run audit` | 安全审计（`--audit-level=high`） |
| `npm run audit:fix` | 自动修复安全漏洞 |
| `npm run lint:security` | ESLint 安全扫描 `src/` |

---

## 🤝 贡献指南

1. Fork 本仓库并创建特性分支：`git checkout -b feature/your-feature`
2. 遵循既有代码风格与目录约定（模块化按域划分：`pet-game` / `shop` / `social`）
3. 新增功能请同步补齐 Jest 测试，确保 `npm test` 全绿
4. 数据库变更须通过 `sequelize-cli` 迁移文件，禁止手改表结构
5. 提交前执行 `npm run lint:security` 与 `npm test`
6. 提交 Pull Request，描述清楚变更内容与关联 issue

---

## 📄 License

本项目基于 [MIT License](LICENSE) 开源。
