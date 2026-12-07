const mongoose = require('mongoose');
const { getLanguageById, submitBatch, submitToken } = require('../utils/problemUtility');
const Problem = require('../models/problem');
const User = require('../models/user');
const Submission = require('../models/submission');
const SolutionVideo = require('../models/solutionVideo');

const normalizeTestCases = (cases = []) =>
  cases.map((tc) => ({
    input: String(tc?.input ?? ''),
    output: String(tc?.output ?? '')
  }));

const normalizeSolutions = (solutions = []) =>
  solutions.map((sol) => ({
    language: String(sol?.language ?? ''),
    completeCode: String(sol?.completeCode ?? '')
  }));

const arraysEqualJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const validateReferenceSolutions = async (referenceSolution, visibleTestCases) => {
  if (!Array.isArray(referenceSolution) || referenceSolution.length === 0) {
    return 'Reference solution is required for all languages.';
  }
  if (!Array.isArray(visibleTestCases) || visibleTestCases.length === 0) {
    return 'At least one visible test case is required.';
  }

  for (const { language, completeCode } of referenceSolution) {
    const languageId = getLanguageById(language);
    if (!languageId) {
      return `Unsupported language: ${language}`;
    }

    const submissions = visibleTestCases.map((testcase) => ({
      source_code: Buffer.from(completeCode || '').toString('base64'),
      language_id: languageId,
      stdin: Buffer.from(testcase.input || '').toString('base64'),
      expected_output: Buffer.from(testcase.output || '').toString('base64')
    }));

    const submitResult = await submitBatch(submissions);
    const resultToken = submitResult.map((value) => value.token);
    const testResult = await submitToken(resultToken);

    for (const test of testResult) {
      if (test.status_id != 3) {
        return `Reference solution failed visible test cases for ${language} (${test.status?.description || 'Wrong Answer / Error'}).`;
      }
    }
  }

  return null;
};



const createProblem = async (req, res) => {
  // API request to authenticate user:
  const {
    title, description, difficulty, tags,
    visibleTestCases, hiddenTestCases, startCode,
    referenceSolution, problemCreator
  } = req.body;

  try {
    for (const { language, completeCode } of referenceSolution) {
      const languageId = getLanguageById(language);

      // --- APPLY BASE64 ENCODING HERE ---
      const submissions = visibleTestCases.map((testcase) => ({
        source_code: Buffer.from(completeCode || "").toString("base64"),
        language_id: languageId,
        stdin: Buffer.from(testcase.input || "").toString("base64"),
        expected_output: Buffer.from(testcase.output || "").toString("base64")
      }));

      const submitResult = await submitBatch(submissions);
      // console.log(submitResult);

      const resultToken = submitResult.map((value) => value.token);

      // ["db54881d-bcf5-4c7b-a2e3-d33fe7e25de7", ...]
      const testResult = await submitToken(resultToken);

      console.log(testResult);

      for (const test of testResult) {
        if (test.status_id != 3) {
          return res.status(400).send("Error Occurred: Test case failed or compilation error");
        }
      }
    }

    // We can store it in our DB
    const userProblem = await Problem.create({
      ...req.body,
      problemCreator: req.result._id
    });

    return res.status(201).send("Problem Saved Successfully");
  } catch (err) {
    return res.status(400).send("Error: " + err);
  }
};

const updateProblem = async (req, res) => {
  const { id } = req.params;
  const {
    title,
    description,
    difficulty,
    tags,
    visibleTestCases,
    hiddenTestCases,
    startCode,
    referenceSolution
  } = req.body || {};

  try {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Valid problem ID is required.' });
    }

    const existingProblem = await Problem.findById(id);
    if (!existingProblem) {
      return res.status(404).json({ message: 'Problem not found.' });
    }

    const nextVisibleCases = visibleTestCases ?? existingProblem.visibleTestCases;
    const nextReferenceSolutions = referenceSolution ?? existingProblem.referenceSolution;

    const visibleChanged = !arraysEqualJson(
      normalizeTestCases(existingProblem.visibleTestCases),
      normalizeTestCases(nextVisibleCases)
    );
    const solutionsChanged = !arraysEqualJson(
      normalizeSolutions(existingProblem.referenceSolution),
      normalizeSolutions(nextReferenceSolutions)
    );

    if (visibleChanged || solutionsChanged || req.body?.verifySolution === true) {
      const validationError = await validateReferenceSolutions(
        nextReferenceSolutions,
        nextVisibleCases
      );
      if (validationError) {
        return res.status(400).json({ message: validationError });
      }
    }

    const updateFields = {};
    if (title !== undefined) updateFields.title = title;
    if (description !== undefined) updateFields.description = description;
    if (difficulty !== undefined) updateFields.difficulty = difficulty;
    if (tags !== undefined) updateFields.tags = tags;
    if (visibleTestCases !== undefined) updateFields.visibleTestCases = visibleTestCases;
    if (hiddenTestCases !== undefined) updateFields.hiddenTestCases = hiddenTestCases;
    if (startCode !== undefined) updateFields.startCode = startCode;
    if (referenceSolution !== undefined) updateFields.referenceSolution = referenceSolution;

    const updatedProblem = await Problem.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { runValidators: true, new: true }
    );

    return res.status(200).json({
      message: 'Problem updated successfully',
      problem: updatedProblem
    });
  } catch (err) {
    console.error('Failed to update problem:', err);
    return res.status(500).json({ message: err?.message || 'Unable to update problem.' });
  }
};

const getProblemForAdmin = async (req, res) => {
  const { id } = req.params;
  try {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Valid problem ID is required.' });
    }

    const problem = await Problem.findById(id);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found.' });
    }

    return res.status(200).json(problem);
  } catch (err) {
    console.error('Failed to load problem for admin:', err);
    return res.status(500).json({ message: err?.message || 'Unable to load problem.' });
  }
};

const deleteProblem = async(req,res)=>{

  const {id} = req.params;
  try{
     
    if(!id)
      return res.status(400).send("ID is Missing");

   const deletedProblem = await Problem.findByIdAndDelete(id);

   if(!deletedProblem)
    return res.status(404).send("Problem is Missing");


   return res.status(200).send("Successfully Deleted");
  }
  catch(err){
     
    return res.status(500).send("Error: "+err);
  }
}


const getProblemById = async(req,res)=>{

  const {id} = req.params;
  try{
     
    if(!id)
      return res.status(400).send("ID is Missing");

    const getProblem = await Problem.findById(id).select('_id title description difficulty tags visibleTestCases startCode referenceSolution ');
   
    // video ka jo bhi url wagera le aao

   if(!getProblem)
    return res.status(404).send("Problem is Missing");

   const videos = await SolutionVideo.findOne({problemId:id});

   if(videos){   
    
   const responseData = {
    ...getProblem.toObject(),
    secureUrl:videos.secureUrl,
    thumbnailUrl : videos.thumbnailUrl,
    duration : videos.duration,
   } 
  
   return res.status(200).send(responseData);
   }
    
   return res.status(200).send(getProblem);

  }
  catch(err){
    return res.status(500).send("Error: "+err);
  }
}

const getAllProblem = async (req, res) => {
  try {
    const getProblem = await Problem.find({}).select('_id title difficulty tags');
    return res.status(200).json(getProblem);
  } catch (err) {
    return res.status(500).send('Error: ' + err);
  }
};


const solvedAllProblembyUser = async (req, res) => {
  try {
    const userId = req.result._id;

    const user = await User.findById(userId).populate({
      path: 'problemSolved',
      select: '_id title difficulty tags'
    });

    // Filter out null references for problems that were later deleted
    const solved = Array.isArray(user?.problemSolved)
      ? user.problemSolved.filter(Boolean)
      : [];

    return res.status(200).json(solved);
  } catch (err) {
    return res.status(500).send('Server Error');
  }
};

const submittedProblem = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.pid;

    // Always return an array. The frontend renders the result with .map(),
    // so a text message for an empty result would crash SubmissionHistory.
    const submissions = await Submission.find({ userId, problemId })
      .sort({ createdAt: -1 });

    return res.status(200).json(submissions);
  } catch (err) {
    console.error('Failed to fetch submission history:', err);
    return res.status(500).json({
      message: 'Unable to fetch submission history.'
    });
  }
};


const getAllTags = async (req, res) => {
    try {
        const tagEnum = Problem.schema.path('tags').caster.enumValues;
        return res.status(200).send(tagEnum); // ['Array', 'LinkedList', 'Graph', 'Dp', 'Tree', 'Binary Search']
    } catch (err) {
        return res.status(500).send('Error: ' + err.message);
    }
};





module.exports = {
  createProblem,
  updateProblem,
  deleteProblem,
  getProblemById,
  getProblemForAdmin,
  getAllProblem,
  solvedAllProblembyUser,
  submittedProblem,
  getAllTags
};


