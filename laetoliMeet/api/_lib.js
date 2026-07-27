// Shared helpers for laetoliMeet Vercel serverless functions.

export const LANG_NAMES = { en: "English", sw: "Swahili", zh: "Chinese (Mandarin)" };
export const PROFESSIONS = { doctor: 1, lawyer: 1, police: 1, meeting: 1 };

export function cors(res) {
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-methods", "POST, GET, OPTIONS");
  res.setHeader("access-control-allow-headers", "content-type");
}
export function preflight(req, res) {
  if (req.method === "OPTIONS") { cors(res); res.status(204).end(); return true; }
  return false;
}
export async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  await new Promise((r) => { req.on("data", (c) => (raw += c)); req.on("end", r); });
  try { return JSON.parse(raw || "{}"); } catch { return {}; }
}

// ---- Pluggable LLM: OpenAI-compatible (self-hosted/open) OR Anthropic --------
// Priority: LLM_BASE_URL (any OpenAI-compatible endpoint — Ollama, vLLM, Groq,
// OpenRouter, Together, ...) > ANTHROPIC_API_KEY. Client is unaffected.
export function llmProvider() {
  if (process.env.LLM_BASE_URL) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return "none";
}
export const llmConfigured = () => llmProvider() !== "none";

function pickModel(kind) {
  const per = kind === "note" ? process.env.LLM_NOTE_MODEL : process.env.LLM_TRANSLATE_MODEL;
  if (per) return per;
  if (process.env.LLM_MODEL) return process.env.LLM_MODEL;
  // Anthropic defaults
  return kind === "note"
    ? (process.env.LM_NOTE_MODEL || "claude-sonnet-5")
    : (process.env.LM_TRANSLATE_MODEL || "claude-haiku-4-5");
}

export async function callLLM({ system, user, maxTokens, kind }) {
  const provider = llmProvider();
  if (provider === "openai") return callOpenAICompatible({ system, user, maxTokens, kind });
  if (provider === "anthropic") return callAnthropic({ system, user, maxTokens, kind });
  throw new Error("No LLM configured");
}

async function callAnthropic({ system, user, maxTokens, kind }) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: pickModel(kind), max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.error && data.error.message) || ("HTTP " + res.status));
  const b = (data.content || []).find((x) => x.type === "text");
  return b ? b.text.trim() : "";
}

async function callOpenAICompatible({ system, user, maxTokens, kind }) {
  const base = process.env.LLM_BASE_URL.replace(/\/+$/, "");
  const headers = { "content-type": "application/json" };
  if (process.env.LLM_API_KEY) headers.authorization = "Bearer " + process.env.LLM_API_KEY;
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: pickModel(kind),
      max_tokens: maxTokens,
      temperature: 0.2,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.error && (data.error.message || data.error)) || ("HTTP " + res.status));
  const c = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  return (c || "").trim();
}

export function noteSystem(prof, spoken, note) {
  const inLang = LANG_NAMES[note] || "English";
  const common =
    "You are a professional scribe. You are given a raw, possibly multilingual transcript (spoken language: " +
    (LANG_NAMES[spoken] || "unknown") + ") of a real conversation. Produce a clean, well-structured written record in " + inLang + ".\n" +
    "RULES: Use ONLY information actually stated in the transcript. Never invent facts, names, dates, doses, or findings. " +
    "For any standard field not mentioned, write \"Not stated\". Output clean Markdown with clear headings. Be concise and factual.\n\n";
  const bodies = {
    doctor: "Format as a medical History & Physical / clinical note. Sections: # Chief Complaint (CC) # History of Present Illness (HPI) covering OLDCARTS where stated (Onset, Location, Duration, Character, Aggravating/Alleviating, Radiation, Timing, Severity 0-10) # Review of Systems (ROS) # Past Medical History (PMH) # Past Surgical History # Medications # Allergies # Family History # Social History # Vitals / Exam (only if stated) # Assessment (provisional impression, NOT a diagnosis) # Plan. Do not diagnose or prescribe. Flag red-flag symptoms. Draft for a licensed clinician to verify.",
    lawyer: "Format as a legal client-intake memo. Sections: # Matter Summary # Parties Involved # Type of Matter # Statement of Facts (chronological) # Client's Objectives # Key Dates & Deadlines # Documents / Evidence Mentioned # Preliminary Issues to Research (preliminary, not advice) # Action Items. Mark privileged and confidential. No legal conclusions.",
    police: "Format as an incident/statement report. Sections: # Report Type # Date / Time / Location (as stated) # Persons Involved # Narrative (chronological) # Statements (attributed) # Evidence / Property Mentioned # Actions Taken / Next Steps. Factual and neutral; attribute claims. Draft for verification.",
    meeting: "Format as meeting minutes. Sections: # Summary # Key Points # Decisions # Action Items (owner + due date if stated) # Follow-ups / Open Questions.",
  };
  return common + (bodies[prof] || bodies.meeting);
}
