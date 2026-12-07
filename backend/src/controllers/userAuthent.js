const redisClient = require('../config/redis');
const User = require('../models/user');
const validate = require('../utils/validator');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const getCookieOptions = require('../utils/cookieOptions');
const { extractToken, signAuthToken, buildAuthUserReply } = require('../utils/authToken');

const register = async (req, res) => {
    try {
        validate(req.body);
        const { emailId, password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);
        const userPayload = {
            ...req.body,
            password: hashedPassword,
            role: 'user'
        };

        const user = await User.create(userPayload);
        const token = signAuthToken(user);
        const reply = buildAuthUserReply(user);

        res.cookie('token', token, getCookieOptions(req));
        res.status(201).json({
            user: reply,
            token,
            message: 'Logged in successfully'
        });
    } catch (err) {
        const message = err?.code === 11000
            ? 'An account with this email or username already exists'
            : (err?.message || String(err));
        res.status(400).send('Error: ' + message);
    }
};

const login = async (req, res) => {
    try {
        const { emailId, password } = req.body;

        if (!emailId || !password) {
            throw new Error('Invalid Credentials');
        }

        const user = await User.findOne({ emailId: emailId.trim().toLowerCase() });
        if (!user) {
            throw new Error('Invalid Credentials');
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            throw new Error('Invalid Credentials');
        }

        const reply = buildAuthUserReply(user);
        const token = signAuthToken(user);

        res.cookie('token', token, getCookieOptions(req));
        res.status(200).json({
            user: reply,
            token,
            message: 'Logged in successfully'
        });
    } catch (err) {
        res.status(401).send('Error: ' + (err?.message || String(err)));
    }
};

const logout = async (req, res) => {
    try {
        const token = extractToken(req);
        if (token) {
            const payload = jwt.decode(token);
            if (redisClient.isOpen && payload?.exp) {
                try {
                    await redisClient.set(`token:${token}`, 'Blocked');
                    await redisClient.expireAt(`token:${token}`, payload.exp);
                } catch (redisErr) {
                    console.warn('Failed to blocklist token on logout:', redisErr.message);
                }
            }
        }

        const { maxAge, ...clearOptions } = getCookieOptions(req);
        res.clearCookie('token', clearOptions);
        res.status(200).send('Logged Out Successfully');
    } catch (err) {
        res.status(503).send('Error: ' + (err?.message || String(err)));
    }
};

const adminRegister = async (req, res) => {
    try {
        validate(req.body);
        const { password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            ...req.body,
            password: hashedPassword
        });

        const token = signAuthToken(user);
        res.cookie('token', token, getCookieOptions(req));
        res.status(201).send('User Registered Successfully');
    } catch (err) {
        res.status(400).send('Error: ' + (err?.message || String(err)));
    }
};

const deleteProfile = async (req, res) => {
    try {
        const userId = req.result._id;
        await User.findByIdAndDelete(userId);
        res.status(200).send('Deleted Successfully');
    } catch (err) {
        res.status(500).send('Internal Server Error');
    }
};

module.exports = { register, login, logout, adminRegister, deleteProfile };
