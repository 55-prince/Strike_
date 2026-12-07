const { authenticateRequest } = require('../utils/authToken');

const adminMiddleware = async (req, res, next) => {
    try {
        const { user } = await authenticateRequest(req, { requireAdmin: true });
        req.result = user;
        next();
    } catch (err) {
        res.status(401).send('Error: ' + err.message);
    }
};

module.exports = adminMiddleware;
