# laetoliMeet — native app (Capacitor)

Package laetoliMeet kama app ya **iOS/Android** kwa kutumia Capacitor: icon ya home-screen,
ruhusa za kamera/maik za asili, bila browser chrome. Web app ile ile (LiveKit + Scribe)
inaendeshwa ndani ya WebView ya asili.

> **Backend kwanza:** native app huita Vercel functions zako. Deploy web kwanza
> (`DEPLOY.md`) upate URL kama `https://laetolimeet.vercel.app`, kisha uitumie hapa chini.

## Mahitaji
- Node 18+
- **Android:** Android Studio (+ SDK). **iOS:** Mac + Xcode.

## Hatua
```bash
cd laetoliMeet
npm install

# 1) Jenga www/ ikielekeza kwenye backend yako (weka URL yako ya Vercel):
LAETOLI_API_BASE="https://laetolimeet.vercel.app" npm run build:www

# 2) Ongeza platform (mara moja):
npx cap add android
npx cap add ios        # (Mac pekee)

# 3) Sync + fungua kwenye IDE:
npm run cap:android    # au: npm run cap:ios
```
Kisha bonyeza **Run** ndani ya Android Studio / Xcode (kifaa halisi kinapendekezwa kwa kamera/maik).

> Kila ukibadilisha web au `LAETOLI_API_BASE`, endesha tena hatua 1 + `npx cap sync`.

## Ruhusa (permissions)

### Android — `android/app/src/main/AndroidManifest.xml`
Ndani ya `<manifest>` ongeza:
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
```
Capacitor WebView hutoa ruhusa ya `getUserMedia` mara app ikiwa na ruhusa za kifaa.
(Kama kifaa hakiombi runtime prompt, ongeza ombi la ruhusa mara ya kwanza — plugin
`@capacitor/camera` au ombi dogo la native.)

### iOS — `ios/App/App/Info.plist`
```xml
<key>NSCameraUsageDescription</key>
<string>laetoliMeet inatumia kamera kwa simu za video.</string>
<key>NSMicrophoneUsageDescription</key>
<string>laetoliMeet inatumia maikrofoni kwa sauti na tafsiri.</string>
```
WKWebView inaunga mkono `getUserMedia` (iOS 14.3+). WebRTC (LiveKit) inafanya kazi
kwenye Android WebView na iOS WKWebView 14.5+.

## Kizuizi: background recording ya "mfukoni"
WebView **husimamishwa** app ikienda nyuma / skrini ikizimwa — hivyo Scribe ikirekodi
mfukoni skrini-off haitafanya kazi kwa WebView pekee. Suluhu (hatua inayofuata):
**foreground service** ya asili inayorekodi audio nje ya WebView (Android foreground
service + notification; iOS background audio mode + AVAudioSession). Ni plugin ya asili
ya ziada. Kwa sasa, weka app mbele wakati wa kurekodi.

## Vipengele vinavyofanya kazi native (foreground)
- Simu za video LiveKit (SFU + TURN), captions za tafsiri, chat, screen share, recording.
- Scribe: kinasa + kumbukumbu za AI.
- Icon, splash, ruhusa za asili.
