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

## Simu ya video (`call.html`) — watu wawili
Video call ya kweli (WebRTC) yenye tafsiri ya njia mbili: kila mtu anasikia/anasoma
kwa lugha yake. Kila mtu ana-transcribe sauti yake mwenyewe, na maandishi hutumwa
kwa mwenzake kupitia data channel; upande wa pili unatafsiri kwa lugha yao.

**Jinsi ya kuunganisha (bila server — copy/paste signaling):**
1. Wote wawili fungueni `call.html` na weka API key (⚙︎).
2. Mtu A: chagua "📞 Anzisha simu" → "Tengeneza mwaliko" → nakili msimbo → mtumie B (WhatsApp n.k.).
3. Mtu B: chagua "📲 Jiunge" → bandika mwaliko → "Tengeneza jibu" → nakili → mrudishie A.
4. Mtu A: bandika jibu → "Unganisha". Simu inaanza; ongeeni.

> Signaling ya copy/paste ni ya prototype (haina backend). Kwa UX rahisi, hatua
> inayofuata ni signaling server (WebSocket) ili kuunganisha kwa link/room code tu.

## Hatua zinazofuata (roadmap)
1. ✅ Peer-to-peer video call (watu wawili) — `call.html`.
2. Signaling server (WebSocket) — kuunganisha kwa room code badala ya copy/paste.
3. Watu wengi (SFU) badala ya wawili.
4. Server proxy kwa API key (usalama — production).
5. Lugha zaidi + uboreshaji wa Kiswahili cha mtaani.
6. Kupunguza latency (streaming translation).
