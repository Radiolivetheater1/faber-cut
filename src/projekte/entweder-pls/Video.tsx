/**
 * Entweder oder mit Patrick L. Schmitz, nach dem Schema von "entweder-kk" (Klaus Krückemeyer), nur Emoji-Karten. Hook (Held oder Schurke), Titelkarte, dann pro Frage zwei Fotokarten vor der Brust (Option A auf ihrem Wort, Option B auf
 * ihrem Wort), auf seiner Antwort bekommt die gewählte Karte einen Haken, die andere wird blass. Am Ende das Plakat.
 * Emojis, Logo und Plakat liegen bei "entweder" (public/projekte/entweder/), das Pfeifen in public/musik/.
 */
import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions, clamp, onVideo, popS, punchAt, Sfx, SplitPerson, Takes } from "../../lib/bausteine";
import { autoPunch } from "../../lib/kit";
import { fitSize } from "../../lib/messen";
import { Raster } from "../../lib/raster";
import { createCut } from "../../lib/schnitt";
import { STIL } from "../../lib/stil";
import cut from "./cut.json";

const C = createCut(cut);

/** Endkarte (Plakat) nach dem letzten Wort; null, solange das Bild fehlt */
const ENDE_BILD: string | null = "projekte/entweder/bilder/ende.png";
const ENDE_LEN = 180; // 6 s Plakat mit Musik
const ENDE_AT = C.DURATION;
const MUSIK_VOL = 0.085;

export const meta = { id: "EntwederPLS", durationInFrames: C.DURATION + (ENDE_BILD ? ENDE_LEN : 0), fps: C.FPS };

type Q = { wa: string; wb: string; la: string; lb: string; ia: string; ib: string; ans: [string, 0 | 1 | 2][] };
const QS: Q[] = [
  // Hook: dieselbe Frage wie später, vorgezogen. Seite 2 = beide gewählt ("beides", "unzertrennlich")
  { wa: "Held", wb: "Schurke", la: "Held", lb: "Schurke", ia: "held", ib: "schurke", ans: [["Held", 0], ["Schurke", 2]] },
  { wa: "Pferd", wb: "Eisenbahn", la: "Pferd", lb: "Eisenbahn", ia: "pferd", ib: "eisenbahn", ans: [["Pferd", 0]] },
  { wa: "Pferd", wb: "Postkutsche", la: "Pferd", lb: "Postkutsche", ia: "pferd", ib: "postkutsche", ans: [["Pferd", 0]] },
  { wa: "Pferd", wb: "Planwagen", la: "Pferd", lb: "Planwagen", ia: "pferd", ib: "kutsche", ans: [["Pferd", 2]] },
  { wa: "Pferd", wb: "Laufen", la: "Pferd vor dem Planwagen", lb: "Laufen", ia: "pferd", ib: "laufen", ans: [["Pferd", 0]] },
  { wa: "Winnetou", wb: "Old", la: "Winnetou", lb: "Old Shatterhand", ia: "winnetou", ib: "shatterhand", ans: [["Unzertrennlich", 2]] },
  { wa: "Duell", wb: "Showdown", la: "Duell bei Sonnenaufgang", lb: "Showdown bei Sonnenuntergang", ia: "sonnenuntergang", ib: "aufgang", ans: [["eine", 0], ["andere", 2]] },
  { wa: "Revolver", wb: "Lasso", la: "Revolver", lb: "Lasso", ia: "revolver", ib: "lasso", ans: [["Revolver", 0]] },
  { wa: "Revolver", wb: "Gewehr", la: "Revolver", lb: "Gewehr", ia: "revolver", ib: "gewehr-gezeichnet", ans: [["Gewehr", 1]] },
  { wa: "Gewehr", wb: "Messer", la: "Gewehr", lb: "Messer", ia: "gewehr-gezeichnet", ib: "messer", ans: [["Messer", 1]] },
  { wa: "Messer", wb: "Faust", la: "Messer", lb: "Faust", ia: "messer", ib: "faust", ans: [["Faust", 1]] },
  { wa: "Rache", wb: "Gerechtigkeit", la: "Rache", lb: "Gerechtigkeit", ia: "rache", ib: "gerechtigkeit", ans: [["Gerechtigkeit", 1]] },
  { wa: "Held", wb: "Schurke", la: "Held", lb: "Schurke", ia: "held", ib: "schurke", ans: [["Held", 0], ["Schurke", 2]] },
  { wa: "Verstand", wb: "Bauchgefühl", la: "Verstand", lb: "Bauchgefühl", ia: "verstand", ib: "bauchgefuehl", ans: [["Bauchgefühl", 1]] },
  { wa: "Gold", wb: "Ruhm", la: "Gold", lb: "Ruhm", ia: "gold", ib: "ruhm", ans: [["Gold", 0]] },
  { wa: "Yeehaw", wb: "Peng", la: "Yeehaw", lb: "Peng Peng", ia: "yeehaw", ib: "peng", ans: [["Yeehaw", 0], ["Peng", 2]] },
];

/* Zeitpunkte: jede Karte auf ihrem Wort, jede Wahl auf dem Wort der Antwort */
const T = (() => {
  let after = 0;
  return QS.map((q) => {
    const a = C.cue(q.wa, after);
    const b = C.cue(q.wb, a + 3);
    let p = b + 3;
    const ans = q.ans.map(([w, side]) => {
      const at = C.cue(w, p);
      p = at + 3;
      return { at, side };
    });
    after = p;
    return { a, b, ans };
  });
})();
/* Titelkarte: ab dem Schnitt, mit dem "Entweder oder mit Patrick L. Schmitz" beginnt, bis zur ersten Frage danach */
const TITLE_A = (() => {
  const w = C.W("Entweder");
  return C.KEEPS.find((k) => w >= k.at && w < k.at + k.len)?.at ?? w - 6;
})();
const TITLE_B = T[1].a;
/* K.-o.-Runde: ist Option A der Gewinner der Frage davor, bleibt seine Karte stehen und rutscht nach links,
   der Verlierer fliegt raus, der neue Herausforderer kommt rechts rein */
const KO = QS.map((q, k) => {
  if (k < 2) return null; // Hook und erste Frage nach dem Titel
  const p = QS[k - 1];
  const last = p.ans[p.ans.length - 1][1];
  if (last === 2) return null;
  const win = last === 0 ? p.la : p.lb;
  return win === q.la ? { from: last === 0 ? 60 : 520, loser: last === 0 ? 1 : 0 } : null;
});
const KO_LEN = 7;
const until = (i: number) => (i === 0 ? TITLE_A : i + 1 < T.length ? T[i + 1].a : ENDE_BILD ? ENDE_AT : meta.durationInFrames);
const PUNCH = autoPunch(C);

const CW = 430; // Kartenbreite
const CY_FOTO = 950; // Oberkante der Karten (Brustzone, unter dem Kopf)
const CY_EMOJI = 1010; // Emoji-Fassung etwas tiefer, Untertitel dann darunter (alles über y 1500, der Zone von Instagram)
const IH = 250; // Bildhöhe
const LH = 92; // Beschriftung

const OptionCard: React.FC<{ fr: number; x: number; at: number; label: string; img: string; state: number; until: number; emoji?: boolean; noPop?: boolean; exit?: number }> = ({
  fr,
  noPop = false,
  exit = 0,
  emoji = false,
  x,
  at,
  label,
  img,
  state,
  until: u,
}) => {
  if (fr < at || fr >= u) return null;
  const CY = emoji ? CY_EMOJI : CY_FOTO;
  // state: 0 offen, 1 gewählt, -1 nicht gewählt (Übergang über 3 Frames, berechnet vom Aufrufer)
  const chosen = Math.max(0, state);
  const lost = Math.max(0, -state);
  const fs = Math.min(46, fitSize(label, CW - 36, 46, 800, -0.02));
  const twoLines = fitSize(label, CW - 36, 46, 800, -0.02) < 42;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: CY,
        width: CW,
        background: "#fff",
        borderRadius: 26,
        overflow: "hidden",
        boxShadow: `0 16px 40px rgb(0 0 0 / ${0.35 + 0.15 * chosen})`,
        transform: `translateY(${exit * 140}px) scale(${(noPop ? 1 : popS(fr, at)) * (1 + 0.05 * chosen - 0.04 * lost) * (1 - 0.25 * exit)})`,
        opacity: (1 - 0.55 * lost) * (1 - exit),
        filter: `grayscale(${lost})`,
        outline: chosen > 0 ? `${Math.round(7 * chosen)}px solid #fff` : "none",
        fontFamily: STIL.font,
        color: STIL.ink,
      }}
    >
      {emoji ? (
        <div style={{ width: CW, height: IH, background: STIL.paper, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile(`projekte/entweder/emoji/${img}.png`)} style={{ width: 200, height: 200 }} />
        </div>
      ) : (
        <Img src={staticFile(`projekte/entweder/bilder/${img}.jpg`)} style={{ width: CW, height: IH, objectFit: "cover", display: "block" }} />
      )}
      <div
        style={{
          height: LH,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 18px",
          fontWeight: 800,
          fontSize: twoLines ? 42 : fs,
          lineHeight: 1.05,
          letterSpacing: "-0.02em",
        }}
      >
        {label}
      </div>
      {chosen > 0 && (
        <div
          style={{
            position: "absolute",
            right: 16,
            top: 16,
            width: 76,
            height: 76,
            borderRadius: 38,
            background: STIL.ink,
            color: "#fff",
            fontSize: 50,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${chosen * interpolate(fr, [0, 1], [1, 1])})`,
          }}
        >
          ✓
        </div>
      )}
    </div>
  );
};

/** Zustand einer Seite zur Zeit fr: 1 gewählt, -1 abgewählt, 0 offen, mit 3 Frames Übergang */
const sideState = (fr: number, ans: { at: number; side: number }[], side: number) => {
  const cur = [...ans].reverse().find((a) => fr >= a.at);
  if (!cur) return 0;
  const prev = ans[ans.indexOf(cur) - 1];
  const pick = (s: number) => (s === 2 || s === side ? 1 : -1); // 2 = beide gewählt
  const target = pick(cur.side);
  const from = prev ? pick(prev.side) : 0;
  return interpolate(fr, [cur.at, cur.at + 3], [from, target], clamp);
};

/** Nur die Emoji-Fassung (Noto Emoji, Apache 2.0), wie "EntwederEmoji" */
export const Video: React.FC<{ voice?: boolean; sfx?: boolean; raster?: boolean; emoji?: boolean}> = ({
  voice = true,
  sfx = true,
  raster = false,
  emoji = true,
}) => {
  const fr = useCurrentFrame();
  const CY = emoji ? CY_EMOJI : CY_FOTO;
  const i = T.findIndex((t, k) => fr >= t.a && fr < until(k));
  const q = i >= 0 ? QS[i] : null;
  const t = i >= 0 ? T[i] : null;
  const title = fr >= TITLE_A && fr < TITLE_B ? interpolate(fr, [TITLE_B - 4, TITLE_B], [1, 0], clamp) : 0;
  const endIn = ENDE_BILD ? interpolate(fr, [ENDE_AT, ENDE_AT + 6], [0, 1], clamp) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: STIL.ink }}>
      <SplitPerson split={0} zoom={punchAt(PUNCH, fr)}>
        <Takes C={C} voice={voice} />
      </SplitPerson>

      {/* Titelkarte wie im Beispielvideo: Bild abgedunkelt, ENTWEDER / ODER in Großbuchstaben untereinander */}
      {title > 0 && (
        <AbsoluteFill style={{ backgroundColor: `rgb(14 14 16 / ${0.72 * title})` }}>
          {/* RadioLiveTheater-Logo oben rechts, in der sicheren Fläche (x bis 950, ab y 250) */}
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
            <div style={{ fontWeight: 900, fontSize: 170, letterSpacing: "-0.02em", lineHeight: 0.95 }}>Entweder</div>
            <div style={{ fontWeight: 900, fontSize: 170, letterSpacing: "-0.02em", lineHeight: 0.95 }}>oder</div>
            <div style={{ fontWeight: 800, fontSize: Math.min(62, fitSize("MIT PATRICK L. SCHMITZ", 880, 62, 800, 0)), lineHeight: 1.1, marginTop: 36, whiteSpace: "nowrap" }}>
              mit Patrick L. Schmitz
            </div>
          </div>
        </AbsoluteFill>
      )}

      {q && t && (
        <>
          {KO[i] && fr < t.a + KO_LEN && (
            <OptionCard
              key={`x${i}`}
              fr={fr}
              x={KO[i]!.loser === 0 ? 60 : 520}
              at={T[i - 1].a}
              label={KO[i]!.loser === 0 ? QS[i - 1].la : QS[i - 1].lb}
              img={KO[i]!.loser === 0 ? QS[i - 1].ia : QS[i - 1].ib}
              state={-1}
              until={t.a + KO_LEN}
              emoji={emoji}
              noPop
              exit={interpolate(fr, [t.a, t.a + KO_LEN], [0, 1], clamp)}
            />
          )}
          <OptionCard
            key={`a${i}`}
            fr={fr}
            x={KO[i] ? interpolate(fr, [t.a, t.a + KO_LEN], [KO[i]!.from, 60], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 }) : 60}
            at={t.a}
            label={q.la}
            img={q.ia}
            state={sideState(fr, t.ans, 0)}
            until={until(i)}
            emoji={emoji}
            noPop={!!KO[i]}
          />
          <OptionCard key={`b${i}`} fr={fr} x={520} at={t.b} label={q.lb} img={q.ib} state={sideState(fr, t.ans, 1)} until={until(i)} emoji={emoji} />
          {fr >= t.b && (
            <div
              style={{
                position: "absolute",
                left: 505 - 52,
                top: CY + IH / 2 - 52,
                width: 104,
                height: 104,
                borderRadius: 52,
                background: STIL.ink,
                color: "#fff",
                fontFamily: STIL.font,
                fontWeight: 800,
                fontSize: 34,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transform: `scale(${popS(fr, t.b)})`,
                opacity: t.ans.length && fr >= t.ans[0].at ? interpolate(fr, [t.ans[0].at, t.ans[0].at + 3], [1, 0], clamp) : 1,
              }}
            >
              oder
            </div>
          )}
        </>
      )}

      <Captions C={C} fr={fr} top={emoji ? 1390 : STIL.captionY} off={[[TITLE_A, TITLE_B]]} />

      {ENDE_BILD && fr >= ENDE_AT && (
        <AbsoluteFill style={{ opacity: endIn, transform: `scale(${1.04 - 0.04 * endIn})` }}>
          <Img src={staticFile(ENDE_BILD)} style={{ width: 1080, height: 1920, objectFit: "cover" }} />
        </AbsoluteFill>
      )}

      {sfx && (
        <>
          {T.map((x, k) => (
            <Sfx key={`p${k}`} file="pop.mp3" at={x.a} volume={STIL.sfx * 0.7} />
          ))}
          {T.map((x, k) => (
            <Sfx key={`s${k}`} file="tick.mp3" at={x.ans[x.ans.length - 1].at} />
          ))}
          <Sfx file="whoosh.mp3" at={TITLE_A - 2} volume={STIL.sfx * 0.55} />
        </>
      )}
      {/* Pfeifen unter dem Plakat (eigene Komposition, gemafrei: public/musik/western-entweder.wav), kein O-Ton */}
      {sfx && ENDE_BILD && (
        <Sequence from={ENDE_AT - 1} durationInFrames={ENDE_LEN + 1} layout="none" name="Musik Plakat">
          <Audio
            src={staticFile("musik/western-entweder.wav")}
            volume={MUSIK_VOL}
          />
        </Sequence>
      )}
      {raster && <Raster />}
    </AbsoluteFill>
  );
};
