/* laetoliMeet — client engine (LiveKit media + streaming STT + Claude translate)
 * Stack: LiveKit (SFU/TURN) · Vercel functions (tokens + Claude) · Supabase (app data, optional)
 */
import { Room, RoomEvent, Track } from "https://esm.sh/livekit-client@2";
import { createSTT } from "./stt.js";

const LANG_NAMES = { en: "English", sw: "Swahili", zh: "Chinese (Mandarin)" };
const TTS_LOCALE = { en: "en-US", sw: "sw-KE", zh: "zh-CN" };
const $ = (id) => document.getElementById(id);
const store = { g: (k, d) => localStorage.getItem("lm." + k) ?? d, s: (k, v) => localStorage.setItem("lm." + k, v) };
const apiBase = () => (window.LAETOLI_API_BASE || (location.protocol === "file:" || !location.host ? "http://localhost:3000" : location.origin));

const S = {
  room: null, name: "", speak: "sw", hear: "sw",
  micOn: true, camOn: true, captionsOn: true, sharing: false,
  serverKey: false, joined: false,
  egressAvailable: false, recording: false, egressId: null,
  transcript: [],     // { speaker, text, lang } — full meeting record
  tiles: new Map(),   // identity -> { el, video, cap, nameEl, muteEl }
  audioEls: new Map(),// trackSid -> HTMLAudioElement
  stt: null, lkRoom: null,
};

// ---------- helpers ----------
function toast(m, ms = 3200) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), ms); }
const initials = (n) => (n || "?").trim().slice(0, 1).toUpperCase();

// ---------- config ----------
async function loadConfig() {
  try {
    const r = await fetch(apiBase() + "/api/status", { cache: "no-store" });
    const j = await r.json();
    S.serverKey = !!j.hasKey;
    S.egressAvailable = !!j.egress;
  } catch (e) { S.serverKey = false; }
}

// ---------- translation ----------
async function translate(text, src, tgt) {
  if (src === tgt) return text;
  if (S.serverKey) {
    const r = await fetch(apiBase() + "/api/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, src, tgt }) });
    const j = await r.json();
    if (!r.ok) throw new Error("api:" + (j.error || r.status));
    return j.text;
  }
  const key = store.g("key", "");
  if (!key) throw new Error("no-key");
  const sys = "You are a real-time speech translation engine. Translate from " + LANG_NAMES[src] + " to " + LANG_NAMES[tgt] +
    ". Output ONLY the translation — no quotes or notes. Natural, conversational phrasing.";
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify({ model: store.g("model", "claude-haiku-4-5"), max_tokens: 400, system: sys, messages: [{ role: "user", content: text }] }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("api:" + ((j.error && j.error.message) || r.status));
  const b = (j.content || []).find((x) => x.type === "text");
  return b ? b.text.trim() : "";
}

function speak(text, lang) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === TTS_LOCALE[lang]) || voices.find((x) => x.lang && x.lang.slice(0, 2) === lang);
  if (v) u.voice = v; u.lang = v ? v.lang : TTS_LOCALE[lang];
  speechSynthesis.speak(u);
}
if ("speechSynthesis" in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }

// ---------- tiles ----------
function refreshGrid() { $("grid").classList.toggle("n1", S.tiles.size === 0); }
function showCap(identity, text, who) {
  const el = identity === "self" ? $("cap-self") : (S.tiles.get(identity) && S.tiles.get(identity).cap);
  if (!el) return;
  el.innerHTML = ""; el.appendChild(document.createTextNode(text));
  if (who) { const s = document.createElement("span"); s.className = "who"; s.textContent = who; el.appendChild(s); }
  el.classList.add("show");
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 7000);
}
function createTile(participant) {
  if (S.tiles.has(participant.identity)) return S.tiles.get(participant.identity);
  const el = document.createElement("div");
  el.className = "tile";
  el.id = "tile-" + participant.identity;
  el.innerHTML = '<video playsinline autoplay></video><div class="avatar"><span></span></div>' +
    '<div class="name"><span class="nm"></span> <span class="mstate"></span></div><div class="cap"></div>';
  const nm = participant.name || participant.identity;
  el.querySelector(".avatar span").textContent = initials(nm);
  el.querySelector(".nm").textContent = nm;
  $("grid").appendChild(el);
  const entry = { el, video: el.querySelector("video"), cap: el.querySelector(".cap"), nameEl: el.querySelector(".nm"), muteEl: el.querySelector(".mstate") };
  S.tiles.set(participant.identity, entry);
  refreshGrid(); renderPeople();
  return entry;
}
function removeTile(identity) {
  const t = S.tiles.get(identity);
  if (t) { t.el.remove(); S.tiles.delete(identity); refreshGrid(); renderPeople(); }
}

// ---------- LiveKit ----------
async function join() {
  S.name = ($("nameInput").value || "Mgeni").trim();
  const room = ($("roomInput").value || "").trim().toLowerCase().replace(/\s+/g, "-");
  S.speak = $("speakLang").value; S.hear = $("hearLang").value;
  if (!S.name) return toast("Weka jina lako.");
  if (!room) return toast("Weka jina la chumba.");
  if (!S.serverKey && !store.g("key", "")) { openSettings(); return toast("Weka Claude API key (au washa server key)."); }
  S.room = room;
  store.s("name", S.name); store.s("speak", S.speak); store.s("hear", S.hear);

  let tok;
  try {
    const r = await fetch(apiBase() + "/api/livekit-token", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ room, name: S.name }) });
    tok = await r.json();
    if (!r.ok) throw new Error(tok.error || r.status);
  } catch (e) { return toast("LiveKit haijawekwa kwenye server (" + e.message + ")."); }

  const lk = new Room({ adaptiveStream: true, dynacast: true });
  S.lkRoom = lk;
  wireRoom(lk);
  try {
    await lk.connect(tok.url, tok.token);
  } catch (e) { return toast("Imeshindwa kuunganisha LiveKit: " + e.message); }

  // enter room UI
  $("lobby").style.display = "none";
  $("room").classList.add("active");
  $("roomCode").textContent = room;
  $("connDot").classList.add("on");
  $("selfName").textContent = S.name + " (wewe)";
  $("selfInitial").textContent = initials(S.name);
  S.joined = true;
  if (S.egressAvailable) $("cRecord").style.display = "";
  updateControls();

  try {
    await lk.localParticipant.setMicrophoneEnabled(S.micOn);
    await lk.localParticipant.setCameraEnabled(S.camOn);
  } catch (e) {}

  // existing participants
  lk.remoteParticipants.forEach((p) => createTile(p));
  renderPeople();
  if (S.captionsOn && S.micOn) startStt();
}

function wireRoom(lk) {
  lk.on(RoomEvent.LocalTrackPublished, (pub) => {
    if (pub.source === Track.Source.Camera && pub.videoTrack) { pub.videoTrack.attach($("selfVideo")); $("tile-self").classList.remove("camoff"); }
    if (pub.source === Track.Source.ScreenShare && pub.videoTrack) pub.videoTrack.attach($("selfVideo"));
  });
  lk.on(RoomEvent.LocalTrackUnpublished, (pub) => {
    if (pub.source === Track.Source.Camera) $("tile-self").classList.add("camoff");
  });
  lk.on(RoomEvent.ParticipantConnected, (p) => createTile(p));
  lk.on(RoomEvent.ParticipantDisconnected, (p) => removeTile(p.identity));
  lk.on(RoomEvent.TrackSubscribed, (track, pub, participant) => {
    if (track.kind === Track.Kind.Video) {
      const t = createTile(participant); track.attach(t.video); t.el.classList.remove("camoff");
    } else if (track.kind === Track.Kind.Audio) {
      const el = track.attach(); el.style.display = "none"; document.body.appendChild(el); S.audioEls.set(track.sid, el);
    }
  });
  lk.on(RoomEvent.TrackUnsubscribed, (track, pub, participant) => {
    if (track.kind === Track.Kind.Video) { const t = S.tiles.get(participant.identity); if (t) t.el.classList.add("camoff"); }
    track.detach().forEach((el) => el.remove()); S.audioEls.delete(track.sid);
  });
  lk.on(RoomEvent.TrackMuted, (pub, participant) => setMuteUi(participant.identity, pub, true));
  lk.on(RoomEvent.TrackUnmuted, (pub, participant) => setMuteUi(participant.identity, pub, false));
  lk.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
    const active = new Set(speakers.map((p) => p.identity));
    $("tile-self").classList.toggle("speaking", active.has(lk.localParticipant.identity));
    for (const [id, t] of S.tiles) t.el.classList.toggle("speaking", active.has(id));
  });
  lk.on(RoomEvent.DataReceived, (payload, participant) => {
    let msg; try { msg = JSON.parse(new TextDecoder().decode(payload)); } catch (e) { return; }
    if (msg.t === "cap") onRemoteCaption(participant.identity, msg.text, msg.lang);
    else if (msg.t === "chat") addChat("them", msg.name, msg.text);
    else if (msg.t === "rec") setRecBadge(!!msg.on);
  });
  lk.on(RoomEvent.Disconnected, () => { $("connDot").classList.remove("on"); });
}

function setMuteUi(identity, pub, muted) {
  if (pub.kind === Track.Kind.Audio) { const t = S.tiles.get(identity); if (t) t.muteEl.textContent = muted ? "🔇" : ""; }
  if (pub.source === Track.Source.Camera) { const t = S.tiles.get(identity); if (t) t.el.classList.toggle("camoff", muted); }
  renderPeople();
}

function publishData(obj) {
  if (!S.lkRoom) return;
  try { S.lkRoom.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(obj)), { reliable: true }); } catch (e) {}
}

// ---------- STT + captions ----------
function startStt() {
  if (S.stt) return;
  S.stt = createSTT({
    lang: S.speak,
    getStream: async () => {
      const pub = S.lkRoom.localParticipant.getTrackPublication(Track.Source.Microphone);
      const mst = pub && (pub.audioTrack ? pub.audioTrack.mediaStreamTrack : (pub.track && pub.track.mediaStreamTrack));
      if (mst) return new MediaStream([mst]);
      return (await navigator.mediaDevices.getUserMedia({ audio: true }));
    },
    onInterim: (t) => { if (t) { showCap("self", t, LANG_NAMES[S.speak]); } },
    onFinal: (t) => onMyUtterance(t),
  });
  S.stt.start();
}
function stopStt() { if (S.stt) { S.stt.stop(); S.stt = null; } }
function syncStt() { (S.joined && S.captionsOn && S.micOn) ? startStt() : stopStt(); }

function onMyUtterance(text) {
  if (!text) return;
  S.transcript.push({ speaker: S.name, text, lang: S.speak });
  showCap("self", text, LANG_NAMES[S.speak]);
  publishData({ t: "cap", text, lang: S.speak });
}
async function onRemoteCaption(identity, text, lang) {
  if (!S.captionsOn) return;
  createTile({ identity, name: identity }); // ensure tile
  const speaker = (S.tiles.get(identity) && S.tiles.get(identity).nameEl.textContent) || identity;
  S.transcript.push({ speaker, text, lang });
  showCap(identity, "…", LANG_NAMES[lang]);
  try {
    const out = await translate(text, lang, S.hear);
    showCap(identity, out, LANG_NAMES[lang] + " → " + LANG_NAMES[S.hear]);
    speak(out, S.hear);
  } catch (e) { showCap(identity, text, e.message === "no-key" ? "weka API key ⚙︎" : "(tafsiri imeshindwa)"); }
}

// ---------- people & chat ----------
function renderPeople() {
  const wrap = $("panel-people"); if (!wrap) return; wrap.innerHTML = "";
  const rows = [{ name: S.name + " (wewe)", speak: S.speak }];
  for (const [id, t] of S.tiles) rows.push({ name: t.nameEl.textContent, speak: "" });
  rows.forEach((r) => {
    const div = document.createElement("div"); div.className = "plist-item";
    div.innerHTML = '<div class="pav"></div><div class="pn"></div><div class="pi"></div>';
    div.querySelector(".pav").textContent = initials(r.name);
    div.querySelector(".pn").textContent = r.name;
    div.querySelector(".pi").textContent = LANG_NAMES[r.speak] || "";
    wrap.appendChild(div);
  });
  $("cPeople").setAttribute("data-badge", String(rows.length)); $("cPeople").classList.add("badge");
}
function addChat(kind, name, text) {
  const box = $("chatMsgs");
  const div = document.createElement("div"); div.className = "chat-msg " + (kind === "me" ? "me" : "");
  div.innerHTML = '<div class="cwho"></div><div class="ctext"></div>';
  div.querySelector(".cwho").textContent = kind === "me" ? "Wewe" : name;
  div.querySelector(".ctext").textContent = text;
  box.appendChild(div); box.scrollTop = box.scrollHeight;
}
function sendChat() {
  const t = $("chatInput").value.trim(); if (!t) return;
  publishData({ t: "chat", name: S.name, text: t }); addChat("me", S.name, t); $("chatInput").value = "";
}

// ---------- controls ----------
function updateControls() {
  $("cMic").classList.toggle("active", S.micOn); $("cMic").classList.toggle("off", !S.micOn); $("cMic").textContent = S.micOn ? "🎙️" : "🔇";
  $("cCam").classList.toggle("active", S.camOn); $("cCam").classList.toggle("off", !S.camOn);
  $("cCaptions").classList.toggle("active", S.captionsOn);
  $("cScreen").classList.toggle("active", S.sharing);
  $("selfMute").textContent = S.micOn ? "" : "🔇";
  $("tile-self").classList.toggle("camoff", !S.camOn);
}
async function toggleMic() { S.micOn = !S.micOn; try { await S.lkRoom.localParticipant.setMicrophoneEnabled(S.micOn); } catch (e) {} updateControls(); syncStt(); }
async function toggleCam() { S.camOn = !S.camOn; try { await S.lkRoom.localParticipant.setCameraEnabled(S.camOn); } catch (e) {} updateControls(); }
function toggleCaptions() { S.captionsOn = !S.captionsOn; updateControls(); syncStt(); if (!S.captionsOn) speechSynthesis.cancel(); }
async function toggleScreen() {
  S.sharing = !S.sharing;
  try { await S.lkRoom.localParticipant.setScreenShareEnabled(S.sharing); }
  catch (e) { S.sharing = !S.sharing; }
  updateControls();
}
function transcriptText() {
  return S.transcript.map((e) => e.speaker + " [" + (LANG_NAMES[e.lang] || e.lang) + "]: " + e.text).join("\n");
}
function saveTranscript() {
  if (!S.transcript.length) return false;
  try { localStorage.setItem("lm.meetingTranscript", transcriptText()); localStorage.setItem("lm.meetingRoom", S.room || ""); } catch (e) {}
  return true;
}
function openNotes() {
  if (!saveTranscript()) return toast("Hakuna maandishi bado — washa manukuu (💬) na ongeeni.");
  window.open("scribe.html?from=meeting", "_blank");
}

function setRecBadge(on) { $("recBadge").classList.toggle("on", on); }
async function toggleRecord() {
  const action = S.recording ? "stop" : "start";
  $("cRecord").disabled = true;
  try {
    const r = await fetch(apiBase() + "/api/recording", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(action === "start" ? { action, room: S.room } : { action, egressId: S.egressId }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || r.status);
    if (action === "start") { S.recording = true; S.egressId = j.egressId; toast("Inarekodi mkutano…"); }
    else { S.recording = false; S.egressId = null; toast("Rekodi imesimamishwa."); }
    setRecBadge(S.recording);
    $("cRecord").classList.toggle("rec", S.recording);
    publishData({ t: "rec", on: S.recording });
  } catch (e) { toast("Recording: " + e.message); }
  finally { $("cRecord").disabled = false; }
}

function leave() {
  if (S.recording && S.egressId) { fetch(apiBase() + "/api/recording", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "stop", egressId: S.egressId }) }).catch(() => {}); }
  saveTranscript();
  stopStt();
  if (S.lkRoom) { try { S.lkRoom.disconnect(); } catch (e) {} }
  location.href = location.pathname;
}

function toggleSidebar(tab) {
  const sb = $("sidebar");
  if (sb.classList.contains("open") && sb.dataset.tab === tab) { sb.classList.remove("open"); return; }
  sb.classList.add("open"); sb.dataset.tab = tab;
  document.querySelectorAll(".sidebar-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $("panel-people").style.display = tab === "people" ? "block" : "none";
  $("panel-chat").style.display = tab === "chat" ? "flex" : "none";
  $("chatInputWrap").style.display = tab === "chat" ? "flex" : "none";
}

// ---------- settings ----------
function openSettings() { $("apiKey").value = store.g("key", ""); $("model").value = store.g("model", "claude-haiku-4-5"); $("overlay").classList.add("open"); }
function saveSettings() { store.s("key", $("apiKey").value.trim()); store.s("model", $("model").value); $("overlay").classList.remove("open"); toast("Imehifadhiwa ✓"); }

// ---------- lobby preview ----------
async function initPreview() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    $("previewVideo").srcObject = stream; $("previewNoc").style.display = "none";
    S._preview = stream;
  } catch (e) { $("previewNoc").textContent = "Kamera/maikrofoni haipatikani"; }
}
function stopPreview() { if (S._preview) { S._preview.getTracks().forEach((t) => t.stop()); S._preview = null; } }

// ---------- wire ----------
function bind() {
  $("nameInput").value = store.g("name", "");
  $("speakLang").value = store.g("speak", "sw");
  $("hearLang").value = store.g("hear", "sw");
  const params = new URLSearchParams(location.search);
  if (params.get("room")) $("roomInput").value = params.get("room");

  $("genRoom").onclick = () => {
    const words = ["simba", "twiga", "ndovu", "chui", "nyati", "duma", "kifaru", "pundamilia"];
    $("roomInput").value = words[Math.floor((Date.now() / 1000) % words.length)] + "-" + Math.random().toString(36).slice(2, 6);
  };
  $("joinBtn").onclick = () => { stopPreview(); join(); };
  $("btnLobbySettings").onclick = openSettings;
  $("preMic").onclick = () => { S.micOn = !S.micOn; $("preMic").classList.toggle("off", !S.micOn); $("preMic").textContent = S.micOn ? "🎙️" : "🔇"; };
  $("preCam").onclick = () => {
    S.camOn = !S.camOn; $("preCam").classList.toggle("off", !S.camOn);
    if (S._preview) S._preview.getVideoTracks().forEach((t) => (t.enabled = S.camOn));
  };

  $("cMic").onclick = toggleMic; $("cCam").onclick = toggleCam; $("cScreen").onclick = toggleScreen;
  $("cCaptions").onclick = toggleCaptions;
  $("cRecord").onclick = toggleRecord;
  $("cPeople").onclick = () => toggleSidebar("people"); $("cChat").onclick = () => toggleSidebar("chat");
  $("cNotes").onclick = openNotes;
  $("cLeave").onclick = leave;
  document.querySelectorAll(".sidebar-tabs button").forEach((b) => (b.onclick = () => toggleSidebar(b.dataset.tab)));
  $("chatSend").onclick = sendChat;
  $("chatInput").addEventListener("keydown", (e) => { if (e.key === "Enter") sendChat(); });
  $("copyInvite").onclick = () => {
    const link = location.origin + location.pathname + "?room=" + encodeURIComponent(S.room);
    navigator.clipboard.writeText(link).then(() => toast("Kiungo kimenakiliwa ✓"), () => toast(link));
  };
  $("saveSettings").onclick = saveSettings;
  $("overlay").onclick = (e) => { if (e.target === $("overlay")) $("overlay").classList.remove("open"); };

  loadConfig().then(() => { if (!S.serverKey && !store.g("key", "")) setTimeout(openSettings, 600); });
  initPreview();
}

bind();
