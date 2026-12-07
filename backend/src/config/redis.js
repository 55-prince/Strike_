const { createClient } = require('redis');

const redisClient = createClient({
    username: 'default',
    password: process.env.REDIS_PASS,
    socket: {
        host: 'redis-18543.crce179.ap-south-1-1.ec2.cloud.redislabs.com',
        port: 18543,
        reconnectStrategy: (retries) => Math.min(retries * 200, 5000)
    }
});

redisClient.on('error', (err) => {
    console.error('Redis client error:', err.message);
});

module.exports = redisClient;
