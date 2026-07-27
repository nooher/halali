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

## Scribe — kinasa + kumbukumbu za AI (`scribe.html`)
Hali ya kunasa mazungumzo (sauti au sauti+video) + transcript ya moja kwa moja,
kisha kutengeneza **kumbukumbu iliyopangwa** kwa mtindo wa taaluma:

- 🩺 **Daktari** — historia ya mgonjwa kwa best practices: Chief Complaint, **HPI (OLDCARTS)**, ROS, PMH, dawa, allergy, Assessment/Plan (rasimu — si diagnosis).
- ⚖️ **Wakili** — client intake: parties, facts/chronology, malengo, tarehe muhimu, hatua.
- 🚔 **Polisi** — ripoti ya tukio: watu, tukio kwa mpangilio, kauli, ushahidi.
- 📋 **Mkutano** — muhtasari + maamuzi + majukumu.

Vipengele: ridhaa (consent) ya lazima, kuchagua lugha ya kuongea na lugha ya kumbukumbu,
kupakua rekodi (.webm), maandishi (.txt), na kumbukumbu (.md). Wake Lock kuweka skrini hai.

> **Kizuizi cha "mfukoni":** browser husimamisha JS/maik skrini ikizimwa kabisa, hivyo
> kunasa background kwa uhakika kunahitaji **native app** (hatua ya baadaye). Kwa sasa
> inafanya kazi vizuri skrini ikiwa hai / app iko mbele. Data ya matibabu/kisheria ni
> nyeti — kwa production tumia server proxy + makubaliano ya faragha yanayostahili.

## Muundo
```
laetoliMeet/
├── index.html      # meeting app (lobby + room)
├── scribe.html     # kinasa + kumbukumbu za AI (doctor/lawyer/police)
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

## Usalama wa API key (muhimu kwa afya/kisheria)
Server ikiwa na `ANTHROPIC_API_KEY`, ufunguo **hukaa server pekee** — client hutumia
`/api/translate` na `/api/note`, na haihitaji key kwenye kifaa cha mtumiaji. Endpoints
zimefungwa kwa madhumuni ya app (lugha/taaluma zinazoruhusiwa, mipaka ya urefu). Bila key
ya server, client hurudi kwenye njia ya key-ya-browser (kwa maendeleo/dev pekee).

## Kuisambaza (deploy)
Server moja inahudumia app + signaling + proxy. Chaguo:

**Render (rahisi):** unda Web Service, unganisha repo, weka:
- Root directory: `laetoliMeet/server`
- Build: `npm install` · Start: `npm start` · Health check: `/healthz`
- Env var: `ANTHROPIC_API_KEY` (na hiari `LM_TRANSLATE_MODEL`, `LM_NOTE_MODEL`)
- (Au tumia `laetoliMeet/render.yaml` kama Blueprint.)

**Docker:** `docker build -t laetolimeet laetoliMeet && docker run -p 8080:8080 -e ANTHROPIC_API_KEY=sk-... laetolimeet`

**Railway/Heroku:** `Procfile` ipo (`web: node server/server.js`), root `laetoliMeet`.

Platform hutoa **HTTPS + WSS** (getUserMedia inahitaji hiyo). Baada ya kupata URL,
watumiaji wanafungua tu link; hawahitaji API key.

- **Signaling/API URL tofauti:** ukihudumia client kutoka host nyingine, weka URL ya
  WebSocket kwenye ⚙︎ → "Signaling server" (k.m. `wss://laetolimeet.onrender.com`).
  `/api/*` hutumia origin hiyo hiyo. Ukiacha wazi, hutumia host inayohudumia ukurasa.

## Mipaka ya sasa (uwazi)
- **Utambuzi wa sauti (STT):** Chrome/Edge/Android bora; Safari/iOS msaada mdogo.
- **Sauti ya Kiswahili (TTS):** inategemea kifaa.
- **Mesh WebRTC:** nzuri kwa washiriki wachache (2–5). Kwa wengi zaidi, hatua inayofuata ni SFU.
- **NAT ngumu:** STUN pekee. Baadhi ya mitandao inahitaji **TURN server** (hatua ya production).
- **API key** inatumwa kutoka browser (prototype). Kwa production, pitisha kupitia server proxy.

## TURN / ICE (kuunganisha kwenye mitandao migumu)
Default: Google STUN + TURN ya bure ya OpenRelay/Metered (kama Kasuku) — inatosha kwa majaribio.
Kwa production, weka TURN yako kupitia env (server → `/api/status` → client):
- `LM_TURN_URL`, `LM_TURN_USERNAME`, `LM_TURN_CREDENTIAL`, au
- `LM_ICE_SERVERS` (JSON kamili ya RTCIceServer[]).
Angalia `server/.env.example`.

## Roadmap
1. ✅ Server proxy kwa API key (usalama) + faili za deploy.
2. ✅ TURN/ICE (default OpenRelay + configurable kwa env).
3. SFU kwa washiriki wengi (10+).
4. Native app (background recording ya mfukoni kwa Scribe).
5. Streaming translation (kupunguza latency).
6. Lugha zaidi.

> **Kumbuka (stack):** ecosystem yako (Kasuku, halali) hutumia **Vercel + Supabase**.
> laetoliMeet kwa sasa hutumia Node WS server maalum (haiendani na Vercel serverless).
> Chaguo za kupatanisha: (a) hamishia signaling kwenda **Supabase Realtime** (kama Kasuku,
> inadeploy Vercel bila server), au (b) unganisha translation-captions + Scribe **ndani ya Kasuku**
> ambayo tayari ina calls kamili. (Ona swali chini.)
