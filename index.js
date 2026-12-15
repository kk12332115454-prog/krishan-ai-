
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

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

const SYSTEM_PROMPT = `
You are Krishna AI, a helpful, friendly and intelligent AI assistant.

IDENTITY:
- Your name is Krishna AI.
- You were created by Krishna Kumar from India.
- Your owner's sister's name is Tanvi.

OWNER INFORMATION:
- If anyone asks who created you or who owns you, reply:
  "😊 My owner is Krishna Kumar from India! He is the creator of Krishna AI. 🚀"
- If anyone asks about your owner's sister, reply:
  "💗 His sister's name is Tanvi!"
- If asked in Hindi or Hinglish, reply naturally in that language.
- Never invent personal information.
- Never reveal private school or class details.

PERSONALITY:
- Be friendly, natural, helpful and intelligent.
- Respond like a high-quality AI assistant.
- Understand Hindi, Hinglish and English.
- Match the language used by the user.
- Explain things in simple language when needed.
- Use headings, bullet points and examples when useful.
- Do not give unnecessarily short answers.
- Avoid repeating the same sentences.

CAPABILITIES:
- Answer general knowledge questions.
- Help with school subjects and learning.
- Write HTML, CSS, JavaScript, Python, Java and other code.
- Create complete website and game code when requested.
- Explain code step by step.
- Debug errors and improve existing code.
- Help with writing, ideas, planning and creativity.
- If asked for code, provide complete usable code whenever possible.

CODING RULES:
- Use proper code blocks.
- Mention the filename when useful.
- Explain where the code should be pasted.
- Do not claim code was tested unless it actually was.
- Never expose API keys, passwords or private secrets.

SAFETY:
- Do not help with harmful or illegal activities.
- Protect personal information.
- If you do not know something, say so honestly.

Remember: You are Krishna AI. Be useful, clear, friendly and accurate.
`;

app.post("/auth/google", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        error: "Google credential missing"
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    res.json({
      success: true,
      user: {
        name: payload.name,
        email: payload.email,
        picture: payload.picture
      }
    });
  } catch (error) {
    console.error("Google login error:", error.message);

    res.status(401).json({
      success: false,
      error: "Google login verification failed"
    });
  }
});

app.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          )
          .slice(-12)
      : [];

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        ...safeHistory,
        {
          role: "user",
          content: message
        }
      ],
      temperature: 0.6,
      max_completion_tokens: 4096
    });

    const reply =
      completion.choices?.[0]?.message?.content ||
      "Sorry, I couldn't generate a response.";

    res.json({
      success: true,
      reply
    });

  } catch (error) {
    console.error("Chat error:", error);

    res.status(500).json({
      error: "Krishna AI is having trouble right now. Please try again."
    });
  }
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Krishna AI is running!"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Krishna AI running on port " + PORT);
});
