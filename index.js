
require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");

const app = express();

app.use(express.json());
app.use(express.static(__dirname));

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

// Detect weather questions, including common misspellings
function isWeatherQuestion(message) {
  return /weather|temper|temp|mausam|taapman|garmi|thandi|temperature|tempreature/i.test(message);
}

function getCity(message) {
  const cleaned = message
    .replace(/what is|what's|tell me|today'?s|current|abhi|ka|ki|ke|batao|temperature|tempreature|temp|weather|mausam|taapman|garmi|thandi/gi, " ")
    .trim();

  return cleaned
    .replace(/\s+/g, " ")
    .replace(/^(in|of|for)\s+/i, "")
    .trim();
}

app.post("/chat", async (req, res) => {
  try {
    const message = String(req.body.message || "").trim();
    const lower = message.toLowerCase();

    if (!message) {
      return res.json({ reply: "Please type a message!" });
    }

    // LIVE TIME
    if (/time|clock|samay|kitne baje/i.test(lower)) {
      const time = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "full",
        timeStyle: "medium"
      }).format(new Date());

      return res.json({
        reply: "India ka current time: " + time
      });
    }

    // LIVE WEATHER
    if (isWeatherQuestion(message)) {
      let city = getCity(message);

      if (!city || /^(today|today's|now|abhi|current)$/i.test(city)) {
        city = "Agra";
      }

      const geoURL =
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(city) +
        "&count=1&language=en&format=json";

      const geoResponse = await fetch(geoURL);

      if (!geoResponse.ok) {
        throw new Error("Location service unavailable");
      }

      const geo = await geoResponse.json();

      if (!geo.results || geo.results.length === 0) {
        return res.json({
          reply: "City nahi mili. Example: Agra ka temperature."
        });
      }

      const place = geo.results[0];

      const weatherURL =
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}` +
        `&longitude=${place.longitude}` +
        `&current=temperature_2m,relative_humidity_2m,wind_speed_10m`;

      const weatherResponse = await fetch(weatherURL);

      if (!weatherResponse.ok) {
        throw new Error("Weather service unavailable");
      }

      const weather = await weatherResponse.json();
      const current = weather.current;

      return res.json({
        reply:
          `🌤️ ${place.name} ka current weather:\n` +
          `🌡️ Temperature: ${current.temperature_2m}°C\n` +
          `💧 Humidity: ${current.relative_humidity_2m}%\n` +
          `💨 Wind Speed: ${current.wind_speed_10m} km/h`
      });
    }

    // NORMAL AI CHAT
    const response = await client.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: "You are Krishna AI. Be friendly, helpful and answer in the user's language. Use simple Hindi or English."
        },
        {
          role: "user",
          content: message
        }
      ]
    });

    res.json({
      reply: response.choices[0].message.content
    });

  } catch (error) {
    console.error("ERROR:", error.message);

    res.status(500).json({
      error: "Krishna AI error: " + error.message
    });
  }
});

app.listen(3000, () => {
  console.log("Krishna AI running at http://localhost:3000");
});
