const express = require('express');

const problemRouter = express.Router();
const adminMiddleware = require('../middleware/adminMiddleware');
const {
    createProblem,
    updateProblem,
    deleteProblem,
    getProblemById,
    getProblemForAdmin,
    getAllProblem,
    solvedAllProblembyUser,
    submittedProblem,
    getAllTags
} = require('../controllers/userProblem');
const userMiddleware = require('../middleware/userMiddleware');

// Admin problem management
problemRouter.post('/create', adminMiddleware, createProblem);
problemRouter.put('/update/:id', adminMiddleware, updateProblem);
problemRouter.patch('/update/:id', adminMiddleware, updateProblem);
problemRouter.delete('/delete/:id', adminMiddleware, deleteProblem);
problemRouter.get('/admin/:id', adminMiddleware, getProblemForAdmin);

// Public / authenticated problem access
problemRouter.get('/tags', getAllTags);
problemRouter.get('/problemById/:id', userMiddleware, getProblemById);
problemRouter.get('/getAllProblem', userMiddleware, getAllProblem);
problemRouter.get('/problemSolvedByUser', userMiddleware, solvedAllProblembyUser);
problemRouter.get('/submittedProblem/:pid', userMiddleware, submittedProblem);

module.exports = problemRouter;
