// backend/server.cjs
const express = require("express");
const fetch = require("node-fetch");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
app.use(express.json());

app.post("/api/speedo-ai-text", async (req, res) => {
  const { message } = req.body;

  try {
    const retellRes = await fetch("https://api.retell.ai/v1/llm/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RETELL_API_KEY}`,
      },
      body: JSON.stringify({
        llm_id: "llm_d87feb6dbd697706c8a128b415d7",
        messages: [{ role: "user", content: message }],
      }),
    });

    const data = await retellRes.json();
    console.log("Retell response:", data);

    const reply =
      (data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content) ||
      data.reply ||
      "I could not answer that.";

    res.json({ reply });
  } catch (err) {
    console.error("Speedo AI server error:", err);
    res
      .status(500)
      .json({ reply: "Speedo AI is not available right now." });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API listening on ${PORT}`));
