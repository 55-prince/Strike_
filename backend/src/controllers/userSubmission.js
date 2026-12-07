const Problem = require("../models/problem");
const Submission = require("../models/submission");
const User = require("../models/user");
const { getLanguageById, submitBatch, submitToken } = require("../utils/problemUtility");

// Judge0 returns text fields as Base64 when base64_encoded=true.
// Decode those response fields before sending them to the React client.
const decodeJudge0Text = (value) => {
  if (typeof value !== "string" || value.length === 0) return value;

  const normalized = value.trim();
  const isBase64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(normalized);
  if (!isBase64 || normalized.length === 0) return value;

  try {
    const decoded = Buffer.from(normalized, "base64").toString("utf8");
    const roundTrip = Buffer.from(decoded, "utf8").toString("base64");
    return roundTrip.replace(/=+$/, "") === normalized.replace(/=+$/, "")
      ? decoded
      : value;
  } catch {
    return value;
  }
};

const decodeJudge0Submission = (submission) => {
  const textFields = [
    "source_code",
    "stdin",
    "expected_output",
    "stdout",
    "stderr",
    "compile_output",
    "message",
  ];

  const decoded = { ...submission };
  for (const field of textFields) {
    if (typeof decoded[field] === "string") {
      decoded[field] = decodeJudge0Text(decoded[field]);
    }
  }
  return decoded;
};

const submitCode = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.id;

    let { code, language } = req.body;

    if (!userId || !code || !problemId || !language)
      return res.status(400).send("Some field missing");

    if (language === 'cpp')
      language = 'c++';

    console.log(language);

    // Fetch the problem from database
    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }

    // Store submission first as pending
    const submittedResult = await Submission.create({
      userId,
      problemId,
      code,
      language,
      status: 'pending',
      testCasesTotal: problem.hiddenTestCases.length
    });

    const languageId = getLanguageById(language);

    // --- BASE64 ENCODING APPLIED HERE ---
    const submissions = problem.hiddenTestCases.map((testcase) => ({
      source_code: Buffer.from(code || "").toString("base64"),
      language_id: languageId,
      stdin: Buffer.from(testcase.input || "").toString("base64"),
      expected_output: Buffer.from(testcase.output || "").toString("base64")
    }));

    const submitResult = await submitBatch(submissions);

    const resultToken = submitResult.map((value) => value.token);

    const testResult = await submitToken(resultToken);

    // Update submittedResult
    let testCasesPassed = 0;
    let runtime = 0;
    let memory = 0;
    let status = 'accepted';
    let errorMessage = null;

    for (const test of testResult) {
      if (test.status_id == 3) {
        testCasesPassed++;
        runtime = runtime + (parseFloat(test.time) || 0);
        memory = Math.max(memory, Number(test.memory) || 0);
      } else {
        if (test.status_id == 4) {
          status = 'error';
          errorMessage = decodeJudge0Text(test.stderr || test.compile_output || test.message || "");
        } else {
          status = 'wrong';
          errorMessage = decodeJudge0Text(test.stderr || test.compile_output || test.message || "");
        }
      }
    }

    // Store the result in Database in Submission
    submittedResult.status = status;
    submittedResult.testCasesPassed = testCasesPassed;
    submittedResult.errorMessage = errorMessage;
    submittedResult.runtime = runtime;
    submittedResult.memory = memory;

    await submittedResult.save();

    // Insert problemId into userSchema's problemSolved if not present
    // if (!req.result.problemSolved.includes(problemId)) {
    //   req.result.problemSolved.push(problemId);
    //   await req.result.save();
    // }

    if (status === 'accepted') {
      await User.updateOne(
          { _id: userId },
          {
              $addToSet: {
                  problemSolved: problemId
              }
          }
      );
  }

    const accepted = (status == 'accepted');
    res.status(201).json({
      accepted,
      status,
      error: accepted ? null : (errorMessage || (status === 'error' ? 'Runtime / Compile Error' : 'Wrong Answer')),
      totalTestCases: submittedResult.testCasesTotal,
      passedTestCases: testCasesPassed,
      runtime,
      memory
    });

  } catch (err) {
    res.status(500).send("Internal Server Error " + err);
  }
};


const runCode = async (req, res) => {
  try {
    const userId = req.result._id;
    const problemId = req.params.id;

    let { code, language } = req.body;

    if (!userId || !code || !problemId || !language)
      return res.status(400).send("Some field missing");

    // Fetch the problem from database
    const problem = await Problem.findById(problemId);
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }

    if (language === 'cpp')
      language = 'c++';

    const languageId = getLanguageById(language);

    // --- BASE64 ENCODING APPLIED HERE ---
    const submissions = problem.visibleTestCases.map((testcase) => ({
      source_code: Buffer.from(code || "").toString("base64"),
      language_id: languageId,
      stdin: Buffer.from(testcase.input || "").toString("base64"),
      expected_output: Buffer.from(testcase.output || "").toString("base64")
    }));

    const submitResult = await submitBatch(submissions);

    const resultToken = submitResult.map((value) => value.token);

    const testResult = await submitToken(resultToken);

    let testCasesPassed = 0;
    let runtime = 0;
    let memory = 0;
    let status = true;
    let errorMessage = null;

    for (const test of testResult) {
      if (test.status_id == 3) {
        testCasesPassed++;
        runtime = runtime + (parseFloat(test.time) || 0);
        memory = Math.max(memory, Number(test.memory) || 0);
      } else {
        if (test.status_id == 4) {
          status = false;
          errorMessage = decodeJudge0Text(test.stderr || test.compile_output || test.message || "");
        } else {
          status = false;
          errorMessage = decodeJudge0Text(test.stderr || test.compile_output || test.message || "");
        }
      }
    }

    // Keep Judge0's status/runtime fields intact, but decode its Base64 text
    // fields so Testcase UI displays readable input and output instead of Base64.
    const readableTestCases = testResult.map(decodeJudge0Submission);

    res.status(201).json({
      success: status,
      testCases: readableTestCases,
      runtime,
      memory
    });

  } catch (err) {
    res.status(500).send("Internal Server Error " + err);
  }
};

module.exports = { submitCode, runCode };


