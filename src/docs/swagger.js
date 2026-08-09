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
    ],
  },
  apis: [
    './src/routes/*.js',
    './src/modules/*/routes/*.js',
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
