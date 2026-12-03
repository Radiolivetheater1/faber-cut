/** Dritte Fassung von "entweder": Emoji-Version, unter dem Plakat ruhige Klaviermusik statt Pfeifen
 *  (Chopin, Nocturne G-Dur op. 37 Nr. 2, gespielt von Olga Gurevich für Musopen, CC0). */
import type React from "react";
import { meta as base, Video as Base } from "../entweder/Video";

export const meta = { ...base, id: "EntwederEmojiRuhig" };
export const Video: React.FC<{ voice?: boolean; sfx?: boolean; raster?: boolean }> = (p) => (
  <Base {...p} emoji musik="ruhig" />
);
