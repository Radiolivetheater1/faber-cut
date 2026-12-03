/** Zweite Fassung von "entweder": derselbe Schnitt, Emojis statt Fotos (Emojis: Noto Emoji von Google, Apache 2.0). */
import type React from "react";
import { meta as base, Video as Base } from "../entweder/Video";

export const meta = { ...base, id: "EntwederEmoji" };
export const Video: React.FC<{ voice?: boolean; sfx?: boolean; raster?: boolean }> = (p) => <Base {...p} emoji />;
