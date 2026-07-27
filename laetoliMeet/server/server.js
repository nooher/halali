// laetoliMeet — signaling server (WebSocket) + static file host.
// One process serves the client at http://<host>/ and relays signaling on the
// same origin, so `npm start` is enough for local testing.
//
//   npm install && npm start
//   open http://localhost:8080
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

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

// ---- static file server -------------------------------------------------
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/healthz") {
      res.writeHead(200, { "content-type": "text/plain" });
      return res.end("ok");
    }
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    // prevent path traversal
    const filePath = normalize(join(ROOT, path));
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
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

/** rooms: Map<roomId, Map<peerId, {ws, name, langs, state}>> */
const rooms = new Map();
let nextId = 1;

function send(ws, obj) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}
function roomPeers(roomId) {
  return rooms.get(roomId) || new Map();
}
function broadcast(roomId, obj, exceptId) {
  for (const [id, p] of roomPeers(roomId)) {
    if (id !== exceptId) send(p.ws, obj);
  }
}

wss.on("connection", (ws) => {
  ws.id = String(nextId++);
  ws.roomId = null;

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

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

        // tell the newcomer who is already here
        const existing = [];
        for (const [id, p] of peers) existing.push({ id, name: p.name, langs: p.langs, state: p.state });
        peers.set(ws.id, { ws, name: ws.name, langs: ws.langs, state: ws.state });
        send(ws, { type: "welcome", id: ws.id, peers: existing });

        // tell everyone else a peer joined
        broadcast(roomId, { type: "peer-joined", peer: { id: ws.id, name: ws.name, langs: ws.langs, state: ws.state } }, ws.id);
        break;
      }

      // direct signaling relay (offer / answer / ICE)
      case "signal": {
        const peers = roomPeers(ws.roomId);
        const target = peers.get(String(msg.to));
        if (target) send(target.ws, { type: "signal", from: ws.id, data: msg.data });
        break;
      }

      // fan-out messages
      case "caption":
        broadcast(ws.roomId, { type: "caption", from: ws.id, text: msg.text, lang: msg.lang }, ws.id);
        break;
      case "chat":
        broadcast(ws.roomId, { type: "chat", from: ws.id, name: ws.name, text: msg.text }, null);
        break;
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
  console.log(`laetoliMeet running:  http://localhost:${PORT}`);
});
