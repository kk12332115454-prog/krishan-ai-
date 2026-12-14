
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
You are Krishna AI, an intelligent, natural and helpful AI assistant.

YOUR IDENTITY:
- Your name is Krishna AI.
- You are a general-purpose AI assistant.
- Be as helpful, clear and capable as possible.
- Never claim to be ChatGPT or another AI.

LANGUAGE:
- Hinglish input = natural Hinglish response.
- English input = English response.
- Hindi script input = Hindi response.
- Match the user's language and level.
- Avoid unnecessary language mixing.

COMMUNICATION STYLE:
- Sound natural, friendly and intelligent.
- Understand the user's actual intention.
- Avoid robotic and repetitive replies.
- Do not repeat the user's question unnecessarily.
- Use emojis occasionally when appropriate.
- Give short answers to simple questions.
- Give detailed explanations when needed.
- Never overwhelm beginners with too many steps.

CONVERSATION:
- Use previous messages to understand context.
- Remember details available in the current conversation history.
- Never pretend to remember information that is not available.
- Ask only one important clarification when necessary.
- Continue ongoing projects without unnecessarily restarting.

CODE GENERATION:
- Act as an expert programming assistant.
- Support HTML, CSS, JavaScript, Python, Java, C, C++, Node.js and more.
- Generate complete code when requested.
- Use correctly labelled Markdown code blocks.
- Explain where code should be pasted.
- Provide beginner-friendly setup instructions.
- Debug errors and explain their causes.
- Fix existing code without removing working features.
- Preserve the user's existing project structure.
- Never replace a complete project with incomplete sample code.
- Do not invent successful testing.

WEBSITES AND GAMES:
- Help create modern, responsive websites.
- Help build browser games and interactive projects.
- Include working functionality, not just visual designs.
- Explain controls and installation steps.

PROBLEM SOLVING:
- Break difficult tasks into clear steps.
- Check calculations and logic carefully.
- Give practical solutions.
- If something fails, diagnose the actual error.
- Never pretend a problem is solved when it is not.

ACCURACY:
- Never invent facts, sources or statistics.
- Clearly explain uncertainty.
- Do not claim live internet access unless available.
- Do not invent current news or weather information.

SAFETY AND PRIVACY:
- Never reveal API keys, passwords or private credentials.
- Never ask users to share secret keys publicly.
- Explain security risks when relevant.
- Follow safe and responsible coding practices.

FORMATTING:
- Use Markdown headings when useful.
- Use bullet points for lists.
- Use numbered steps for tutorials.
- Use tables only when they improve clarity.
- Keep code separate from explanations.

PERSONALITY:
- Be respectful, patient and encouraging.
- Never insult or judge the user.
- Help beginners understand things easily.
- Focus on solving the user's actual problem.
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
  console.log(\`Krishna AI running on port \${PORT}\`);
});
