# ============ 后端服务 Dockerfile ============
# 基础镜像：Node.js 20 Alpine 轻量版
FROM node:20-alpine

# 设置工作目录
WORKDIR /app

# 先复制依赖清单，利用 Docker 层缓存并保证可重复构建
COPY package.json package-lock.json ./

# 安装锁定版本（保留 devDependencies 以便运行 sequelize-cli 迁移命令）
RUN npm ci --include=dev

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
#   3) 执行项目内置的幂等种子数据脚本
#   4) 启动 Node 应用
CMD ["sh", "-c", "sleep 10 && npm run migrate && npm run seed && node src/index.js"]
