import { AccessToken } from "livekit-server-sdk";
import { cors, preflight, body } from "./_lib.js";

// Mint a short-lived LiveKit access token for a room. Keys stay server-side.
export default async function handler(req, res) {
  if (preflight(req, res)) return;
  cors(res);
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    return res.status(503).json({ error: "LiveKit not configured on the server." });
  }
  try {
    const b = await body(req);
    const room = String(b.room || "").trim().toLowerCase().replace(/\s+/g, "-").slice(0, 64);
    const name = String(b.name || "Mgeni").slice(0, 40);
    if (!room) return res.status(400).json({ error: "room required" });

    const identity = name.replace(/[^\w\- ]/g, "") + "#" + Math.random().toString(36).slice(2, 8);
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: "2h" });
    at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true, canPublishData: true });
    const token = await at.toJwt();
    res.status(200).json({ token, url: LIVEKIT_URL, identity });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
}
