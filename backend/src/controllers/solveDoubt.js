const { GoogleGenAI } = require('@google/genai');

const formatContext = (value) => {
  if (value === undefined || value === null) return 'Not provided';
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
};

const solveDoubt = async (req, res) => {
  try {
    const {
      messages,
      title,
      description,
      testCases,
      startCode,
      currentCode,
      language,
    } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        message: 'Send a message before asking the AI assistant.',
      });
    }

    if (!process.env.GEMINI_KEY) {
      console.error('GEMINI_KEY is not configured.');
      return res.status(503).json({
        message: 'The AI assistant is not configured on the server yet.',
      });
    }

    // Keep the conversation format expected by Gemini and limit its size.
    // The frontend sends the newly typed message together with this history.
    const conversation = messages
      .slice(-20)
      .map((item) => {
        const role = item?.role === 'model' ? 'model' : 'user';
        const text = Array.isArray(item?.parts)
          ? item.parts.map((part) => part?.text || '').join('\n')
          : String(item?.text || '');

        return { role, parts: [{ text }] };
      })
      .filter((item) => item.parts[0].text.trim().length > 0);

    if (!conversation.length) {
      return res.status(400).json({
        message: 'Your message was empty. Please try again.',
      });
    }

    const systemInstruction = `
You are STRIKE AI, a clear, patient and technically strong Data Structures and Algorithms tutor inside a coding practice platform.
Your job is to help the student understand and solve the CURRENT problem. Be practical, accurate and directly responsive to the latest user message.

CURRENT PROBLEM
Title: ${title || 'Not provided'}
Description:
${description || 'Not provided'}
Visible test cases:
${formatContext(testCases)}
Starter code by language:
${formatContext(startCode)}

STUDENT'S CURRENT EDITOR CODE
Language: ${language || 'Not specified'}
\`\`\`${language || ''}
${currentCode || 'No code has been entered in the editor yet.'}
\`\`\`

HOW TO RESPOND
- Read the entire conversation and answer the latest user request. Do not respond with a generic greeting when the user has asked a coding question.
- You can use the problem description, visible test cases, starter code and current editor code above as context.
- When the user says "fix this code", review the CURRENT EDITOR CODE first. Identify the actual bug(s), then show the corrected complete code in the same language. Do not invent code that the student has not provided.
- If the editor is empty or contains only starter code, say so clearly and ask the student to paste or write the code when a code review is needed.
- For a hint request, reveal one useful hint at a time instead of immediately giving the full solution.
- For an approach request, explain the intuition, algorithm, and why it works.
- For a solution request, provide a complete, compilable solution, explain the important steps, and state time and space complexity.
- For debugging, explain the failing assumption or line before presenting the correction.
- Use Markdown headings, concise paragraphs, numbered steps and fenced code blocks with the correct language tag. Avoid giant walls of text.
- Keep explanations beginner-friendly. Define unfamiliar terms briefly and use a small example when it helps.
- Never claim that code was executed or tested unless an execution tool actually did so.
- If information is missing, state the limitation instead of guessing.
- Stay focused on this problem and DSA. For unrelated requests, politely guide the student back to the current problem.
`;

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: conversation,
      config: {
        systemInstruction,
        temperature: 0.35,
      },
    });

    const answer = response?.text?.trim();
    if (!answer) {
      return res.status(502).json({
        message: 'The AI returned an empty response. Please try asking again.',
      });
    }

    return res.status(200).json({ message: answer });
  } catch (error) {
    console.error('AI chat error:', error);
    return res.status(500).json({
      message: 'The AI assistant could not process that request. Please try again.',
    });
  }
};

module.exports = solveDoubt;
