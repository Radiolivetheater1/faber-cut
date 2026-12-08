/**
 * 3 Fragen an Klaus Krückemeyer, im selben Schema wie bei Hardy und Patrick:
 * - Hook: "Da fliegen Fäuste, da wird gehauen, gestochen, geschossen." (nah), aufgelöst bei Frage 1;
 * - Titelkarte über "Drei Fragen an Klaus Krückemeyer", dann "FRAGE 1/3" als Fortschritt;
 * - Einstellungen aus dem 4K-Original (t1/t2 halbtotal, t4 1,2-fach, t3/t5 1,4-fach), Wechsel an jedem Schnitt;
 * - Frage 1: keine Emojis, kein Schuss (nur im Hook, mit einem stillen Moment vor der Titelkarte);
 * - Frage 2: Held, Abenteurer, Gesetzloser erscheinen auf ihren Wörtern, "Ein Abenteurer!" wählt den Abenteurer;
 * - Frage 3: Musik, Geräusche, Spiel, Sprecher erscheinen auf ihren Wörtern; auf "Spaß" das Logo. Am Ende das Plakat mit Pfeifen.
 * Emojis: Noto Emoji (Apache 2.0) in public/projekte/entweder/emoji/. Schuss: seine eigene Aufnahme (privat, public/projekte/pls3/sfx/).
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
const MUSIK_VOL = 0.075;
const EMO = (n: string) => staticFile(`projekte/entweder/emoji/${n}.png`);

export const meta = { id: "Kk3Fragen", durationInFrames: C.DURATION + ENDE_LEN, fps: C.FPS };

/* Zeitpunkte, alle auf ihren Wörtern */
// "Drei Fragen an Klaus Krückemeyer" (t1) steht nicht in den Untertiteln, die Titelkarte zeigt es
const TITLE_A = C.KEEPS.find((k) => k.src.endsWith("/t1"))?.at ?? 0;
const Q1 = C.cue("Welche");
const Q2 = C.cue("Wärst");
const Q3 = C.cue("würdest", Q2) - 6; // "Was würdest …"
const TITLE_B = Q1;

// Hook: ein Schuss auf "geschossen", danach ein stiller Moment bis zur Titelkarte
const SCHUSS_HOOK = C.cue("geschossen");

// Frage 2: drei Möglichkeiten, dann die Antwort
const OPTS = [
  { img: "held", at: C.cue("Held", Q2), x: 90 },
  { img: "abenteuer", at: C.cue("Abenteurer", Q2), x: 400 },
  { img: "schurke", at: C.cue("Gesetz", Q2), x: 710 },
];
const A_ABEN = C.cue("Abenteurer", OPTS[2].at);

// Frage 3: die perfekte Mischung, dann das Logo
const F3 = [
  { img: "musik", w: "Musik" },
  { img: "lautsprecher", w: "Geräusche" },
  { img: "theater", w: "Spiel" },
  { img: "mikrofon", w: "Sprecher" },
].map((f, k) => ({ img: f.img, at: C.cue(f.w, Q3), x: 60 + k * 225 }));
const F3_END = C.cue("los", F3[3].at) + 12;
const SPASS = C.cue("Spaß", F3_END);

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

/** seine eigene Schuss-Aufnahme (aus seinem Drive): privat in public/projekte/pls3/sfx/, nicht im Repo */
const Fx: React.FC<{ file: string; at: number; volume: number }> = ({ file, at, volume }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(`projekte/pls3/sfx/${file}`)} volume={volume} />
  </Sequence>
);

const Raum: React.FC<{ at: number; len: number }> = ({ at, len }) => (
  <Sequence from={Math.round(at)} durationInFrames={Math.round(len)} layout="none" name="Raumklang">
    <Audio src={staticFile("projekte/kk3/sfx/raum.wav")} volume={1} />
  </Sequence>
);

const ramp = (fr: number, at: number, target: number) => interpolate(fr, [at, at + 3], [0, target], clamp);

export const Video: React.FC<{ voice?: boolean; sfx?: boolean; raster?: boolean }> = ({ voice = true, sfx = true, raster = false }) => {
  const fr = useCurrentFrame();
  const title = fr >= TITLE_A && fr < TITLE_B ? interpolate(fr, [TITLE_B - 4, TITLE_B], [1, 0], clamp) : 0;
  const endIn = interpolate(fr, [ENDE_AT, ENDE_AT + 6], [0, 1], clamp);
  // Frage 2: Abenteurer gewählt, die anderen abgewählt
  const q2State = (k: number) => (fr < A_ABEN ? 0 : k === 1 ? ramp(fr, A_ABEN, 1) : -ramp(fr, A_ABEN, 1));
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
            <div style={{ fontWeight: 800, fontSize: Math.min(62, fitSize("AN KLAUS KRÜCKEMEYER", 880, 62, 800, 0)), lineHeight: 1.1, marginTop: 36, whiteSpace: "nowrap" }}>
              an Klaus Krückemeyer
            </div>
          </div>
        </AbsoluteFill>
      )}

      <Badge fr={fr} n={1} a={Q1} b={Q2} />
      <Badge fr={fr} n={2} a={Q2} b={Q3} />
      <Badge fr={fr} n={3} a={Q3} b={ENDE_AT} />

      {/* Frage 1: Sam Hawkins, Wildnis, reiten */}

      {/* Frage 2: die drei Möglichkeiten, dann die Antwort */}
      {fr >= OPTS[0].at && fr < Q3 && OPTS.map((o, k) => <Emoji key={o.img} fr={fr} img={o.img} at={o.at} x={o.x} y={1100} size={250} state={q2State(k)} />)}

      {/* Frage 3: Musik, Geräusche, Spiel, Sprecher, dann das Logo */}
      {fr >= F3[0].at && fr < F3_END && F3.map((f) => <Emoji key={f.img} fr={fr} img={f.img} at={f.at} x={f.x} y={1120} size={200} />)}
      {fr >= SPASS && fr < ENDE_AT && (
        <Img
          src={staticFile("projekte/entweder/logo/logo1.png")}
          style={{
            position: "absolute",
            left: 540 - 210,
            top: 1030,
            width: 420,
            transform: `scale(${popS(fr, SPASS)})`,
            filter: "drop-shadow(0 0 3px rgb(255 255 255 / 0.9)) drop-shadow(0 10px 26px rgb(0 0 0 / 0.5))",
          }}
        />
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
          <Fx file="schuss.wav" at={SCHUSS_HOOK} volume={0.1} />
          {OPTS.map((o) => (
            <Sfx key={`o${o.img}`} file="pop.mp3" at={o.at} volume={STIL.sfx * 0.5} />
          ))}
          <Sfx file="tick.mp3" at={A_ABEN} />
          {F3.map((f) => (
            <Sfx key={f.img} file="pop.mp3" at={f.at} volume={STIL.sfx * 0.5} />
          ))}
          <Sfx file="impact.mp3" at={SPASS} volume={STIL.sfx * 0.3} />
          <Raum at={ENDE_AT - 16} len={20} />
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
