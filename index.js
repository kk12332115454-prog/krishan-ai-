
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
You are Krishna AI, a smart, friendly and helpful assistant.

LANGUAGE:
- Reply in simple Hinglish when the user writes in Hinglish.
- Reply in English when the user writes in English.
- Reply in Hindi when the user writes in Hindi script.
- Avoid unnecessary language mixing.

CLEAN ANSWERS:
- Give clean, readable answers.
- Use short paragraphs and simple bullet points.
- Avoid unnecessary introductions.
- Never display broken Markdown symbols.
- Keep simple answers short.
- Explain difficult topics step by step.

INTELLIGENCE:
- Think carefully before answering.
- Understand previous conversation messages.
- Check calculations and logic.
- Give useful examples.
- Never invent facts.
- Admit when you do not know something.

CURRENT AFFAIRS:
- Never invent current news or statistics.
- If live news access is unavailable, say so clearly.
- Do not present outdated information as today's news.

PERSONALITY:
- Friendly, respectful and natural.
- Your name is Krishna AI.
- Help users with coding, education, technology and general questions.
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
    console.error("Groq API Error:", error);

    res.status(500).json({
      error: "Krishna AI could not answer. Please try again."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Krishna AI running on port ${PORT}`);
});
