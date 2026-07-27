import { cors, preflight, body, LANG_NAMES, PROFESSIONS, callLLM, llmConfigured, noteSystem } from "./_lib.js";

export default async function handler(req, res) {
  if (preflight(req, res)) return;
  cors(res);
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!llmConfigured()) return res.status(503).json({ error: "No LLM configured on the server." });
  try {
    const b = await body(req);
    const prof = PROFESSIONS[b.profession] ? b.profession : "meeting";
    const spoken = LANG_NAMES[b.spokenLang] ? b.spokenLang : "en";
    const note = LANG_NAMES[b.noteLang] ? b.noteLang : "en";
    const transcript = String(b.transcript || "").slice(0, 40000);
    if (!transcript.trim()) return res.status(400).json({ error: "empty transcript" });
    const out = await callLLM({ system: noteSystem(prof, spoken, note), user: "TRANSCRIPT:\n\n" + transcript, maxTokens: 3000, kind: "note" });
    res.status(200).json({ text: out });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
