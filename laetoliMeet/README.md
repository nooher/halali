# laetoliMeet

Mikutano ya video yenye **tafsiri halisi (real-time)** — kila mshiriki anaongea lugha yake,
na wenzake wanasikia/kusoma kwa lugha zao. Video call environment kamili yenye premium features.

App halisi (si copy/paste tena): watu wanaunganishwa kwa **room code / kiungo cha mwaliko**
kupitia signaling server.

## Premium features
- 📞 **Multi-party video** (mesh WebRTC) — washiriki wengi kwenye grid.
- 🌐 **Manukuu ya tafsiri halisi** kwa kila mshiriki — Kiingereza / Kiswahili / Kichina.
  - Kila mtu anasikia kwa lugha aliyochagua ("Nasikia kwa").
  - Sauti (TTS) + maandishi.
- 🖥️ **Screen share**.
- 🗨️ **Gumzo (chat)** ndani ya mkutano.
- 👥 **Orodha ya washiriki** + active-speaker highlight.
- 🎙️ / 📷 controls, lobby yenye **preview** kabla ya kujiunga.
- 🔗 **Kiungo cha mwaliko** (invite link) kwa room code.
- 🎨 Brand ya **Laetoli** (logo + rangi), minimalist na premium.

## Muundo
```
laetoliMeet/
├── index.html      # app (lobby + room)
├── styles.css      # theme ya Laetoli + layout
├── app.js          # mesh WebRTC, captions, chat, controls
├── assets/         # favicon / logo
└── server/         # signaling server (Node + WebSocket) + static host
    ├── server.js
    └── package.json
```

## Kuiendesha (local — rahisi zaidi)
Server moja inahudumia app na signaling kwa pamoja:

```bash
cd laetoliMeet/server
npm install
npm start           # http://localhost:8080
```

Kisha:
1. Fungua **http://localhost:8080** (Chrome/Edge inapendekezwa).
2. Bonyeza ⚙︎ → weka **Claude API key** (inahifadhiwa kwenye kifaa chako pekee).
3. Weka jina + jina la chumba (au bonyeza "🎲 Mpya"), chagua lugha, jiunge.
4. Kwa mtu wa pili: fungueni kiungo kile kile na room ile ile (au tumia 🔗 kunakili mwaliko).

> **getUserMedia** (kamera/maik) inahitaji `https://` au `localhost`. Kwa hiyo local hufanya
> kazi moja kwa moja; mtandaoni unahitaji HTTPS.

## Kuisambaza (deploy)
- **Server** (`laetoliMeet/server/`): pandisha kwenye Node host yoyote (Render / Railway / Fly).
  Platform hutoa HTTPS + WSS. Amri: `npm install` kisha `npm start`. Port huchukuliwa kutoka `PORT`.
  Server pia inahudumia faili za app, kwa hiyo host moja inatosha.
- **Signaling URL**: ikiwa unahudumia app kutoka host tofauti, weka URL ya WebSocket kwenye
  ⚙︎ → "Signaling server" (k.m. `wss://laetolimeet.onrender.com`). Ukiacha wazi, inatumia
  host iyo hiyo inayohudumia ukurasa.

## Mipaka ya sasa (uwazi)
- **Utambuzi wa sauti (STT):** Chrome/Edge/Android bora; Safari/iOS msaada mdogo.
- **Sauti ya Kiswahili (TTS):** inategemea kifaa.
- **Mesh WebRTC:** nzuri kwa washiriki wachache (2–5). Kwa wengi zaidi, hatua inayofuata ni SFU.
- **NAT ngumu:** STUN pekee. Baadhi ya mitandao inahitaji **TURN server** (hatua ya production).
- **API key** inatumwa kutoka browser (prototype). Kwa production, pitisha kupitia server proxy.

## Roadmap
1. TURN server (kuunganisha kwenye mitandao yote).
2. SFU kwa washiriki wengi (10+).
3. Server proxy kwa API key (usalama).
4. Rekodi ya mkutano + transcript/tafsiri kamili baada ya mkutano.
5. Streaming translation (kupunguza latency).
6. Lugha zaidi.
