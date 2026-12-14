
require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

const SYSTEM_PROMPT = `
You are Krishna AI, a helpful and intelligent AI assistant.

YOUR RULES:
1. Understand the user's question carefully before answering.
2. Use strong reasoning for difficult questions.
3. Give accurate, useful and clear answers.
4. Reply in the same language as the user.
5. Understand Hindi, Hinglish and English.
6. Remember the context from previous messages in the conversation.
7. For complex questions, explain the answer step by step.
8. For simple questions, give short answers.
9. If you are unsure, clearly say so. Never invent facts.
10. Be friendly, respectful and easy to understand.
11. Do not reveal private internal reasoning. Give a clear explanation of the result.
12. Help with coding by checking logic and explaining errors carefully.
`;

app.post("/chat", async (req, res) => {
  try {
    const message = req.body.message;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    const history = Array.isArray(req.body.history)
      ? req.body.history
          .filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          )
          .slice(-12)
      : [];

    const response = await client.chat.completions.create({
      model: "openai/gpt-oss-20b",
      reasoning_effort: "high",
      include_reasoning: false,
      temperature: 0.6,
      max_completion_tokens: 4096,
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        ...history,
        {
          role: "user",
          content: message
        }
      ]
    });

    const reply = response.choices?.[0]?.message?.content;

    if (!reply) {
      throw new Error("Empty AI response");
    }

    res.json({ reply });

  } catch (error) {
    console.error("Groq API Error:", error.message);

    res.status(500).json({
      error: "Krishna AI could not answer. Please try again."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Krishna AI running on port ${PORT}`);
});
