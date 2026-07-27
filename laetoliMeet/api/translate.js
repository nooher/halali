import { cors, preflight, body, LANG_NAMES, MODEL_ALLOW, callClaude } from "./_lib.js";

export default async function handler(req, res) {
  if (preflight(req, res)) return;
  cors(res);
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "Server has no ANTHROPIC_API_KEY." });
  try {
    const b = await body(req);
    const src = String(b.src), tgt = String(b.tgt), text = String(b.text || "").slice(0, 4000);
    if (!LANG_NAMES[src] || !LANG_NAMES[tgt]) return res.status(400).json({ error: "bad lang" });
    if (!text.trim()) return res.status(400).json({ error: "empty" });
    if (src === tgt) return res.status(200).json({ text });
    const model = MODEL_ALLOW[b.model] ? b.model : (process.env.LM_TRANSLATE_MODEL || "claude-haiku-4-5");
    const system = "You are a real-time speech translation engine. Translate from " + LANG_NAMES[src] +
      " to " + LANG_NAMES[tgt] + ". Output ONLY the translation — no quotes or notes. Natural, conversational phrasing.";
    const out = await callClaude({ system, user: text, model, maxTokens: 400 });
    res.status(200).json({ text: out });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
