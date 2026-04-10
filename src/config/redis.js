const redis = require('redis');

let client;

const connectRedis = async () => {
  try {
    client = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

    client.on('error', (err) => console.error('Redis error:', err));
    client.on('connect', () => console.log('Redis connected successfully'));

    await client.connect();
    return client;
  } catch (error) {
    console.error('Redis connection failed:', error.message);
    throw error;
  }
};

module.exports = { connectRedis, getClient: () => client };