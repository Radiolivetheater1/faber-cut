/**
 * Mein Schnittstil in Zahlen (angelegt beim Onboarding am 2026-12-02). Keine Akzentfarbe: das gesprochene Wort und
 * Hervorhebungen bleiben weiß. Was anders sein soll, sag Claude: es trägt den Wunsch hier und in
 * .claude/skills/faber-cut/stil.md ein.
 */
import zonen from "./zonen.json";

const [sx0, sy0, sx1, sy1] = zonen.sicher;

export const STIL = {
  /** Schrift (Geist liegt in public/fonts, Lizenz: SIL OFL) */
  font: "Geist, system-ui, sans-serif",
  mono: "Geist Mono, ui-monospace, monospace",
  /** Akzent für das gesprochene Wort und Hervorhebungen (keine Akzentfarbe gewünscht: weiß) */
  yellow: "#FFFFFF",
  ink: "#14161A",
  green: "#1F9D6B",
  red: "#E5484D",
  paper: "#F4F1EA",
  line: "#D9D4CA",
  muted: "#6B675F",
  /** kein Filter auf den Takes: das Bild bleibt wie gedreht ("Keine Filter verwenden! Lass die Datei im Original", 2026-12-07) */
  grade: "none",
  /** sichere Fläche (1080x1920): alles, was etwas bedeutet, liegt hier, frei von den Knöpfen von TikTok und Instagram
   * (die Zonen stehen in zonen.json; npm run raster und <Raster /> zeichnen sie ein) */
  safe: { left: sx0, top: sy0, width: sx1 - sx0, bottom: sy1 },
  /** Untertitel: y im Vollbild, Größe */
  captionY: 1340,
  captionSize: 76,
  /** Untertitel im Splitscreen (auf der Naht) */
  captionYSplit: 872,
  captionSizeSplit: 64,
  /** Lautstärke der Soundeffekte (immer deutlich unter der Stimme) */
  sfx: 0.16,
  /** kleinste Schrift in Grafiken (px): darunter ist es auf dem Handy nicht lesbar */
  minText: 42,
};
