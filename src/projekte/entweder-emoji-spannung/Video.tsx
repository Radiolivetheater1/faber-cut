/** Vierte Fassung von "entweder": Emoji-Version, unter dem Plakat der Schluss von Griegs "In der Halle des Bergkönigs"
 *  (Musopen, Public Domain Mark): schnelle Läufe, Generalpause, Crescendo, Schlussakkord. */
import type React from "react";
import { meta as base, Video as Base } from "../entweder/Video";

export const meta = { ...base, id: "EntwederEmojiSpannung" };
export const Video: React.FC<{ voice?: boolean; sfx?: boolean; raster?: boolean }> = (p) => (
  <Base {...p} emoji musik="spannung" />
);
