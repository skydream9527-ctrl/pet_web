const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Pet Web API',
      version: '1.0.0',
      description: '电子宠物养成 + 电商融合 API 文档',
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: '开发服务器',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: '错误信息' },
            code: { type: 'integer', example: 400 },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            username: { type: 'string', example: 'petlover' },
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            coin: { type: 'integer', example: 1000 },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Pet: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: '小白' },
            speciesId: { type: 'integer', example: 1 },
            level: { type: 'integer', example: 5 },
            exp: { type: 'integer', example: 120 },
            satiety: { type: 'integer', example: 80 },
            mood: { type: 'integer', example: 60 },
            stamina: { type: 'integer', example: 90 },
            force: { type: 'integer', example: 15 },
            intelligence: { type: 'integer', example: 12 },
            charm: { type: 'integer', example: 10 },
            status: { type: 'string', example: 'idle' },
          },
        },
        Species: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: '狗' },
            emoji: { type: 'string', example: '🐶' },
            rarity: { type: 'string', example: 'common' },
            adoptCost: { type: 'integer', example: 0 },
            description: { type: 'string' },
          },
        },
        Battle: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            result: { type: 'string', example: 'win' },
            rewards: { type: 'object' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Course: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: '基础训练' },
            description: { type: 'string' },
            stage: { type: 'integer', example: 1 },
          },
        },
        Marriage: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            loveValue: { type: 'integer', example: 50 },
            status: { type: 'string', example: 'married' },
            marriedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    tags: [
      { name: 'Auth', description: '认证相关' },
      { name: 'User', description: '用户管理' },
      { name: 'Admin', description: '后台管理' },
      { name: 'Shop', description: '电商域' },
      { name: 'Pet', description: '宠物养成' },
      { name: 'Task', description: '任务系统' },
      { name: 'Course', description: '课程训练' },
      { name: 'Job', description: '职业打工' },
      { name: 'Cosmetic', description: '装扮系统' },
      { name: 'Game', description: '小游戏' },
      { name: 'Battle', description: '战斗竞技' },
      { name: 'Friend', description: '好友社交' },
      { name: 'Marriage', description: '婚姻系统' },
      { name: 'Pedigree', description: '族谱血统' },
    ],
  },
  apis: [
    './src/routes/*.js',
    './src/modules/*/routes/*.js',
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
