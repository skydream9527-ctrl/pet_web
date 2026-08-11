# ============ 后端服务 Dockerfile ============
# 基础镜像：Node.js 20 Alpine 轻量版
FROM node:20-alpine

# 设置工作目录
WORKDIR /app

# 先仅复制 package.json，利用 Docker 层缓存加速依赖安装
COPY package.json ./

# 安装依赖（保留 devDependencies 以便运行 sequelize-cli 迁移命令）
# 注意：项目无 package-lock.json，使用 npm install 而非 npm ci
RUN npm install --production=false

# 复制项目其余源代码
COPY . .

# 暴露后端服务端口（容器内部端口）
EXPOSE 3000

# 健康检查：每 30 秒探测 /api/health 端点
# start-period 设为 60s，覆盖 sleep + migrate + seed + 启动耗时
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/api/health || exit 1

# 启动命令（sh -c 串联）：
#   1) sleep 10 等待 MySQL/Redis 完全就绪
#   2) 执行数据库迁移
#   3) 执行种子数据
#   4) 启动 Node 应用
CMD ["sh", "-c", "sleep 10 && npx sequelize-cli db:migrate && npx sequelize-cli db:seed:all && node src/index.js"]
