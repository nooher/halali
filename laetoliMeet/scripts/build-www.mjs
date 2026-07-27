// Assemble the static client into www/ for Capacitor (native build).
// Sets window.LAETOLI_API_BASE from the LAETOLI_API_BASE env var so the native
// app calls your deployed Vercel functions.
//
//   LAETOLI_API_BASE="https://laetolimeet.vercel.app" node scripts/build-www.mjs
import { mkdir, cp, writeFile, rm } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const www = new URL("www/", root);

await rm(www, { recursive: true, force: true });
await mkdir(www, { recursive: true });

const files = ["index.html", "scribe.html", "app.js", "stt.js", "styles.css"];
for (const f of files) await cp(new URL(f, root), new URL(f, www));
await cp(new URL("assets/", root), new URL("assets/", www), { recursive: true });

const base = process.env.LAETOLI_API_BASE || "";
if (!base) console.warn("⚠ LAETOLI_API_BASE not set — native app will have no backend. Pass your Vercel URL.");
await writeFile(new URL("config.js", www), "window.LAETOLI_API_BASE = " + JSON.stringify(base) + ";\n");

console.log("Built www/  ·  API base: " + (base || "(none)"));
