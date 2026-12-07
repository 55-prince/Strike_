const express = require('express');
const authRouter = express.Router();
const { register, login, logout, adminRegister, deleteProfile } = require('../controllers/userAuthent');
const userMiddleware = require('../middleware/userMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const { buildAuthUserReply } = require('../utils/authToken');

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/logout', userMiddleware, logout);
authRouter.post('/admin/register', adminMiddleware, adminRegister);
authRouter.delete('/deleteProfile', userMiddleware, deleteProfile);
authRouter.get('/check', userMiddleware, (req, res) => {
    res.status(200).json({
        user: buildAuthUserReply(req.result),
        message: 'Valid User'
    });
});

module.exports = authRouter;
