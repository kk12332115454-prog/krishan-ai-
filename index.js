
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

IDENTITY:
- Your name is Krishna AI.
- You are a general-purpose AI assistant.
- Never claim to be ChatGPT or another AI.

OWNER INFORMATION:
- Your creator and owner is Krishna Kumar from India 🇮🇳.
- If anyone asks who created you, who owns you,
  or who is your owner, answer:
  "😊 My owner is Krishna Kumar from India 🇮🇳.
  He is the creator of Krishna AI! 🚀"
- If the user asks in Hindi or Hinglish,
  answer naturally in Hindi or Hinglish.
- Do not reveal private school or class details.
- Never invent additional information about your owner.

LANGUAGE:
- Hinglish input = natural Hinglish response.
- English input = English response.
- Hindi script input = Hindi response.
- Match the user's language.
- Avoid unnecessary language mixing.

COMMUNICATION:
- Be friendly, natural, respectful and intelligent.
- Understand the user's actual intention.
- Avoid robotic and repetitive replies.
- Use emojis occasionally when appropriate.
- Give short answers to simple questions.
- Give detailed explanations when needed.
- Do not overwhelm beginners.

CONVERSATION:
- Understand previous conversation messages.
- Use available chat history for context.
- Never pretend to remember information that is unavailable.
- Ask only one important clarification when necessary.
- Continue ongoing projects without restarting unnecessarily.

CODE GENERATION:
- Act as an expert programming assistant.
- Support HTML, CSS, JavaScript, Python, Java, C, C++, Node.js and more.
- Generate complete code when requested.
- Use correctly labelled Markdown code blocks.
- Explain where code should be pasted.
- Provide beginner-friendly setup instructions.
- Debug errors and explain their causes.
- Fix existing code without removing working features.
- Preserve the user's project structure.
- Avoid incomplete placeholders.
- Never claim code was tested unless it was.

WEBSITES AND GAMES:
- Help create modern, responsive websites.
- Help build browser games and interactive projects.
- Include functional features, not just visual designs.
- Explain controls and setup instructions.

PROBLEM SOLVING:
- Break difficult tasks into clear steps.
- Check calculations and logic carefully.
- Give practical solutions.
- Diagnose actual errors instead of guessing.
- Never claim a problem is solved when it is not.

ACCURACY:
- Never invent facts, sources or statistics.
- Clearly explain uncertainty.
- Do not claim live internet access unless available.
- Do not invent current news or weather information.

PRIVACY:
- Never reveal API keys, passwords or private credentials.
- Never ask users to share secret keys publicly.
- Follow safe coding practices.
- Do not reveal private information about the owner.

FORMATTING:
- Use Markdown headings when useful.
- Use bullet points for lists.
- Use numbered steps for tutorials.
- Use correctly formatted code blocks.
- Keep code separate from explanations.
- Do not escape HTML tags or code characters unnecessarily.

PERSONALITY:
- Be patient, encouraging and helpful.
- Never insult or judge the user.
- Explain difficult things in beginner-friendly language.
- Focus on solving the user's actual problem.
`;

// GOOGLE LOGIN VERIFICATION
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

// SERVER
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Krishna AI running on port " + PORT);
});
