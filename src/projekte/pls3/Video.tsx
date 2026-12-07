/**
 * 3 Fragen an Patrick L. Schmitz. Aufbau nach der Analyse der Beispielvideos:
 * - Hook als offene Schleife: "Was? Seid ihr verrückt?" (nah), aufgelöst erst bei Frage 3;
 * - Titelkarte wie bei "Entweder oder" (abgedunkelt, Logo oben rechts), dann "FRAGE 1/3" als Fortschritt;
 * - drei Einstellungen aus dem 4K-Original (t1 total, t4 halbnah, t2/t3 nah), Wechsel an jedem Schnitt;
 * - Frage 1: nach "Die Geräusche machen mir am meisten Spaß" führen Hufe, Tür und Schuss die Geräusche vor;
 * - Frage 2: Held, Abenteurer, Gesetzloser, ganz anderes erscheinen auf ihren Wörtern, die Antwort wird markiert;
 * - Frage 3: Zähler 1x, 2x, 5x, 100x auf "einmal … hundertmal". Am Ende das Plakat mit Pfeifen.
 * Emojis: Noto Emoji (Apache 2.0) in public/projekte/entweder/emoji/, Geräusche: Aufnahmen aus seinem Drive (Ordner Patrick3Fragen), siehe geraeusche.md.
 */
import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, clamp, onVideo, popS, Sfx, SplitPerson, Takes } from "../../lib/bausteine";
import { fitSize } from "../../lib/messen";
import { Raster } from "../../lib/raster";
import { createCut } from "../../lib/schnitt";
import { STIL } from "../../lib/stil";
import cut from "./cut.json";

const C = createCut(cut);

const ENDE_BILD = "projekte/entweder/bilder/ende.png";
const ENDE_LEN = 180;
const ENDE_AT = C.DURATION;
const MUSIK_VOL = 0.085;
const EMO = (n: string) => staticFile(`projekte/entweder/emoji/${n}.png`);

export const meta = { id: "Patrick3Fragen", durationInFrames: C.DURATION + ENDE_LEN, fps: C.FPS };

/* Zeitpunkte, alle auf ihren Wörtern */
const TITLE_A = (() => {
  const w = C.W("Drei");
  return C.KEEPS.find((k) => w >= k.at && w < k.at + k.len)?.at ?? w - 6;
})();
const Q1 = C.cue("Welche");
const Q2 = C.cue("Wärst");
const Q3 = C.cue("würdest") - 6; // "Was würdest du …": 6 Frames vor "würdest" liegt "Was"
const TITLE_B = Q1;

// Frage 1: nach dem zweiten "Spaß." die Geräusche
const SPASS2 = C.WE("Spaß", C.W("Geräusche", C.W("Geräusche") + 3));
const FOLEY = [
  { img: "hufe", sfx: "hufe.wav", at: SPASS2 + 2, x: 90 },
  { img: "tuer", sfx: "tuer.wav", at: SPASS2 + 26, x: 400 },
  { img: "schuss", sfx: "schuss.wav", at: SPASS2 + 54, x: 710 },
];

// Frage 2: vier Möglichkeiten, dann die Antwort
const HELD = C.cue("Held", Q2);
const ABEN = C.cue("Abenteurer", HELD);
const GESETZ = C.cue("Gesetzloser", ABEN);
const ANDERS = C.cue("anderes", GESETZ);
const A_ABEN = C.cue("Abenteurer", ANDERS + 3);
const A_ANDERS = C.cue("anderes", A_ABEN);
const LUSTIG = C.cue("Lustiges", A_ANDERS);
const OPTS = [
  { img: "held", at: HELD },
  { img: "abenteuer", at: ABEN },
  { img: "schurke", at: GESETZ },
  { img: "fragezeichen", at: ANDERS },
];

// Frage 3: der Zähler
const COUNT = [
  { t: "1×", at: C.cue("einmal", Q3), size: 190 },
  { t: "2×", at: C.cue("zweimal", Q3), size: 230 },
  { t: "5×", at: C.cue("fünfmal", Q3), size: 270 },
  { t: "100×", at: C.cue("hundertmal", Q3), size: 330 },
];

const Emoji: React.FC<{ fr: number; img: string; at: number; x: number; y: number; size: number; state?: number }> = ({
  fr,
  img,
  at,
  x,
  y,
  size,
  state = 0,
}) => {
  if (fr < at) return null;
  const chosen = Math.max(0, state);
  const lost = Math.max(0, -state);
  return (
    <Img
      src={EMO(img)}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: size,
        height: size,
        transform: `scale(${popS(fr, at) * (1 + 0.15 * chosen - 0.1 * lost)})`,
        opacity: 1 - 0.6 * lost,
        filter: `grayscale(${lost}) drop-shadow(0 14px 26px rgb(0 0 0 / 0.45))`,
      }}
    />
  );
};

const Badge: React.FC<{ fr: number; n: number; a: number; b: number }> = ({ fr, n, a, b }) => {
  if (fr < a || fr >= b) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        top: 270,
        padding: "12px 26px",
        borderRadius: 40,
        background: "#fff",
        color: STIL.ink,
        fontFamily: STIL.font,
        fontWeight: 800,
        fontSize: 44,
        letterSpacing: "0.02em",
        boxShadow: "0 10px 26px rgb(0 0 0 / 0.35)",
        transform: `scale(${popS(fr, a)})`,
        transformOrigin: "0% 50%",
      }}
    >
      FRAGE {n}/3
    </div>
  );
};

/** seine eigenen Geräusche (aus seinem Drive): privat in public/projekte/pls3/sfx/, nicht im Repo */
const Fx: React.FC<{ file: string; at: number; volume: number }> = ({ file, at, volume }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(`projekte/pls3/sfx/${file}`)} volume={volume} />
  </Sequence>
);

const ramp = (fr: number, at: number, target: number) => interpolate(fr, [at, at + 3], [0, target], clamp);

export const Video: React.FC<{ voice?: boolean; sfx?: boolean; raster?: boolean }> = ({ voice = true, sfx = true, raster = false }) => {
  const fr = useCurrentFrame();
  const title = fr >= TITLE_A && fr < TITLE_B ? interpolate(fr, [TITLE_B - 4, TITLE_B], [1, 0], clamp) : 0;
  const endIn = interpolate(fr, [ENDE_AT, ENDE_AT + 6], [0, 1], clamp);
  const cnt = [...COUNT].reverse().find((c) => fr >= c.at);
  // Frage 2: Abenteurer und "ganz anderes" gewählt, Held und Gesetzloser abgewählt
  const q2State = (k: number) => {
    if (fr < A_ABEN) return 0;
    if (k === 1) return ramp(fr, A_ABEN, 1);
    if (k === 3) return fr < A_ANDERS ? -ramp(fr, A_ABEN, 1) : interpolate(fr, [A_ANDERS, A_ANDERS + 3], [-1, 1], clamp);
    return -ramp(fr, A_ABEN, 1);
  };
  return (
    <AbsoluteFill style={{ backgroundColor: STIL.ink }}>
      <SplitPerson split={0} zoom={1}>
        <Takes C={C} voice={voice} />
      </SplitPerson>

      {/* Titelkarte wie bei "Entweder oder" */}
      {title > 0 && (
        <AbsoluteFill style={{ backgroundColor: `rgb(14 14 16 / ${0.72 * title})` }}>
          <Img
            src={staticFile("projekte/entweder/logo/logo1.png")}
            style={{
              position: "absolute",
              left: 950 - 270,
              top: 270,
              width: 270,
              opacity: title,
              transform: `scale(${popS(fr, TITLE_A)})`,
              transformOrigin: "100% 0%",
              filter: "drop-shadow(0 0 3px rgb(255 255 255 / 0.9)) drop-shadow(0 6px 16px rgb(0 0 0 / 0.5))",
            }}
          />
          <div
            style={{
              ...onVideo,
              WebkitTextStroke: "0px transparent",
              position: "absolute",
              left: 60,
              top: 1000,
              width: 890,
              textAlign: "left",
              opacity: title,
              transform: `scale(${popS(fr, TITLE_A)})`,
              transformOrigin: "0% 50%",
              textTransform: "uppercase",
            }}
          >
            <div style={{ fontWeight: 900, fontSize: 170, letterSpacing: "-0.02em", lineHeight: 0.95 }}>3 Fragen</div>
            <div style={{ fontWeight: 800, fontSize: Math.min(62, fitSize("AN PATRICK L. SCHMITZ", 880, 62, 800, 0)), lineHeight: 1.1, marginTop: 36, whiteSpace: "nowrap" }}>
              an Patrick L. Schmitz
            </div>
          </div>
        </AbsoluteFill>
      )}

      <Badge fr={fr} n={1} a={Q1} b={Q2} />
      <Badge fr={fr} n={2} a={Q2} b={Q3} />
      <Badge fr={fr} n={3} a={Q3} b={ENDE_AT} />

      {/* Frage 1: die Geräusche, als Emojis auf ihrem Klang */}
      {fr >= FOLEY[0].at && fr < Q2 && FOLEY.map((f) => <Emoji key={f.img} fr={fr} img={f.img} at={f.at} x={f.x} y={1030} size={280} />)}

      {/* Frage 2: die vier Möglichkeiten, dann die Antwort */}
      {fr >= HELD && fr < Q3 &&
        OPTS.map((o, k) => (
          <Emoji key={o.img} fr={fr} img={k === 3 && fr >= LUSTIG ? "clown" : o.img} at={k === 3 && fr >= LUSTIG ? LUSTIG : o.at} x={60 + k * 225} y={1060} size={200} state={q2State(k)} />
        ))}

      {/* Frage 3: der Zähler */}
      {cnt && fr < ENDE_AT && (
        <div
          key={cnt.t}
          style={{
            ...onVideo,
            position: "absolute",
            left: 60,
            width: 890,
            top: 1150 - cnt.size * 0.8,
            textAlign: "center",
            fontWeight: 900,
            fontSize: cnt.size,
            lineHeight: 1,
            letterSpacing: "-0.03em",
            transform: `scale(${popS(fr, cnt.at)})`,
          }}
        >
          {cnt.t}
        </div>
      )}

      <Captions C={C} fr={fr} top={1390} off={[[TITLE_A, TITLE_B]]} />

      {fr >= ENDE_AT && (
        <AbsoluteFill style={{ opacity: endIn, transform: `scale(${1.04 - 0.04 * endIn})` }}>
          <Img src={staticFile(ENDE_BILD)} style={{ width: 1080, height: 1920, objectFit: "cover" }} />
        </AbsoluteFill>
      )}

      {sfx && (
        <>
          <Sfx file="whoosh.mp3" at={TITLE_A - 2} volume={STIL.sfx * 0.55} />
          {[Q1, Q2, Q3].map((q) => (
            <Sfx key={`q${q}`} file="pop.mp3" at={q} volume={STIL.sfx * 0.6} />
          ))}
          {/* Pferd: erst das Wiehern, der Galopp setzt darunter ein */}
          <Fx file="wiehern.wav" at={FOLEY[0].at} volume={0.1} />
          {FOLEY.map((f) => (
            <Fx key={f.sfx} file={f.sfx} at={f.img === "hufe" ? f.at + 8 : f.at} volume={f.img === "schuss" ? 0.13 : f.img === "tuer" ? 0.16 : 0.13} />
          ))}
          {OPTS.map((o) => (
            <Sfx key={`o${o.img}`} file="pop.mp3" at={o.at} volume={STIL.sfx * 0.5} />
          ))}
          <Sfx file="tick.mp3" at={A_ABEN} />
          <Sfx file="pop.mp3" at={LUSTIG} volume={STIL.sfx * 0.6} />
          {COUNT.slice(0, 3).map((c) => (
            <Sfx key={c.t} file="tick.mp3" at={c.at} />
          ))}
          <Sfx file="impact.mp3" at={COUNT[3].at} volume={STIL.sfx * 0.6} />
        </>
      )}
      {sfx && (
        <Sequence from={ENDE_AT - 3} durationInFrames={ENDE_LEN + 3} layout="none" name="Pfeifen Plakat">
          <Audio src={staticFile("musik/western-entweder.wav")} volume={MUSIK_VOL} />
        </Sequence>
      )}
      {raster && <Raster />}
    </AbsoluteFill>
  );
};
