// Optional LLM adapter. The model only returns a structured command; the server
// validates every field and executes whitelisted actions itself.

const { PLACES, validateAiCommand } = require("./core.cjs");

function extractJson(text) {
  const value = String(text || "").trim();
  if (!value) return null;
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : value;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

function buildPrompt(text, language) {
  const placeList = PLACES.join(" | ");
  return [
    "You are Speedo's ride command parser for Solapur, India.",
    "Return ONLY a JSON object. No markdown, no explanation.",
    'Schema: {"intent":"book_ride|find_ride|confirm|cancel|safety|unknown","startArea":"","endArea":"","confirm":false,"cancel":false,"safetySignal":{"triggered":false},"languageHints":["en"]}.',
    `Allowed fixed places: ${placeList}.`,
    "Map spoken aliases like satrasta to Saat Rasta and shivaji chowk to Shivaji Chowk.",
    "Understand English, Hindi, Marathi, and Hinglish. If the user says yes/book it, use confirm.",
    "If the user says no/cancel, use cancel. If the user mentions an emergency or accident, use safety.",
    "If either pickup or drop is not in the allowed places, use intent unknown with empty areas.",
    `User language hint: ${language || "en"}.`,
    `User command: ${text}`,
  ].join("\n");
}

async function parseCommandWithLlm({
  text,
  apiKey,
  llmId,
  language = "en",
  fetchImpl = fetch,
  timeoutMs = 8000,
} = {}) {
  if (!apiKey || !llmId || !text) return null;

  const response = await fetchImpl("https://api.retell.ai/v1/llm/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      llm_id: llmId,
      messages: [{ role: "user", content: buildPrompt(text, language) }],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) return null;
  const data = await response.json().catch(() => ({}));
  const content =
    data?.choices?.[0]?.message?.content ||
    data?.reply ||
    data?.message ||
    "";
  const parsed = extractJson(content);
  return validateAiCommand(parsed);
}

module.exports = { buildPrompt, extractJson, parseCommandWithLlm };
