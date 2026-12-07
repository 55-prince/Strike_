const jwt = require('jsonwebtoken');
const User = require('../models/user');
const redisClient = require('../config/redis');

const TOKEN_EXPIRY = '7d';

const extractToken = (req) => {
    if (req?.cookies?.token) {
        return req.cookies.token;
    }

    const authHeader = req?.headers?.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }

    return null;
};

const signAuthToken = (user) => {
    return jwt.sign(
        { _id: user._id, emailId: user.emailId, role: user.role },
        process.env.JWT_KEY,
        { expiresIn: TOKEN_EXPIRY }
    );
};

const buildAuthUserReply = (user) => ({
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName || '',
    emailId: user.emailId,
    username: user.username || '',
    avatarUrl: user.avatarUrl || '',
    role: user.role
});

const authenticateRequest = async (req, { requireAdmin = false } = {}) => {
    const token = extractToken(req);
    if (!token) {
        throw new Error('Token is not present');
    }

    const payload = jwt.verify(token, process.env.JWT_KEY);
    if (!payload?._id) {
        throw new Error('Invalid token');
    }

    if (requireAdmin && payload.role !== 'admin') {
        throw new Error('Admin access required');
    }

    const user = await User.findById(payload._id);
    if (!user) {
        throw new Error("User doesn't exist");
    }

    if (requireAdmin && user.role !== 'admin') {
        throw new Error('Admin access required');
    }

    if (redisClient.isOpen) {
        try {
            const isBlocked = await redisClient.exists(`token:${token}`);
            if (isBlocked) {
                throw new Error('Invalid token');
            }
        } catch (redisErr) {
            // Re-throw explicit block errors; ignore transient Redis socket hiccups
            // so a temporary cache disconnect does not falsely log out valid sessions.
            if (redisErr.message === 'Invalid token') {
                throw redisErr;
            }
            console.warn('Redis blocklist check skipped:', redisErr.message);
        }
    }

    return { user, token };
};

module.exports = {
    TOKEN_EXPIRY,
    extractToken,
    signAuthToken,
    buildAuthUserReply,
    authenticateRequest
};
