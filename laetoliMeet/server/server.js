// laetoliMeet — signaling server + static host + secure Claude proxy.
//
//   npm install && npm start        # http://localhost:8080
//
// Set ANTHROPIC_API_KEY to keep the key server-side (recommended for real use):
// the client then calls /api/translate and /api/note and never sees the key.
// Without it, the client falls back to a browser-entered key (dev only).
//
// Deploy to any Node host (Render/Railway/Fly). HTTPS/WSS is provided by the
// platform; getUserMedia needs a secure context (https) or localhost.

import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";

const PORT = process.env.PORT || 8080;
const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), ".."); // laetoliMeet/
const API_KEY = process.env.ANTHROPIC_API_KEY || "";
const TRANSLATE_MODEL = process.env.LM_TRANSLATE_MODEL || "claude-haiku-4-5";
const NOTE_MODEL = process.env.LM_NOTE_MODEL || "claude-sonnet-5";

// ICE / TURN config. Priority: LM_ICE_SERVERS (JSON) > LM_TURN_URL > free OpenRelay.
function iceServers() {
  if (process.env.LM_ICE_SERVERS) {
    try { const a = JSON.parse(process.env.LM_ICE_SERVERS); if (Array.isArray(a)) return a; } catch (e) {}
  }
  const base = [{ urls: "stun:stun.l.google.com:19302" }];
  if (process.env.LM_TURN_URL) {
    base.push({ urls: process.env.LM_TURN_URL.split(","), username: process.env.LM_TURN_USERNAME || "", credential: process.env.LM_TURN_CREDENTIAL || "" });
    return base;
  }
  return base.concat([
    { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" },
  ]);
}
const ICE = iceServers();

const LANG_NAMES = { en: "English", sw: "Swahili", zh: "Chinese (Mandarin)" };
const PROFESSIONS = { doctor: 1, lawyer: 1, police: 1, meeting: 1 };
const MODEL_ALLOW = { "claude-haiku-4-5": 1, "claude-sonnet-5": 1, "claude-opus-5": 1 };

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon",
};

// ---- Claude call --------------------------------------------------------
async function callClaude({ system, user, model, maxTokens }) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.error && data.error.message) || ("HTTP " + res.status));
  const b = (data.content || []).find((x) => x.type === "text");
  return b ? b.text.trim() : "";
}

function noteSystem(prof, spoken, note) {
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

function sendJson(res, code, obj) {
  res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(obj));
}
function readJson(req, limit = 200000) {
  return new Promise((resolve, reject) => {
    let buf = ""; let over = false;
    req.on("data", (c) => { buf += c; if (buf.length > limit) { over = true; req.destroy(); } });
    req.on("end", () => { if (over) return reject(new Error("too-large")); try { resolve(JSON.parse(buf || "{}")); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}

// ---- API + static -------------------------------------------------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  // CORS preflight for /api/*
  if (req.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
    res.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, GET, OPTIONS",
      "access-control-allow-headers": "content-type",
    });
    return res.end();
  }

  if (url.pathname === "/healthz") { res.writeHead(200); return res.end("ok"); }

  if (url.pathname === "/api/status") {
    return sendJson(res, 200, { hasKey: !!API_KEY, translateModel: TRANSLATE_MODEL, noteModel: NOTE_MODEL, iceServers: ICE });
  }

  if (url.pathname === "/api/translate" && req.method === "POST") {
    if (!API_KEY) return sendJson(res, 503, { error: "Server has no ANTHROPIC_API_KEY configured." });
    try {
      const b = await readJson(req);
      const src = String(b.src), tgt = String(b.tgt), text = String(b.text || "").slice(0, 4000);
      if (!LANG_NAMES[src] || !LANG_NAMES[tgt]) return sendJson(res, 400, { error: "bad lang" });
      if (!text.trim()) return sendJson(res, 400, { error: "empty" });
      if (src === tgt) return sendJson(res, 200, { text });
      const model = MODEL_ALLOW[b.model] ? b.model : TRANSLATE_MODEL;
      const system = "You are a real-time speech translation engine. Translate from " + LANG_NAMES[src] +
        " to " + LANG_NAMES[tgt] + ". Output ONLY the translation — no quotes or notes. Natural, conversational phrasing.";
      const out = await callClaude({ system, user: text, model, maxTokens: 400 });
      sendJson(res, 200, { text: out });
    } catch (e) { sendJson(res, 500, { error: String(e.message || e) }); }
    return;
  }

  if (url.pathname === "/api/note" && req.method === "POST") {
    if (!API_KEY) return sendJson(res, 503, { error: "Server has no ANTHROPIC_API_KEY configured." });
    try {
      const b = await readJson(req);
      const prof = PROFESSIONS[b.profession] ? b.profession : "meeting";
      const spoken = LANG_NAMES[b.spokenLang] ? b.spokenLang : "en";
      const note = LANG_NAMES[b.noteLang] ? b.noteLang : "en";
      const transcript = String(b.transcript || "").slice(0, 40000);
      if (!transcript.trim()) return sendJson(res, 400, { error: "empty transcript" });
      const model = MODEL_ALLOW[b.model] ? b.model : NOTE_MODEL;
      const out = await callClaude({ system: noteSystem(prof, spoken, note), user: "TRANSCRIPT:\n\n" + transcript, model, maxTokens: 3000 });
      sendJson(res, 200, { text: out });
    } catch (e) { sendJson(res, 500, { error: String(e.message || e) }); }
    return;
  }

  // ---- static files ----
  try {
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    const filePath = normalize(join(ROOT, path));
    if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end("Forbidden"); }
    const data = await readFile(filePath);
    res.writeHead(200, { "content-type": MIME[extname(filePath)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found");
  }
});

// ---- signaling ----------------------------------------------------------
const wss = new WebSocketServer({ server });
const rooms = new Map(); // roomId -> Map<peerId, {ws,name,langs,state}>
let nextId = 1;

const send = (ws, obj) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj)); };
const roomPeers = (id) => rooms.get(id) || new Map();
function broadcast(roomId, obj, exceptId) { for (const [id, p] of roomPeers(roomId)) if (id !== exceptId) send(p.ws, obj); }

wss.on("connection", (ws) => {
  ws.id = String(nextId++); ws.roomId = null;
  ws.on("message", (raw) => {
    let msg; try { msg = JSON.parse(raw.toString()); } catch { return; }
    switch (msg.type) {
      case "join": {
        const roomId = String(msg.room || "").trim().toLowerCase();
        if (!roomId) return;
        ws.roomId = roomId;
        ws.name = String(msg.name || "Mgeni").slice(0, 40);
        ws.langs = msg.langs || { speak: "sw", hear: "sw" };
        ws.state = { muted: false, camoff: false };
        if (!rooms.has(roomId)) rooms.set(roomId, new Map());
        const peers = rooms.get(roomId);
        const existing = [];
        for (const [id, p] of peers) existing.push({ id, name: p.name, langs: p.langs, state: p.state });
        peers.set(ws.id, { ws, name: ws.name, langs: ws.langs, state: ws.state });
        send(ws, { type: "welcome", id: ws.id, peers: existing });
        broadcast(roomId, { type: "peer-joined", peer: { id: ws.id, name: ws.name, langs: ws.langs, state: ws.state } }, ws.id);
        break;
      }
      case "signal": {
        const t = roomPeers(ws.roomId).get(String(msg.to));
        if (t) send(t.ws, { type: "signal", from: ws.id, data: msg.data });
        break;
      }
      case "caption":
        broadcast(ws.roomId, { type: "caption", from: ws.id, text: msg.text, lang: msg.lang }, ws.id); break;
      case "chat":
        broadcast(ws.roomId, { type: "chat", from: ws.id, name: ws.name, text: msg.text }, null); break;
      case "state": {
        const p = roomPeers(ws.roomId).get(ws.id);
        if (p) p.state = { muted: !!msg.muted, camoff: !!msg.camoff };
        broadcast(ws.roomId, { type: "state", from: ws.id, muted: !!msg.muted, camoff: !!msg.camoff }, ws.id);
        break;
      }
    }
  });
  ws.on("close", () => {
    const peers = rooms.get(ws.roomId);
    if (!peers) return;
    peers.delete(ws.id);
    broadcast(ws.roomId, { type: "peer-left", id: ws.id }, ws.id);
    if (peers.size === 0) rooms.delete(ws.roomId);
  });
});

server.listen(PORT, () => {
  console.log("laetoliMeet running:  http://localhost:" + PORT + (API_KEY ? "  (server key: on)" : "  (server key: off)"));
});
