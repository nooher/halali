import { cors, preflight, llmProvider, llmConfigured } from "./_lib.js";

// Public runtime config for the client. No secrets returned.
export default function handler(req, res) {
  if (preflight(req, res)) return;
  cors(res);
  res.status(200).json({
    hasKey: llmConfigured(),        // client uses /api when true (any provider)
    provider: llmProvider(),        // "openai" (self-hosted/open) | "anthropic" | "none"
    livekit: !!(process.env.LIVEKIT_URL && process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET),
    livekitUrl: process.env.LIVEKIT_URL || "",
    stt: process.env.DEEPGRAM_API_KEY ? "deepgram" : "webspeech",
    egress: !!(process.env.EGRESS_S3_BUCKET && process.env.EGRESS_S3_ACCESS_KEY && process.env.EGRESS_S3_SECRET),
  });
}
