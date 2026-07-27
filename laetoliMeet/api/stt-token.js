import { cors, preflight } from "./_lib.js";

// Issue a short-lived Deepgram key so the browser can stream audio directly
// without ever seeing the long-lived key. Falls back to "webspeech" if unset.
export default async function handler(req, res) {
  if (preflight(req, res)) return;
  cors(res);
  const { DEEPGRAM_API_KEY, DEEPGRAM_PROJECT_ID } = process.env;
  if (!DEEPGRAM_API_KEY || !DEEPGRAM_PROJECT_ID) {
    return res.status(200).json({ provider: "webspeech" });
  }
  try {
    const r = await fetch("https://api.deepgram.com/v1/projects/" + DEEPGRAM_PROJECT_ID + "/keys", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Token " + DEEPGRAM_API_KEY },
      body: JSON.stringify({ comment: "laetoliMeet ephemeral", scopes: ["usage:write"], time_to_live_in_seconds: 60 }),
    });
    const j = await r.json();
    if (!r.ok || !j.key) return res.status(200).json({ provider: "webspeech" });
    res.status(200).json({ provider: "deepgram", key: j.key, ttl: 60 });
  } catch (e) {
    res.status(200).json({ provider: "webspeech" });
  }
}
