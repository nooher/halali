# laetoliMeet — kudeploy (hatua kwa hatua)

Lengo: app live kwenye Vercel, watu wanajiunga kwa link, bila kuweka key yoyote.
Muda: ~15–20 dakika. Utahitaji akaunti (zote zina free tier): **LiveKit**, **Anthropic**,
na (hiari) **Deepgram** + **storage**.

---

## 1. LiveKit (video) — LAZIMA
1. Nenda https://cloud.livekit.io → jisajili → unda **Project**.
2. Kwenye project → **Settings → Keys** → **Create Key**.
3. Andika:
   - `LIVEKIT_URL` = URL ya project (mfano `wss://xxxx.livekit.cloud`)
   - `LIVEKIT_API_KEY` = API Key
   - `LIVEKIT_API_SECRET` = API Secret
> Free tier ya LiveKit Cloud inatosha kuanza (ina TURN + egress).

## 2. Anthropic (tafsiri + notes) — LAZIMA
1. https://console.anthropic.com/settings/keys → **Create Key**.
2. Andika: `ANTHROPIC_API_KEY = sk-ant-...`

## 3. Deepgram (STT bora) — HIARI (bila hii, inatumia Web Speech ya browser)
1. https://console.deepgram.com → jisajili → **Create API Key**.
2. Pata **Project ID** (Settings → Project).
3. Andika: `DEEPGRAM_API_KEY`, `DEEPGRAM_PROJECT_ID`.

## 4. Storage kwa recording — HIARI (bila hii, kitufe ⏺ kimefichwa)
Chaguo rahisi: **Supabase Storage** (S3-compatible) — tayari una Supabase.
1. Supabase → Storage → unda bucket (mfano `recordings`).
2. Settings → Storage → S3 connection: pata endpoint, region, access key, secret.
3. Andika:
   - `EGRESS_S3_BUCKET=recordings`
   - `EGRESS_S3_REGION=` (mfano `us-east-1` au ya Supabase)
   - `EGRESS_S3_ACCESS_KEY=`, `EGRESS_S3_SECRET=`
   - `EGRESS_S3_ENDPOINT=https://<proj>.supabase.co/storage/v1/s3`
> AWS S3 pia inafanya kazi — acha `EGRESS_S3_ENDPOINT` wazi.

## 5. Vercel (deploy)
1. https://vercel.com → **Add New → Project** → import repo `nooher/halali`.
2. **Root Directory** → `laetoliMeet`  ← muhimu.
3. **Framework Preset** → **Other**. Build Command: acha wazi. Output: acha wazi.
4. **Environment Variables** → weka zote kutoka hatua 1–4 (angalau 1 & 2).
5. **Deploy**.

## 6. Jaribu
1. Fungua URL ya Vercel (mfano `https://laetolimeet.vercel.app`).
2. Weka jina + chumba (au 🎲) → chagua lugha → **Jiunge**.
3. Kwenye kifaa/tab nyingine, fungua **kiungo kile kile** (au tumia 🔗) na chumba kile kile.
4. Ongeeni — mnapaswa kuonana, na manukuu ya tafsiri kutokea.
   - ⏺ = rekodi (kama storage imewekwa) · 📝 = peleka transcript kwenye Scribe · 🖥️ = screen share.

---

## Kutatua matatizo
- **"LiveKit haijawekwa"** → hujaweka `LIVEKIT_*` env, au haujafanya redeploy baada ya kuziweka.
- **Manukuu hayatafsiri** → `ANTHROPIC_API_KEY` haipo, au kikwazo cha billing.
- **Hamuonani** (video haifiki) → kwa kawaida LiveKit hushughulikia TURN; hakikisha URL/keys sahihi.
- **STT dhaifu / haipo** → weka Deepgram (hatua 3); Web Speech ni fallback tu.
- **Kamera haifunguki** → lazima iwe `https://` (Vercel ni https) au `localhost`.
- Baada ya kubadilisha env kwenye Vercel, **Redeploy** ili zitumike.

## Local dev
```bash
cd laetoliMeet
npm install
cp .env.example .env.local   # jaza key
npx vercel dev               # http://localhost:3000
```
