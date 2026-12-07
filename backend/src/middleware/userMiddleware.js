const { authenticateRequest } = require('../utils/authToken');

const userMiddleware = async (req, res, next) => {
    try {
        const { user } = await authenticateRequest(req, { requireAdmin: false });
        req.result = user;
        next();
    } catch (err) {
        res.status(401).send('Error: ' + err.message);
    }
};

module.exports = userMiddleware;
