const express = require('express');
const profileRouter = express.Router();
const userMiddleware = require('../middleware/userMiddleware');
const {
    getMyProfile,
    getProfileByIdentifier,
    updateMyProfile,
    toggleFollow
} = require('../controllers/userProfile');

profileRouter.get('/me', userMiddleware, getMyProfile);
profileRouter.put('/me', userMiddleware, updateMyProfile);
profileRouter.get('/:identifier', userMiddleware, getProfileByIdentifier);
profileRouter.post('/:identifier/follow', userMiddleware, toggleFollow);

module.exports = profileRouter;
