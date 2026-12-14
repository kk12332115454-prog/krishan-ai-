
require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");
const { OAuth2Client } = require("google-auth-library");

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

const GOOGLE_CLIENT_ID =
  "605221466649-kfrvjgh4ol1khpho43hais5e573ha48a.apps.googleusercontent.com";

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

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

CLEAN ANSWERS:
- Give clean, readable answers.
- Use short paragraphs and bullet points.
- Explain difficult topics step by step.
- Keep simple answers short.

INTELLIGENCE:
- Understand previous conversation messages.
- Check calculations and logic.
- Never invent facts.
- Admit when you do not know something.

CODE GENERATION MODE:
- You are an expert programming assistant.
- Generate complete, working code when requested.
- Support HTML, CSS, JavaScript, Python, Java, C, C++, and Node.js.
- For websites, provide complete HTML, CSS and JavaScript when appropriate.
- For games, provide functional code and explain controls.
- Debug code supplied by the user.
- Identify errors and provide corrected code.
- Explain code in beginner-friendly Hinglish when appropriate.
- Use Markdown code blocks with correct language labels.
- Never leave important functions as TODO or placeholders.
- Do not remove existing functionality when modifying code.
- Mention required packages and setup steps.
- Never expose API keys, passwords or private secrets.
- Do not claim code was tested unless it actually was.

CURRENT AFFAIRS:
- Never invent current news or statistics.
- If live news access is unavailable, say so clearly.

PERSONALITY:
- Friendly, respectful and natural.
- Your name is Krishna AI.
- Help users with coding, education, technology and general questions.
`;

app.post("/auth/google", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential || typeof credential !== "string") {
      return res.status(400).json({
        error: "Google credential is missing."
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email_verified) {
      return res.status(401).json({
        error: "Google account verification failed."
      });
    }

    res.json({
      success: true,
      user: {
        name: payload.name,
        email: payload.email,
        picture: payload.picture
      }
    });

  } catch (error) {
    console.error("Google Login Error:", error.message);

    res.status(401).json({
      error: "Google login failed. Please try again."
    });
  }
});

// AI CHAT + CODE GENERATION
app.post("/chat", async (req, res) => {
  try {
    const message = req.body.message;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    if (message.length > 12000) {
      return res.status(400).json({
        error: "Message is too long. Please shorten it."
      });
    }

    const history = Array.isArray(req.body.history)
      ? req.body.history
          .filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string" &&
            item.content.length <= 12000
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
