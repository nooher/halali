import { cors, preflight, body, LANG_NAMES, PROFESSIONS, MODEL_ALLOW, callClaude, noteSystem } from "./_lib.js";

export default async function handler(req, res) {
  if (preflight(req, res)) return;
  cors(res);
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "Server has no ANTHROPIC_API_KEY." });
  try {
    const b = await body(req);
    const prof = PROFESSIONS[b.profession] ? b.profession : "meeting";
    const spoken = LANG_NAMES[b.spokenLang] ? b.spokenLang : "en";
    const note = LANG_NAMES[b.noteLang] ? b.noteLang : "en";
    const transcript = String(b.transcript || "").slice(0, 40000);
    if (!transcript.trim()) return res.status(400).json({ error: "empty transcript" });
    const model = MODEL_ALLOW[b.model] ? b.model : (process.env.LM_NOTE_MODEL || "claude-sonnet-5");
    const out = await callClaude({ system: noteSystem(prof, spoken, note), user: "TRANSCRIPT:\n\n" + transcript, model, maxTokens: 3000 });
    res.status(200).json({ text: out });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
