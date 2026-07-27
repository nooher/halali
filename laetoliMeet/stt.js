// Streaming speech-to-text with graceful fallback.
// Uses Deepgram (via a server-issued ephemeral key from /api/stt-token) when
// configured; otherwise the browser Web Speech API.
//
// createSTT({ lang, getStream, onInterim, onFinal }) -> { start(), stop() }
//   lang: "en" | "sw" | "zh"
//   getStream: async () => MediaStream   (audio source; reused, not stopped here)
//   onInterim(text), onFinal(text)

const WS_LOCALE = { en: "en-US", sw: "sw-TZ", zh: "zh-CN" };
const DG_LANG = { en: "en", sw: "sw", zh: "zh" };

function apiBase() {
  if (typeof window !== "undefined" && window.LAETOLI_API_BASE) return window.LAETOLI_API_BASE;
  if (location.protocol === "file:" || !location.host) return "http://localhost:3000";
  return location.origin;
}

export function createSTT({ lang, getStream, onInterim, onFinal }) {
  let stopped = false, ws = null, recorder = null, recog = null, keepAlive = null;

  async function start() {
    stopped = false;
    let cfg = { provider: "webspeech" };
    try {
      const r = await fetch(apiBase() + "/api/stt-token", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      cfg = await r.json();
    } catch (e) { /* fall back */ }
    if (cfg.provider === "deepgram" && cfg.key) {
      try { await startDeepgram(cfg.key); return; }
      catch (e) { /* fall back to web speech */ }
    }
    startWebSpeech();
  }

  async function startDeepgram(key) {
    const l = DG_LANG[lang] || "en";
    const url = "wss://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&punctuate=true&interim_results=true&language=" + l;
    ws = new WebSocket(url, ["token", key]);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = () => reject(new Error("dg-open"));
      setTimeout(() => reject(new Error("dg-timeout")), 6000);
    });
    if (stopped) { try { ws.close(); } catch (e) {} return; }

    const stream = await getStream();
    const mime = (window.MediaRecorder && MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) ? "audio/webm;codecs=opus" : "audio/webm";
    recorder = new MediaRecorder(stream, { mimeType: mime });
    recorder.ondataavailable = (e) => { if (e.data && e.data.size && ws && ws.readyState === 1) ws.send(e.data); };
    recorder.start(250);

    keepAlive = setInterval(() => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: "KeepAlive" })); }, 8000);

    ws.onmessage = (e) => {
      let d; try { d = JSON.parse(e.data); } catch (err) { return; }
      const alt = d.channel && d.channel.alternatives && d.channel.alternatives[0];
      if (!alt || !alt.transcript) return;
      if (d.is_final) onFinal(alt.transcript.trim());
      else onInterim(alt.transcript);
    };
    ws.onclose = () => { if (!stopped) { cleanupDeepgram(); startWebSpeech(); } };
  }

  function cleanupDeepgram() {
    if (keepAlive) clearInterval(keepAlive), (keepAlive = null);
    if (recorder && recorder.state !== "inactive") { try { recorder.stop(); } catch (e) {} }
    recorder = null;
    if (ws) { try { ws.close(); } catch (e) {} ws = null; }
  }

  function startWebSpeech() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { onInterim(""); return; }
    recog = new SR();
    recog.continuous = true; recog.interimResults = true; recog.lang = WS_LOCALE[lang] || "en-US";
    recog.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) { const t = res[0].transcript.trim(); if (t) onFinal(t); }
        else interim += res[0].transcript;
      }
      onInterim(interim);
    };
    recog.onend = () => { if (!stopped) { try { recog.start(); } catch (e) {} } };
    recog.onerror = () => {};
    try { recog.start(); } catch (e) {}
  }

  function stop() {
    stopped = true;
    cleanupDeepgram();
    if (recog) { try { recog.stop(); } catch (e) {} recog = null; }
  }

  return { start, stop };
}
