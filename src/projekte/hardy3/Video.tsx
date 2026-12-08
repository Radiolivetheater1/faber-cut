/**
 * 3 Fragen an Hardy, im selben Schema wie "3 Fragen an Patrick L. Schmitz":
 * - Hook: "Sowas habt ihr noch nie erlebt." (nah), aufgelöst erst bei Frage 3;
 * - Titelkarte über einem stillen Moment, dann "FRAGE 1/3" als Fortschritt;
 * - drei Einstellungen aus dem 4K-Original (t1/t2 halbtotal, t4/t6/t7 1,2-fach, t3/t5 1,4-fach), Wechsel an jedem Schnitt;
 * - Frage 1: ohne Emojis; auf "Sam Hawkins" gleitet sein Foto (freigestellt, public/projekte/hardy3/bilder/sam.png) ohne Text
 *   von rechts unten herein,
 *   Galopp auf "reite";
 * - Frage 2: Held, Abenteurer, Gesetzloser erscheinen auf ihren Wörtern, "der Held? Na klar." wählt den Helden;
 * - Frage 3: Theater und Kino erscheinen, auf "noch nie erlebt" fallen sie weg und das Logo kommt. Am Ende das Plakat mit Pfeifen.
 * Emojis: Noto Emoji (Apache 2.0) in public/projekte/entweder/emoji/. Galopp: seine eigene Aufnahme (privat, public/projekte/pls3/sfx/).
 */
import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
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

export const meta = { id: "Hardy3Fragen", durationInFrames: C.DURATION + ENDE_LEN, fps: C.FPS };

/* Zeitpunkte, alle auf ihren Wörtern */
const TITLE_A = C.KEEPS[1].at; // der stille Moment nach dem Hook
const Q1 = C.cue("Welche");
const Q2 = C.cue("Hardy");
const Q3 = C.cue("würdest", Q2) - 6; // "Was würdest …"
const TITLE_B = Q1;

// Frage 1: keine Emojis (sein Wunsch), nur das Namensschild und der Galopp auf "reite"
const SAM = C.cue("Sam", Q1);
const SAM_OUT = C.cue("durch", SAM) + 20;
const REITE = C.cue("reite", SAM);

// Frage 2: drei Möglichkeiten, dann die Antwort
const OPTS = [
  { img: "held", at: C.cue("Held", Q2), x: 90 },
  { img: "abenteuer", at: C.cue("Abenteurer", Q2), x: 400 },
  { img: "schurke", at: C.cue("Gesetzlose", Q2), x: 710 },
];
const ACH = C.cue("Ach", Q2);
const A_HELD = C.cue("Held", ACH);

// Frage 3: Theater und Kino, dann das Live-Hörspiel
const THEATER = C.cue("Theater", Q3);
const KINO = C.cue("Kino", THEATER);
const ABER = C.cue("aber", KINO);
const ERLEBT = C.cue("erlebt", ABER);
const F3 = [
  { img: "theater", at: THEATER, x: 150 },
  { img: "popcorn", at: KINO, x: 650 },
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

/** seine eigene Galopp-Aufnahme (aus seinem Drive): privat in public/projekte/pls3/sfx/, nicht im Repo */
const Fx: React.FC<{ file: string; at: number; volume: number }> = ({ file, at, volume }) => (
  <Sequence from={Math.max(0, Math.round(at))} durationInFrames={60} layout="none">
    <Audio src={staticFile(`projekte/pls3/sfx/${file}`)} volume={volume} />
  </Sequence>
);

const Raum: React.FC<{ at: number; len: number }> = ({ at, len }) => (
  <Sequence from={Math.round(at)} durationInFrames={Math.round(len)} layout="none" name="Raumklang">
    <Audio src={staticFile("projekte/hardy3/sfx/raum.wav")} volume={1} />
  </Sequence>
);

const ramp = (fr: number, at: number, target: number) => interpolate(fr, [at, at + 3], [0, target], clamp);

/** bild=false: nur die Grafiken auf durchsichtigem Grund (für npm run original: das Bild kommt unverändert aus dem Original) */
export const Video: React.FC<{ voice?: boolean; sfx?: boolean; raster?: boolean; bild?: boolean }> = ({ voice = true, sfx = true, raster = false, bild = true }) => {
  const fr = useCurrentFrame();
  const title = fr >= TITLE_A && fr < TITLE_B ? interpolate(fr, [TITLE_B - 4, TITLE_B], [1, 0], clamp) : 0;
  const endIn = interpolate(fr, [ENDE_AT, ENDE_AT + 6], [0, 1], clamp);
  // Frage 2: Held gewählt, die anderen abgewählt
  const q2State = (k: number) => (fr < A_HELD ? 0 : k === 0 ? ramp(fr, A_HELD, 1) : -ramp(fr, A_HELD, 1));
  // Frage 3: Theater und Kino fallen auf "aber" weg
  const q3State = fr < ABER ? 0 : -ramp(fr, ABER, 1);
  return (
    <AbsoluteFill style={{ backgroundColor: bild ? STIL.ink : "transparent" }}>
      {bild && (
        <SplitPerson split={0} zoom={1}>
          <Takes C={C} voice={voice} />
        </SplitPerson>
      )}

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
            <div style={{ fontWeight: 800, fontSize: Math.min(62, fitSize("AN HARDY KRÜGER JR.", 880, 62, 800, 0)), lineHeight: 1.1, marginTop: 36, whiteSpace: "nowrap" }}>
              an Hardy Krüger jr.
            </div>
          </div>
        </AbsoluteFill>
      )}

      <Badge fr={fr} n={1} a={Q1} b={Q2} />
      <Badge fr={fr} n={2} a={Q2} b={Q3} />
      <Badge fr={fr} n={3} a={Q3} b={ENDE_AT} />

      {/* Frage 1: Sam Hawkins, Wildnis, reiten */}
      {/* Frage 1: Sam Hawkins gleitet ohne Text von rechts unten ins Bild, wie die Personen im Beispielvideo (Zauberpark) */}
      {fr >= SAM && fr < SAM_OUT + 5 && (
        <Img
          src={staticFile("projekte/hardy3/bilder/sam.png")}
          style={{
            position: "absolute",
            left: 200,
            top: 1920 - 905,
            width: 760,
            transform: `translateX(${interpolate(fr, [SAM, SAM + 5], [900, 0], { ...clamp, easing: Easing.out(Easing.cubic) }) + interpolate(fr, [SAM_OUT, SAM_OUT + 5], [0, 900], { ...clamp, easing: Easing.in(Easing.cubic) })}px)`,
          }}
        />
      )}

      {/* Frage 2: die drei Möglichkeiten, dann die Antwort */}
      {fr >= OPTS[0].at && fr < Q3 && OPTS.map((o, k) => <Emoji key={o.img} fr={fr} img={o.img} at={o.at} x={o.x} y={1100} size={250} state={q2State(k)} />)}

      {/* Frage 3: Theater und Kino, dann das Live-Hörspiel */}
      {fr >= THEATER && fr < ENDE_AT && F3.map((f) => <Emoji key={f.img} fr={fr} img={f.img} at={f.at} x={f.x} y={1100} size={260} state={q3State} />)}
      {fr >= ERLEBT && fr < ENDE_AT && (
        <Img
          src={staticFile("projekte/entweder/logo/logo1.png")}
          style={{
            position: "absolute",
            left: 540 - 210,
            top: 1030,
            width: 420,
            transform: `scale(${popS(fr, ERLEBT)})`,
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
          <Fx file="hufe.wav" at={REITE} volume={0.1} />
          {OPTS.map((o) => (
            <Sfx key={`o${o.img}`} file="pop.mp3" at={o.at} volume={STIL.sfx * 0.5} />
          ))}
          <Sfx file="tick.mp3" at={A_HELD} />
          {F3.map((f) => (
            <Sfx key={f.img} file="pop.mp3" at={f.at} volume={STIL.sfx * 0.5} />
          ))}
          {/* leiser Raumklang in den Pausen, die das Entrauschen ganz still gemacht hat (sonst Tonloch) */}
          <Raum at={ACH - 12} len={C.cue("klar", ACH) - ACH + 14} />
          <Raum at={ENDE_AT - 16} len={20} />
          <Sfx file="impact.mp3" at={ERLEBT} volume={STIL.sfx * 0.3} />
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
