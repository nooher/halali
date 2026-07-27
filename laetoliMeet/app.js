/* laetoliMeet — client engine
 * Mesh WebRTC video meeting with live translated captions.
 * Signaling over WebSocket (see server/server.js).
 */
(function () {
  "use strict";

  const LANG_NAMES = { en: "English", sw: "Swahili", zh: "Chinese (Mandarin)" };
  const STT_LOCALE = { en: "en-US", sw: "sw-TZ", zh: "zh-CN" };
  const TTS_LOCALE = { en: "en-US", sw: "sw-KE", zh: "zh-CN" };
  // Default ICE: Google STUN + free OpenRelay/Metered TURN (same as Kasuku).
  // Overridden at runtime by /api/status (operator-configured TURN via env).
  const DEFAULT_ICE = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" },
  ];

  const $ = (id) => document.getElementById(id);

  // ---------- persisted settings ----------
  const store = {
    g(k, d) { return localStorage.getItem("lm." + k) ?? d; },
    s(k, v) { localStorage.setItem("lm." + k, v); },
  };

  // ---------- state ----------
  const S = {
    ws: null, myId: null, room: null, name: "",
    speak: "sw", hear: "sw",
    localStream: null, screenStream: null,
    micOn: true, camOn: true, captionsOn: true, sharing: false,
    peers: new Map(),   // id -> { pc, name, langs, state, tile, video, senders }
    roster: {},         // id -> { name, langs, state } (known before pc exists)
    recognition: null, joined: false, serverKey: false, ice: DEFAULT_ICE,
  };

  // ---------- helpers ----------
  function toast(m, ms = 3000) {
    const t = $("toast"); t.textContent = m; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), ms);
  }
  const initials = (n) => (n || "?").trim().slice(0, 1).toUpperCase();
  function wsSend(obj) { if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify(obj)); }

  function defaultServer() {
    if (location.protocol === "file:" || !location.host) return "ws://localhost:8080";
    return (location.protocol === "https:" ? "wss://" : "ws://") + location.host;
  }
  // http(s) origin for /api/* calls, derived from the signaling URL or the page
  function apiBase() {
    const ws = store.g("server", "");
    if (ws) return ws.replace(/^ws/, "http").replace(/\/+$/, "");
    if (location.protocol === "file:" || !location.host) return "http://localhost:8080";
    return location.origin;
  }
  async function checkServerKey() {
    try {
      const r = await fetch(apiBase() + "/api/status", { cache: "no-store" });
      const j = await r.json();
      S.serverKey = !!j.hasKey;
      if (Array.isArray(j.iceServers) && j.iceServers.length) S.ice = j.iceServers;
    } catch (e) { S.serverKey = false; }
  }

  // ---------- translation (Claude, direct or via server proxy) ----------
  async function translate(text, src, tgt) {
    if (src === tgt) return text;
    if (S.serverKey) {
      const r = await fetch(apiBase() + "/api/translate", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, src, tgt }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error("api:" + (j.error || r.status));
      return j.text;
    }
    const key = store.g("key", "");
    if (!key) throw new Error("no-key");
    const sys = "You are a real-time speech translation engine. Translate from " +
      LANG_NAMES[src] + " to " + LANG_NAMES[tgt] +
      ". Output ONLY the translation — no quotes or notes. Natural, conversational phrasing.";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json", "x-api-key": key,
        "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({ model: store.g("model", "claude-haiku-4-5"), max_tokens: 400, system: sys,
        messages: [{ role: "user", content: text }] }),
    });
    if (!res.ok) {
      let d = res.status; try { const j = await res.json(); d = (j.error && j.error.message) || d; } catch (e) {}
      throw new Error("api:" + d);
    }
    const data = await res.json();
    const b = (data.content || []).find((x) => x.type === "text");
    return b ? b.text.trim() : "";
  }

  function speak(text, lang) {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang === TTS_LOCALE[lang]) ||
      voices.find((x) => x.lang && x.lang.slice(0, 2) === lang);
    if (v) u.voice = v; u.lang = v ? v.lang : TTS_LOCALE[lang];
    speechSynthesis.speak(u);
  }
  if ("speechSynthesis" in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }

  // ---------- captions ----------
  function showCaption(id, text, who) {
    const el = id === "self" ? $("cap-self") : (S.peers.get(id) && S.peers.get(id).cap);
    if (!el) return;
    el.innerHTML = "";
    el.appendChild(document.createTextNode(text));
    if (who) { const s = document.createElement("span"); s.className = "who"; s.textContent = who; el.appendChild(s); }
    el.classList.add("show");
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 7000);
  }
  function flashSpeaking(tile) {
    if (!tile) return;
    tile.classList.add("speaking");
    clearTimeout(tile._sp); tile._sp = setTimeout(() => tile.classList.remove("speaking"), 1500);
  }

  // ---------- media ----------
  async function ensureMedia() {
    if (S.localStream) return S.localStream;
    try {
      S.localStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
    } catch (e) {
      toast("Imeshindwa kufungua kamera/maikrofoni — utaendelea kama mtazamaji.");
      S.localStream = new MediaStream();
    }
    return S.localStream;
  }
  function applyTrackStates() {
    if (!S.localStream) return;
    S.localStream.getAudioTracks().forEach((t) => (t.enabled = S.micOn));
    S.localStream.getVideoTracks().forEach((t) => (t.enabled = S.camOn));
  }

  // ---------- grid ----------
  function refreshGridClass() {
    const n = 1 + S.peers.size;
    $("grid").classList.toggle("n1", n === 1);
  }
  function makeTile(id, name) {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.id = "tile-" + id;
    tile.innerHTML =
      '<video playsinline autoplay></video>' +
      '<div class="avatar"><span></span></div>' +
      '<div class="name"><span class="nm"></span> <span class="mstate"></span></div>' +
      '<div class="cap"></div>';
    tile.querySelector(".avatar span").textContent = initials(name);
    tile.querySelector(".nm").textContent = name;
    $("grid").appendChild(tile);
    return tile;
  }

  // ---------- peer connections ----------
  function createPeer(id, info, initiator) {
    const pc = new RTCPeerConnection({ iceServers: S.ice });
    const tile = makeTile(id, info.name);
    const video = tile.querySelector("video");
    const entry = { pc, name: info.name, langs: info.langs || { speak: "en", hear: "en" }, state: info.state || {}, tile, video, cap: tile.querySelector(".cap") };
    S.peers.set(id, entry);
    refreshGridClass();
    applyRemoteState(id);

    if (S.localStream) S.localStream.getTracks().forEach((t) => pc.addTrack(t, S.localStream));

    pc.ontrack = (ev) => { video.srcObject = ev.streams[0]; attachAnalyser(id, ev.streams[0]); };
    pc.onicecandidate = (ev) => { if (ev.candidate) wsSend({ type: "signal", to: id, data: { candidate: ev.candidate } }); };
    pc.onconnectionstatechange = () => {
      if (["failed", "closed", "disconnected"].includes(pc.connectionState)) {
        // let peer-left handle removal; nothing else needed
      }
    };

    if (initiator) {
      pc.createOffer().then((offer) => pc.setLocalDescription(offer))
        .then(() => wsSend({ type: "signal", to: id, data: { sdp: pc.localDescription } }));
    }
    return entry;
  }

  async function handleSignal(from, data) {
    let entry = S.peers.get(from);
    if (!entry) {
      // an offer arrived from a peer we haven't set up yet (we are the callee)
      entry = createPeer(from, { name: (S.roster[from] && S.roster[from].name) || "Mgeni", langs: S.roster[from] && S.roster[from].langs, state: S.roster[from] && S.roster[from].state }, false);
    }
    const pc = entry.pc;
    if (data.sdp) {
      await pc.setRemoteDescription(data.sdp);
      if (data.sdp.type === "offer") {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        wsSend({ type: "signal", to: from, data: { sdp: pc.localDescription } });
      }
    } else if (data.candidate) {
      try { await pc.addIceCandidate(data.candidate); } catch (e) {}
    }
  }

  function removePeer(id) {
    const e = S.peers.get(id);
    if (!e) return;
    try { e.pc.close(); } catch (err) {}
    e.tile.remove();
    S.peers.delete(id);
    delete S.roster[id];
    refreshGridClass();
    renderPeople();
  }

  function applyRemoteState(id) {
    const e = S.peers.get(id); if (!e) return;
    e.tile.classList.toggle("camoff", !!(e.state && e.state.camoff));
    e.tile.querySelector(".mstate").textContent = e.state && e.state.muted ? "🔇" : "";
  }

  // ---------- active-speaker (audio level) ----------
  let audioCtx = null;
  const analysers = new Map(); // id -> {analyser, data}
  function attachAnalyser(id, stream) {
    if (!stream.getAudioTracks().length) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const src = audioCtx.createMediaStreamSource(stream);
      const an = audioCtx.createAnalyser(); an.fftSize = 512;
      src.connect(an);
      analysers.set(id, { analyser: an, data: new Uint8Array(an.frequencyBinCount) });
    } catch (e) {}
  }
  function speakerLoop() {
    for (const [id, a] of analysers) {
      a.analyser.getByteFrequencyData(a.data);
      let sum = 0; for (let i = 0; i < a.data.length; i++) sum += a.data[i];
      const level = sum / a.data.length;
      const tile = id === "self" ? $("tile-self") : (S.peers.get(id) && S.peers.get(id).tile);
      if (tile) tile.classList.toggle("speaking", level > 18);
    }
    requestAnimationFrame(speakerLoop);
  }

  // ---------- speech recognition (local mic → captions) ----------
  function sttActive() { return S.joined && S.captionsOn && S.micOn; }
  function startStt() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (S.recognition) return;
    const r = new SR();
    r.continuous = true; r.interimResults = true; r.lang = STT_LOCALE[S.speak];
    r.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) { const t = res[0].transcript.trim(); if (t) onMyUtterance(t); }
        else interim += res[0].transcript;
      }
      if (interim) { showCaption("self", interim, LANG_NAMES[S.speak]); flashSpeaking($("tile-self")); }
    };
    r.onend = () => { if (sttActive()) { try { r.start(); } catch (e) {} } };
    r.onerror = () => {};
    S.recognition = r;
    try { r.start(); } catch (e) {}
  }
  function stopStt() { if (S.recognition) { try { S.recognition.stop(); } catch (e) {} S.recognition = null; } }
  function syncStt() { sttActive() ? startStt() : stopStt(); }

  function onMyUtterance(text) {
    showCaption("self", text, LANG_NAMES[S.speak]);
    wsSend({ type: "caption", text, lang: S.speak });
  }

  async function onRemoteCaption(from, text, lang) {
    if (!S.captionsOn) return;
    const e = S.peers.get(from); if (!e) return;
    flashSpeaking(e.tile);
    showCaption(from, "…", LANG_NAMES[lang]);
    try {
      const out = await translate(text, lang, S.hear);
      showCaption(from, out, LANG_NAMES[lang] + " → " + LANG_NAMES[S.hear]);
      speak(out, S.hear);
    } catch (err) {
      showCaption(from, text, err.message === "no-key" ? "weka API key ⚙︎" : "(tafsiri imeshindwa)");
    }
  }

  // ---------- signaling / room ----------
  function connect() {
    return new Promise((resolve, reject) => {
      const url = store.g("server", "") || defaultServer();
      let ws;
      try { ws = new WebSocket(url); } catch (e) { return reject(e); }
      S.ws = ws;
      ws.onopen = () => { $("connDot").classList.add("on"); resolve(); };
      ws.onclose = () => { $("connDot").classList.remove("on"); };
      ws.onerror = () => { reject(new Error("ws")); };
      ws.onmessage = (ev) => {
        let msg; try { msg = JSON.parse(ev.data); } catch (e) { return; }
        onSignalMsg(msg);
      };
    });
  }

  function onSignalMsg(msg) {
    switch (msg.type) {
      case "welcome":
        S.myId = msg.id;
        S.roster = {};
        (msg.peers || []).forEach((p) => { S.roster[p.id] = p; createPeer(p.id, p, true); });
        renderPeople();
        break;
      case "peer-joined":
        S.roster[msg.peer.id] = msg.peer;   // wait for their offer
        renderPeople();
        break;
      case "signal":
        handleSignal(msg.from, msg.data);
        break;
      case "peer-left":
        removePeer(msg.id);
        break;
      case "caption":
        onRemoteCaption(msg.from, msg.text, msg.lang);
        break;
      case "chat":
        addChat(msg.from === S.myId ? "me" : "them", msg.name, msg.text);
        break;
      case "state": {
        const e = S.peers.get(msg.from);
        if (e) { e.state = { muted: msg.muted, camoff: msg.camoff }; applyRemoteState(msg.from); renderPeople(); }
        break;
      }
    }
  }

  async function join() {
    S.name = ($("nameInput").value || "Mgeni").trim();
    S.room = ($("roomInput").value || "").trim().toLowerCase().replace(/\s+/g, "-");
    S.speak = $("speakLang").value; S.hear = $("hearLang").value;
    if (!S.name) { toast("Weka jina lako."); return; }
    if (!S.room) { toast("Weka jina la chumba."); return; }
    if (!S.serverKey && !store.g("key", "")) { openSettings(); toast("Weka Claude API key kwanza (au washa server key)."); return; }

    store.s("name", S.name); store.s("speak", S.speak); store.s("hear", S.hear);
    await ensureMedia();
    applyTrackStates();

    // wire self tile
    $("selfVideo").srcObject = S.localStream;
    $("selfName").textContent = S.name + " (wewe)";
    $("selfInitial").textContent = initials(S.name);
    $("tile-self").classList.toggle("camoff", !S.camOn);
    if (S.localStream) attachAnalyser("self", S.localStream);

    try { await connect(); } catch (e) { toast("Imeshindwa kuunganisha na server. Angalia mipangilio ⚙︎"); return; }

    S.joined = true;
    $("lobby").style.display = "none";
    $("room").classList.add("active");
    $("roomCode").textContent = S.room;
    updateControls();
    renderPeople();

    wsSend({ type: "join", room: S.room, name: S.name, langs: { speak: S.speak, hear: S.hear } });
    requestAnimationFrame(speakerLoop);
    syncStt();
  }

  function leave() {
    stopStt();
    for (const id of [...S.peers.keys()]) removePeer(id);
    if (S.ws) { try { S.ws.close(); } catch (e) {} }
    if (S.localStream) S.localStream.getTracks().forEach((t) => t.stop());
    if (S.screenStream) S.screenStream.getTracks().forEach((t) => t.stop());
    location.href = location.pathname;
  }

  // ---------- people & chat ----------
  function renderPeople() {
    const wrap = $("panel-people"); wrap.innerHTML = "";
    const rows = [{ id: "self", name: S.name + " (wewe)", langs: { speak: S.speak, hear: S.hear }, state: { muted: !S.micOn, camoff: !S.camOn } }];
    for (const [id, e] of S.peers) rows.push({ id, name: e.name, langs: e.langs, state: e.state });
    rows.forEach((r) => {
      const div = document.createElement("div");
      div.className = "plist-item";
      div.innerHTML = '<div class="pav"></div><div class="pn"></div><div class="pi"></div>';
      div.querySelector(".pav").textContent = initials(r.name);
      div.querySelector(".pn").textContent = r.name;
      div.querySelector(".pi").textContent = (r.state && r.state.muted ? "🔇 " : "") + (LANG_NAMES[r.langs.speak] || "");
      wrap.appendChild(div);
    });
    $("cPeople").setAttribute("data-badge", String(rows.length));
    $("cPeople").classList.add("badge");
  }

  function addChat(kind, name, text) {
    const box = $("chatMsgs");
    const div = document.createElement("div");
    div.className = "chat-msg " + (kind === "me" ? "me" : "");
    div.innerHTML = '<div class="cwho"></div><div class="ctext"></div>';
    div.querySelector(".cwho").textContent = kind === "me" ? "Wewe" : name;
    div.querySelector(".ctext").textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }
  function sendChat() {
    const t = $("chatInput").value.trim(); if (!t) return;
    wsSend({ type: "chat", text: t });
    addChat("me", S.name, t);
    $("chatInput").value = "";
  }

  // ---------- controls ----------
  function updateControls() {
    $("cMic").classList.toggle("active", S.micOn);
    $("cMic").classList.toggle("off", !S.micOn);
    $("cMic").textContent = S.micOn ? "🎙️" : "🔇";
    $("cCam").classList.toggle("active", S.camOn);
    $("cCam").classList.toggle("off", !S.camOn);
    $("cCaptions").classList.toggle("active", S.captionsOn);
    $("cScreen").classList.toggle("active", S.sharing);
    $("selfMute").textContent = S.micOn ? "" : "🔇";
    $("tile-self").classList.toggle("camoff", !S.camOn);
  }
  function broadcastState() { wsSend({ type: "state", muted: !S.micOn, camoff: !S.camOn }); }

  function toggleMic() { S.micOn = !S.micOn; applyTrackStates(); updateControls(); broadcastState(); renderPeople(); syncStt(); }
  function toggleCam() { S.camOn = !S.camOn; applyTrackStates(); updateControls(); broadcastState(); renderPeople(); }
  function toggleCaptions() { S.captionsOn = !S.captionsOn; updateControls(); syncStt(); if (!S.captionsOn) speechSynthesis.cancel(); }

  async function toggleScreen() {
    if (S.sharing) { stopScreen(); return; }
    try {
      S.screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = S.screenStream.getVideoTracks()[0];
      replaceVideoTrack(track);
      $("selfVideo").srcObject = S.screenStream;
      $("tile-self").classList.remove("camoff");
      S.sharing = true; updateControls();
      track.onended = () => stopScreen();
    } catch (e) { /* user cancelled */ }
  }
  function stopScreen() {
    if (S.screenStream) { S.screenStream.getTracks().forEach((t) => t.stop()); S.screenStream = null; }
    const camTrack = S.localStream && S.localStream.getVideoTracks()[0];
    replaceVideoTrack(camTrack || null);
    $("selfVideo").srcObject = S.localStream;
    S.sharing = false; updateControls();
  }
  function replaceVideoTrack(track) {
    for (const [, e] of S.peers) {
      const sender = e.pc.getSenders().find((s) => s.track && s.track.kind === "video");
      if (sender) sender.replaceTrack(track);
    }
  }

  function toggleSidebar(tab) {
    const sb = $("sidebar");
    const openingSame = sb.classList.contains("open") && sb.dataset.tab === tab;
    if (openingSame) { sb.classList.remove("open"); return; }
    sb.classList.add("open"); sb.dataset.tab = tab;
    document.querySelectorAll(".sidebar-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    $("panel-people").classList.toggle("active", tab === "people");
    $("panel-people").style.display = tab === "people" ? "block" : "none";
    $("panel-chat").style.display = tab === "chat" ? "flex" : "none";
    $("chatInputWrap").style.display = tab === "chat" ? "flex" : "none";
  }

  // ---------- settings ----------
  function openSettings() {
    $("apiKey").value = store.g("key", "");
    $("model").value = store.g("model", "claude-haiku-4-5");
    $("serverUrl").value = store.g("server", "");
    $("overlay").classList.add("open");
  }
  function saveSettings() {
    store.s("key", $("apiKey").value.trim());
    store.s("model", $("model").value);
    store.s("server", $("serverUrl").value.trim());
    $("overlay").classList.remove("open");
    toast("Imehifadhiwa ✓");
  }

  // ---------- lobby preview ----------
  async function initPreview() {
    try {
      S.localStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      $("previewVideo").srcObject = S.localStream;
      $("previewNoc").style.display = "none";
      applyTrackStates();
    } catch (e) { $("previewNoc").textContent = "Kamera/maikrofoni haipatikani"; }
  }

  // ---------- wire up ----------
  function bind() {
    // prefill from storage + URL
    $("nameInput").value = store.g("name", "");
    $("speakLang").value = store.g("speak", "sw");
    $("hearLang").value = store.g("hear", "sw");
    const params = new URLSearchParams(location.search);
    if (params.get("room")) $("roomInput").value = params.get("room");

    $("genRoom").onclick = () => {
      const words = ["simba", "twiga", "ndovu", "chui", "nyati", "duma", "kifaru", "pundamilia"];
      $("roomInput").value = words[Math.floor(Date.now() % words.length)] + "-" + Math.random().toString(36).slice(2, 6);
    };
    $("joinBtn").onclick = join;
    $("btnLobbySettings").onclick = openSettings;

    $("preMic").onclick = () => { S.micOn = !S.micOn; applyTrackStates(); $("preMic").classList.toggle("off", !S.micOn); $("preMic").textContent = S.micOn ? "🎙️" : "🔇"; };
    $("preCam").onclick = () => { S.camOn = !S.camOn; applyTrackStates(); $("preCam").classList.toggle("off", !S.camOn); };

    $("cMic").onclick = toggleMic;
    $("cCam").onclick = toggleCam;
    $("cScreen").onclick = toggleScreen;
    $("cCaptions").onclick = toggleCaptions;
    $("cPeople").onclick = () => toggleSidebar("people");
    $("cChat").onclick = () => toggleSidebar("chat");
    $("cLeave").onclick = leave;

    document.querySelectorAll(".sidebar-tabs button").forEach((b) => (b.onclick = () => toggleSidebar(b.dataset.tab)));
    $("chatSend").onclick = sendChat;
    $("chatInput").addEventListener("keydown", (e) => { if (e.key === "Enter") sendChat(); });

    $("copyInvite").onclick = () => {
      const link = location.origin + location.pathname + "?room=" + encodeURIComponent(S.room);
      navigator.clipboard.writeText(link).then(() => toast("Kiungo cha mwaliko kimenakiliwa ✓"), () => toast(link));
    };

    $("btnLobbySettings").onclick = openSettings;
    $("saveSettings").onclick = saveSettings;
    $("overlay").onclick = (e) => { if (e.target === $("overlay")) $("overlay").classList.remove("open"); };

    checkServerKey().then(() => {
      if (!S.serverKey && !store.g("key", "")) setTimeout(openSettings, 600);
    });
    initPreview();
  }

  bind();
})();
