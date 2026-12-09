/**
 * Vollversion mit dem Bild im Original: kein Browser zwischen Kamera und Ergebnis. Das Bild kommt direkt aus den
 * Originaldateien (iPhone-HDR, HLG, 10 bit), wird nur geschnitten, ausgeschnitten und verkleinert; Farbe, Kontrast
 * und Helligkeit bleiben, wie gedreht. Remotion rendert nur die Grafiken (durchsichtig) und den Ton, ffmpeg legt die
 * Grafiken darüber (in den HDR-Farbraum umgerechnet, damit Weiß weiß bleibt).
 *
 *   npm run original -- <Komposition> <projekt>
 *
 * Braucht src/projekte/<projekt>/quellen.json (pro Take: Originaldatei und Ausschnitt im hochkant gedrehten Bild) und
 * im Video die Prop "bild" (bild=false: nur Grafiken auf durchsichtigem Grund).
 * Ergebnis in out/final/: <id>.mp4 (HEVC 10 bit HLG, -14 LUFS), <id>-post.mp4, <id>-chat.mp4 (< 29 MB).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { cpus } from "node:os";

const [id, projekt] = process.argv.slice(2);
if (!id || !projekt) {
  console.error("Aufruf: npm run original -- <Komposition> <projekt>");
  process.exit(1);
}
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`${cmd} fehlgeschlagen`);
};
const dir = `out/final/${id}-original`;
mkdirSync(dir, { recursive: true });
const quellen = JSON.parse(readFileSync(`src/projekte/${projekt}/quellen.json`, "utf8"));

// 1. Bildstücke (dieselben wie im Video, mit J-Cuts) aus der Schnitt-Logik
const spansTs = `${dir}/spans.ts`;
writeFileSync(
  spansTs,
  `import { createCut } from "${process.cwd()}/src/lib/schnitt";\nimport cut from "${process.cwd()}/src/projekte/${projekt}/cut.json";\n` +
    `const C = createCut(cut as any);\nconsole.log(JSON.stringify({ fps: C.FPS, duration: C.DURATION, spans: C.SPANS }));\n`,
);
const info = JSON.parse(execFileSync("npx", ["-y", "tsx", spansTs], { encoding: "utf8" }));
const conc = `--concurrency=${Math.max(1, Math.min(4, cpus().length))}`;
const remotion = ["node_modules/@remotion/cli/remotion-cli.js", "render", id];

// 2. Grafiken durchsichtig (ProRes 4444) und Ton (WAV) aus Remotion
const ov = `${dir}/grafik.mov`;
const wav = `${dir}/ton.wav`;
// ORIGINAL_WEITER=1: Grafiken, Ton und Bild aus einem abgebrochenen Lauf wiederverwenden
const weiter = process.env.ORIGINAL_WEITER === "1";
if (!weiter) run(process.execPath, [...remotion, ov, "--codec=prores", "--prores-profile=4444", "--pixel-format=yuva444p10le",
  "--image-format=png", "--muted", `--props=${JSON.stringify({ bild: false })}`, conc, "--log=error"]);
if (!weiter) run(process.execPath, [...remotion, wav, "--codec=wav", "--log=error"]);
const total = Number(
  execFileSync("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
    "stream=nb_read_frames", "-of", "csv=p=0", ov], { encoding: "utf8" }),
);

// 3. Bild aus den Originalen: jedes Stück schneiden, ausschneiden, auf 1080x1920 bringen (Farbwerte unverändert)
const inputs = [];
const parts = [];
info.spans.forEach((s, i) => {
  const take = s.src.split("/")[1];
  const q = quellen[take];
  if (!q) throw new Error(`quellen.json: ${take} fehlt`);
  inputs.push("-ss", (s.trimBefore / info.fps).toFixed(4), "-t", ((s.len + 2) / info.fps).toFixed(4), "-i", q.datei);
  const crop = q.crop ? `crop=${q.crop.join(":")},` : "";
  parts.push(`[${i}:v]${crop}scale=1080:1920:flags=lanczos,fps=${info.fps},trim=end_frame=${s.len},setpts=PTS-STARTPTS,format=yuv420p10le[v${i}]`);
});
const n = info.spans.length;
const pad = total - info.duration;
const base = `${dir}/bild.mkv`;
if (!weiter) run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex",
  `${parts.join(";")};${info.spans.map((_, i) => `[v${i}]`).join("")}concat=n=${n}:v=1:a=0,tpad=stop_mode=clone:stop=${pad}[out]`,
  "-map", "[out]", "-c:v", "ffv1", "-level", "3", base]);

// 4. Grafiken in den HLG-Farbraum (BT.2020) umrechnen und darüberlegen; HEVC 10 bit, als HLG markiert
const x265 = "colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc:hdr10=0:repeat-headers=1";
const tags = ["-color_primaries", "bt2020", "-color_trc", "arib-std-b67", "-colorspace", "bt2020nc", "-tag:v", "hvc1"];
const mix = `${dir}/mix.mkv`;
run("ffmpeg", ["-v", "error", "-y", "-i", base, "-i", ov, "-filter_complex",
  // sRGB -> linear -> BT.2020 -> HLG; die Durchsichtigkeit läuft getrennt mit. Helligkeit: Weiß der Grafiken auf
  // HLG 0,92, so hell wie die hellen Stellen im iPhone-Bild (mit dem Normwert 203 nits = 0,75 wirkten Untertitel,
  // Emojis und Endbild neben dem HDR-Bild grau und blass, 2026-12-08). Änderbar mit ORIGINAL_NPL (600 = 0,92).
  "[1:v]format=gbrap16le,split[c][a];[a]alphaextract,format=gray10le[al];" +
  "[c]format=gbrp16le,zscale=tin=iec61966-2-1:pin=bt709:min=gbr:rin=full:t=linear:p=bt2020:m=gbr:r=full:npl=203,format=gbrpf32le," +
  `zscale=tin=linear:pin=bt2020:min=gbr:rin=full:t=arib-std-b67:p=bt2020:m=bt2020nc:r=tv:npl=${process.env.ORIGINAL_NPL ?? 600},format=yuv444p10le[cc];` +
  "[cc][al]alphamerge[g];" +
  "[0:v][g]overlay=format=yuv444p10:shortest=1,format=yuv420p10le[v]",
  "-map", "[v]", "-c:v", "libx265", "-preset", "medium", "-crf", "16", "-x265-params", x265, ...tags, mix]);

// 5. Ton: -14 LUFS (zwei Durchgänge), dazu das Bild
const probe = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", wav, "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" });
const m = JSON.parse(probe.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/g).pop());
const master = `out/final/${id}.mp4`;
run("ffmpeg", ["-v", "error", "-y", "-i", mix, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
  "-af", `loudnorm=I=-14:TP=-1:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,alimiter=limit=0.87:level=false`,
  "-ar", "48000", "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", master]);
console.log(`Lautheit: ${m.input_i} LUFS -> -14 LUFS`);

// 6. Post- und Chat-Version (HEVC 10 bit HLG, wie das Master)
const seconds = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", master], { encoding: "utf8" }));
const enc = (kbps, out, ab) => run("ffmpeg", ["-v", "error", "-y", "-i", master, "-c:v", "libx265", "-preset", "slow",
  "-b:v", `${kbps}k`, "-maxrate", `${kbps}k`, "-bufsize", `${2 * kbps}k`, "-pix_fmt", "yuv420p10le", "-x265-params", x265,
  ...tags, "-c:a", "aac", "-b:a", ab, "-movflags", "+faststart", out]);
enc(Math.min(5000, Math.floor((47 * 8 * 1000) / seconds) - 192), `out/final/${id}-post.mp4`, "192k");
const post = `out/final/${id}-post.mp4`;
if (statSync(post).size < 29e6) copyFileSync(post, `out/final/${id}-chat.mp4`);
else enc(Math.floor((27.5e6 * 8) / seconds / 1000) - 130, `out/final/${id}-chat.mp4`, "128k");
rmSync(dir, { recursive: true, force: true });
for (const f of [master, post, `out/final/${id}-chat.mp4`]) console.log(`${f}: ${(statSync(f).size / 1e6).toFixed(1)} MB`);
console.log(`Länge ${seconds.toFixed(1)} s. Jetzt: npm run checks -- ${master}`);
