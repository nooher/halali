import { EgressClient, EncodedFileType } from "livekit-server-sdk";
import { cors, preflight, body } from "./_lib.js";

// Start/stop server-side room recording via LiveKit Egress -> S3-compatible
// storage (AWS S3, Supabase Storage, MinIO, ...). Keys stay server-side.
const httpUrl = (u) => u.replace(/^wss:/, "https:").replace(/^ws:/, "http:");

export default async function handler(req, res) {
  if (preflight(req, res)) return;
  cors(res);
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET,
    EGRESS_S3_BUCKET, EGRESS_S3_REGION, EGRESS_S3_ACCESS_KEY, EGRESS_S3_SECRET, EGRESS_S3_ENDPOINT } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return res.status(503).json({ error: "LiveKit not configured." });
  if (!EGRESS_S3_BUCKET || !EGRESS_S3_ACCESS_KEY || !EGRESS_S3_SECRET) return res.status(503).json({ error: "Recording storage not configured." });

  const eg = new EgressClient(httpUrl(LIVEKIT_URL), LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
  try {
    const b = await body(req);
    if (b.action === "start") {
      const room = String(b.room || "").trim().toLowerCase();
      if (!room) return res.status(400).json({ error: "room required" });
      const filepath = "recordings/" + room + "-" + Date.now() + ".mp4";
      const s3 = {
        accessKey: EGRESS_S3_ACCESS_KEY, secret: EGRESS_S3_SECRET,
        region: EGRESS_S3_REGION || "us-east-1", bucket: EGRESS_S3_BUCKET,
      };
      if (EGRESS_S3_ENDPOINT) { s3.endpoint = EGRESS_S3_ENDPOINT; s3.forcePathStyle = true; }
      const info = await eg.startRoomCompositeEgress(room,
        { file: { fileType: EncodedFileType.MP4, filepath, s3 } }, { layout: "grid" });
      return res.status(200).json({ egressId: info.egressId, filepath });
    }
    if (b.action === "stop") {
      if (!b.egressId) return res.status(400).json({ error: "egressId required" });
      await eg.stopEgress(String(b.egressId));
      return res.status(200).json({ ok: true });
    }
    res.status(400).json({ error: "bad action" });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
