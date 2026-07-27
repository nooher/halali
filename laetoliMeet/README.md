# laetoliMeet

Mikutano ya video yenye **tafsiri halisi (real-time)** — kila mshiriki anaongea lugha yake,
wenzake wanasikia/kusoma kwa lugha zao. Pamoja na **Scribe**: kinasa + kumbukumbu za AI
(daktari/HPI, wakili, polisi).

**Stack (kama Kasuku/halali):** Vite-style static client · **LiveKit** (video/SFU/TURN) ·
**Vercel** serverless functions (tokens + Claude) · **Deepgram** streaming STT (hiari) ·
**Supabase** (data ya app — hiari). Key zote hukaa server-side.

## Muundo
```
laetoliMeet/
├── index.html        # meeting (lobby + room), Laetoli UI
├── scribe.html       # kinasa + kumbukumbu za AI
├── app.js            # LiveKit room + captions + chat (ESM module)
├── stt.js            # streaming STT (Deepgram) + fallback Web Speech
├── styles.css
├── assets/
├── api/              # Vercel serverless functions
│   ├── status.js         # config ya umma (hakuna siri)
│   ├── livekit-token.js  # JWT ya LiveKit (server-side)
│   ├── stt-token.js      # Deepgram ephemeral key (au "webspeech")
│   ├── translate.js      # Claude translate
│   ├── note.js           # Claude structured notes
│   └── _lib.js
├── package.json      # dep: livekit-server-sdk
├── vercel.json
└── .env.example
```

## Kwa nini LiveKit (badala ya mesh/WS)
- Scale kwa watu wengi (SFU), **TURN imejengwa ndani**, active-speaker, simulcast, recording.
- Inafuta signaling maalum; inafaa Vercel serverless kikamilifu (function inatoa token tu).

## Tafsiri & STT
- **Tafsiri:** kupitia `/api/translate` (provider ya wazi/self-hosted **au** Anthropic — ona chini).
  Kila mshiriki hutuma maandishi yake kwa wenzake kupitia LiveKit data channel; mpokeaji
  hutafsiri kwa lugha yake + sauti (TTS).
- **STT:** Deepgram streaming ikiwa `DEEPGRAM_API_KEY` imewekwa (ephemeral key kupitia
  `/api/stt-token`); vinginevyo **Web Speech API** ya browser (bure). Lugha: EN / SW / ZH.

## Kuiendesha kienyeji (local)
```bash
cd laetoliMeet
npm install
cp .env.example .env.local     # jaza key zako
npx vercel dev                 # http://localhost:3000  (functions + static)
```
> `vercel dev` inahitajika ili `/api/*` zifanye kazi. getUserMedia inahitaji `localhost` au `https`.

## Kuisambaza (deploy — Vercel)
1. Vercel → New Project → chagua repo, **Root Directory = `laetoliMeet`**, Framework = Other.
2. Environment Variables (ona `.env.example`):
   - `ANTHROPIC_API_KEY` (+ hiari `LM_TRANSLATE_MODEL`, `LM_NOTE_MODEL`)
   - `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (LiveKit Cloud — bure kuanzia — au self-host)
   - `DEEPGRAM_API_KEY`, `DEEPGRAM_PROJECT_ID` (hiari — kwa STT bora)
3. Deploy. Watumiaji wanafungua link, wanaweka jina + chumba, wanajiunga (hawahitaji key).

## Usalama
- Claude / LiveKit / Deepgram key **zote server-side** (Vercel env). Browser hupewa token
  za muda mfupi tu.
- Endpoints zimefungwa kwa madhumuni (lugha/taaluma, mipaka ya urefu), CORS.
- Kwa data nyeti (afya/kisheria): fuata sheria za faragha; zingatia makubaliano na watoa huduma.

## Scribe (`scribe.html`)
Kinasa mazungumzo (sauti/video) → transcript (streaming STT) → **kumbukumbu iliyopangwa**:
- 🩺 Daktari: CC, **HPI (OLDCARTS)**, ROS, PMH, dawa, allergy, Assessment/Plan (rasimu, si diagnosis).
- ⚖️ Wakili: intake (facts, chronology, malengo, hatua). 🚔 Polisi: ripoti ya tukio. 📋 Mkutano.
- Ridhaa ya lazima + disclaimers. Vipakuliwa: rekodi/maandishi/kumbukumbu.
> "Mfukoni skrini-off" ya kuaminika inahitaji native app (Capacitor) — hatua ya baadaye.

## Recording ya mkutano (LiveKit Egress)
Kitufe ⏺ kwenye control bar (kinaonekana tu ikiwa storage imewekwa). Kinaanzisha
**LiveKit Egress** inayorekodi mkutano mzima (grid) kwenda **S3-compatible storage**
(AWS S3, Supabase Storage, MinIO). Wote wanaona kiashiria "● REC".
Env (ona `.env.example`): `EGRESS_S3_BUCKET/REGION/ACCESS_KEY/SECRET` (+ `EGRESS_S3_ENDPOINT`
kwa Supabase/MinIO). Bila hizo, kitufe kinabaki kimefichwa.

## Native app (iOS/Android)
Package kama app ya asili kwa **Capacitor** — ona `NATIVE.md`. `config.js` +
`scripts/build-www.mjs` huelekeza native kwenye backend yako ya Vercel.

## Provider ya tafsiri/notes (wazi au Anthropic — chagua)
`/api/translate` na `/api/note` zina **provider inayobadilishwa kwa env** — client
haiguswi:
- **Wazi / self-hosted (bila Anthropic):** weka `LLM_BASE_URL` ya endpoint yoyote
  ya **OpenAI-compatible** — Ollama (`http://localhost:11434/v1`), vLLM, Groq,
  OpenRouter, Together — pamoja na `LLM_MODEL` (na `LLM_API_KEY` kama inahitajika).
- **Anthropic (chaguo-msingi):** `ANTHROPIC_API_KEY`.
`LLM_BASE_URL` ikiwepo inashinda Anthropic. Ona `.env.example`. STT tayari ina
fallback ya bure (Web Speech).

## Deploy
Ona `DEPLOY.md` (LiveKit + Anthropic + Deepgram + Vercel, hatua kwa hatua).

## Roadmap
1. ✅ LiveKit media (SFU/TURN) + Vercel + serverless proxy.
2. ✅ Streaming STT (Deepgram) + fallback.
3. ✅ Recording ya mkutano (LiveKit Egress → S3/Supabase Storage).
4. ✅ Transcript ya mkutano → Scribe notes (kitufe 📝).
5. ✅ Native scaffold (Capacitor) — build config + docs.
6. ✅ Provider ya tafsiri/notes ya wazi/self-hosted (OpenAI-compatible) badala ya Anthropic.
7. Foreground-service ya asili kwa background recording ya mfukoni.
8. Lugha zaidi + uboreshaji wa Kiswahili.
