# Laetoli — Tafsiri Halisi (Prototype)

App ya video calls yenye **transcription na tafsiri ya moja kwa moja (real-time)**.
Prototype hii inaonyesha kiini cha huduma: unaongea, inaandikwa, inatafsiriwa, na kutamkwa kwa sauti.

> Jina "Laetoli" ni la muda (linatokana na theme ya rangi). Unaweza kulibadilisha wakati wowote.

## Inafanya nini (v1)
- **Kamera** (self-view) — kuthibitisha video inafanya kazi kwenye kifaa.
- **Transcription** ya sauti unapoongea (Web Speech API — bila API ya nje).
- **Tafsiri** kupitia Claude API:
  - Kiingereza ↔ Kiswahili
  - Kichina ↔ Kiswahili
- **Sauti (TTS)** — tafsiri inasomwa kwa sauti (Web Speech API).
- **Maandishi** — kila kifungu kinaonyeshwa (asili + tafsiri).
- Theme ya Laetoli: minimalist, elegant, mature.

## Jinsi ya kuiendesha
Ni file moja (`index.html`) — hakuna build.

1. Fungua `index.html` kwenye browser (Chrome au Edge inapendekezwa).
   - Kwa mtandao: pandisha kwenye host yoyote tuli (Vercel, Netlify, GitHub Pages).
   - Kwa local: `npx serve laetoli` kisha fungua link.
2. Bonyeza ⚙︎, weka **Claude API key** (inahifadhiwa kwenye kifaa chako pekee).
3. Chagua lugha, bonyeza 🎙️, anza kuongea.

## Mipaka ya prototype (muhimu kujua)
- **Utambuzi wa sauti (STT):** unafanya kazi vizuri kwenye Chrome/Edge na Android Chrome. Safari/iOS ina msaada mdogo.
- **Sauti ya Kiswahili (TTS):** inategemea sauti zilizopo kwenye kifaa; si kila kifaa kina sauti ya Kiswahili.
- **Tafsiri** inahitaji Claude API key na inatuma moja kwa moja kutoka browser (kwa prototype pekee — kwa production, pitisha kupitia server yako ili kulinda ufunguo).
- **Video calls kamili (watu wawili+):** bado. Hii inaonyesha self-view + kiini cha tafsiri. WebRTC peer-to-peer ni hatua inayofuata.

## Hatua zinazofuata (roadmap)
1. Peer-to-peer video calls (WebRTC) — watu wengi.
2. Tafsiri ya njia mbili kwa wakati mmoja (kila mtu anasikia lugha yake).
3. Server proxy kwa API key (usalama).
4. Lugha zaidi + uboreshaji wa Kiswahili cha mtaani.
5. Kupunguza latency (streaming translation).
