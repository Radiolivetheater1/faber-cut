"""Baut aus einer Schnitt-Datei (die Sätze als Text, in der gewünschten Reihenfolge) die cut.json für Remotion.

    npm run schnitt -- src/projekte/<projekt>/schnitt.json

Ablauf: jeder Satz wird am Transkript ausgerichtet (Wörter, die im Text fehlen, fliegen raus: Füllwörter, Versprecher,
ein "Dann,"), dann werden Pausen ab "min_gap" herausgeschnitten. Die Wörter für Untertitel und Grafiken kommen direkt
aus dem ausgerichteten Transkript, in Quell-Sekunden, also auf den Frame genau. Am Ende prüft das Skript, ob die
Untertitel Wort für Wort dem gewählten Text entsprechen, ob die Reihenfolge stimmt und ob es Mini-Schnitte gibt.

Schnitt-Datei (JSON):
{
  "projekt": "tag5", "sprache": "de", "fps": 30,
  "pausen": {"min_gap": 0.3, "pre": 0.04, "post": 0.06},
  "start": {"ab": 9.3},                    optional: das Video beginnt früher (z. B. das Handy wird hingestellt)
  "saetze": [ {"take": "t1", "ab": 10.4, "text": "So lässt du jedes Video von Claude schneiden."}, ... ],
     pro Satz optional: "pausen": {"pre": 0.06, "post": 0.08}   eigene Pausen für diesen Satz (z. B. kürzer vor einer
                                       schnellen Antwort, länger vor einer Pointe)
                        "bis": 12.3   der Satz läuft bis zu dieser Sekunde im Take weiter (stilles Bild für
                                       Geräusche oder eine Grafik nach dem letzten Wort)
                        "halt": {"take": "t4", "ab": 11.3, "bis": 12.3}   nach dem Satz ein stilles Stück (Platz für
                                       Geräusche oder eine Grafik; ein anderer Take wirkt wie ein Kamerawechsel)
                        "ganz": true   keine Pausen herausschneiden (der Satz bleibt, wie er gesprochen ist)
                        "stumm": [[114.42, 114.65]]   Quell-Sekunden leise machen statt schneiden (ein "äh" in
                                       einem ganzen Satz: das Bild läuft weiter, kein Sprung)
  "ende": {"bis": 86.95},                  optional: der letzte Satz läuft weiter (das Bild bleibt unter der Endgrafik)
  "ende": {"halt": {"take": "t3", "ab": 125.95, "bis": 126.75}}   optional statt "bis": ein stilles Stück als Halt
                                           nach dem letzten Wort (z. B. das Lächeln nach dem Satz, wenn danach
                                           noch etwas gesagt wird, das nicht ins Video soll)
  "korrekturen": [["t1", 47.2, "Drive.", "Drive.“"], ["t1", 40.56, "dass", ""]],   Untertitel: "" nimmt ein Wort raus
  "jcut": {"aus": [3], "an": []}           optional: J-Cut auf Schnittstück i erzwingen oder verbieten
}
"ab" ist die Sekunde im Take, ab der der Satz gesucht wird (kurz vor seinem ersten Wort). Ein Satz kann beliebig
umgestellt werden (z. B. der Follow-Aufruf ans Ende): einfach in der Liste verschieben.
"""
import json
import os
import sys

import numpy as np

from frames import frame
from fclib import ROOT, WARNUNGEN, Take, build_pages, is_filler, norm, ranges_for, tight

spec_path = sys.argv[1]
spec = json.load(open(spec_path, encoding="utf-8"))
P = spec["projekt"]
LANG = spec.get("sprache", "de")
FPS = spec.get("fps", 30)
gap = {"min_gap": 0.3, "pre": 0.04, "post": 0.06, **spec.get("pausen", {})}
tid = lambda take: f"{P}/{take}"
f = lambda s: frame(s, FPS)

# 1. Sätze -> Schnittstücke
keeps, chosen = [], set()     # chosen: die Wörter aus dem Text (ein Schnitt in eine Lücke kann ein Nachbarwort streifen)
for si, s in enumerate(spec["saetze"]):
    t = tid(s["take"])
    for a, b, ws in ranges_for(t, s["text"], LANG, start=s.get("ab", 0.0)):
        chosen.update((t, w["start"]) for w in ws)
        for u, v in ([(a, b)] if s.get("ganz") else tight(t, a, b, LANG, **{**gap, **s.get("pausen", {})})):
            k = {"src": t, "from": u, "to": v, "satz": si}
            stumm = [r for r in s.get("stumm", []) if u <= r[0] < v]
            if stumm:
                k["stumm"] = stumm
            keeps.append(k)
    if "bis" in s:                            # der Satz läuft bis zu dieser Quell-Sekunde (Platz für Geräusche, Grafik)
        keeps[-1]["to"] = s["bis"]
    if "halt" in s:                           # danach ein stilles Stück (anderer Take = Kamerawechsel), Platz für Geräusche
        h = s["halt"]
        keeps.append({"src": tid(h["take"]), "from": h["ab"], "to": h["bis"], "satz": si, "jcut": False})
if "start" in spec:
    k0 = keeps[0]
    if spec["start"]["ab"] >= k0["from"]:
        raise SystemExit(f"start.ab ({spec['start']['ab']}) muss vor dem ersten Wort liegen ({k0['from']:.2f} s)")
    k0["from"] = spec["start"]["ab"]
if "bis" in spec.get("ende", {}):
    keeps[-1]["to"] = spec["ende"]["bis"]
if "halt" in spec.get("ende", {}):
    h = spec["ende"]["halt"]
    keeps.append({"src": tid(h["take"]), "from": h["ab"], "to": h["bis"], "satz": len(spec["saetze"]), "jcut": False})
for a, b in zip(keeps, keeps[1:]):            # derselbe Take, wenige ms Überlappung: nie einen Laut doppelt spielen
    if a["src"] == b["src"] and b["from"] < a["to"] <= b["to"]:
        b["from"] = a["to"]
# Freier Raumklang an jedem Schnitt (Sekunden, höchstens 0,1): so weit darf der Ton für die Überblendung über das
# Stück hinaus laufen, ohne einen Laut anzuspielen ("vor" = vor dem Anfang, "nach" = nach dem Ende). Gemessen am Pegel
# (Whisper lässt Wörter oft länger enden als den Laut), begrenzt durch das nächste Wort im Transkript.
def quiet_run(tk, t, step):
    db = tk.db()
    thr = float(np.percentile(db, 90)) - 24
    n = 0
    while n < 10:
        i = int(round(t * 100)) + (n if step > 0 else -n - 1)
        if i < 0 or i >= len(db) or db[i] >= thr:
            break
        n += 1
    return max(0.0, n * 0.01 - 0.01)


for k in keeps:
    tk = Take.get(k["src"])
    nxt = min((w["start"] for w in tk.words if w["start"] > k["to"] + 0.01), default=k["to"] + 1)
    prv = max((w["end"] for w in tk.words if w["end"] < k["from"] - 0.01), default=k["from"] - 1)
    k["nach"] = round(min(quiet_run(tk, k["to"], 1), max(0.0, nxt - k["to"] - 0.03)), 3)
    k["vor"] = round(min(quiet_run(tk, k["from"], -1), max(0.0, k["from"] - prv - 0.03)), 3)
for i in spec.get("jcut", {}).get("aus", []):
    keeps[i]["jcut"] = False
for i in spec.get("jcut", {}).get("an", []):
    keeps[i]["jcut"] = True

# 2. Wörter aus dem (ausgerichteten) Transkript, in der Reihenfolge des Schnitts
words, at, used = [], 0, set()
for ki, k in enumerate(keeps):
    tk = Take.get(k["src"])
    for wi, w in enumerate(tk.words):
        if (k["src"], wi) in used or is_filler(w["text"], LANG) or (k["src"], w["start"]) not in chosen:
            continue
        if k["from"] - 0.03 <= w["start"] <= k["to"] - 0.02:
            used.add((k["src"], wi))
            words.append({"text": w["text"], "_orig": w["text"], "src": k["src"], "start": round(w["start"], 3),
                          "end": round(min(w["end"], k["to"]), 3), "_k": ki,
                          "_t0": (at + f(w["start"]) - f(k["from"])) / FPS,
                          "_t1": (at + f(min(w["end"], k["to"])) - f(k["from"])) / FPS})
    at += f(k["to"]) - f(k["from"])
for take, sec, von, zu in spec.get("korrekturen", []):
    cand = [w for w in words if w["src"] == tid(take) and w["text"] == von and abs(w["start"] - sec) < 0.6]
    if not cand:
        raise SystemExit(f"korrekturen: kein Wort {von!r} bei {sec} s in {take}")
    min(cand, key=lambda w: abs(w["start"] - sec))["text"] = zu
# 3. Prüfungen (gegen den Text des Transkripts, vor den Korrekturen)
problems = []
for si, s in enumerate(spec["saetze"]):
    want = [norm(x) for x in s["text"].split() if norm(x) and not is_filler(x, LANG)]
    got = [norm(w["_orig"]) for w in words if keeps[w["_k"]]["satz"] == si]
    if want != got:
        problems.append(f"Satz {si + 1}: Untertitel weichen vom Text ab\n   Text:       {' '.join(want)}\n"
                        f"   Untertitel: {' '.join(got)}")
for a, b in zip(words, words[1:]):
    if a["src"] == b["src"] and b["start"] < a["start"] and a["_k"] == b["_k"]:
        problems.append(f"Reihenfolge: {a['text']!r} ({a['start']}) vor {b['text']!r} ({b['start']})")
for i, k in enumerate(keeps):
    n = sum(1 for w in words if w["_k"] == i)
    if k["to"] - k["from"] < 0.8 and 0 < n < len(spec["saetze"][k["satz"]]["text"].split()):
        problems.append(f"Mini-Schnitt: Stück {i} ({k['from']:.2f}-{k['to']:.2f} s, {n} Wörter) ist kürzer als 0,8 s")

# 4. Untertitel-Seiten und Ausgabe
words = [w for w in words if w["text"]]
pages = build_pages([{"text": w["text"], "t0": w["_t0"], "t1": w["_t1"]} for w in words], LANG)
out = {
    "projekt": P, "fps": FPS, "sprache": LANG,
    "keeps": [{k2: v for k2, v in k.items() if k2 != "satz"} for k in keeps],
    "words": [{k2: v for k2, v in w.items() if not k2.startswith("_")} for w in words],
    "pages": [len(p) for p in pages],
}
dst = os.path.join(os.path.dirname(os.path.abspath(spec_path)), "cut.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
aligned = all(Take.get(tid(t)).aligned for t in {s["take"] for s in spec["saetze"]})
print(f"{len(keeps)} Schnittstücke, {len(words)} Wörter, {len(pages)} Untertitel-Seiten, {at / FPS:.2f} s -> "
      f"{os.path.relpath(dst, ROOT)}")
if not aligned:
    print("Hinweis: Wortzeiten sind von Whisper (bis 0,3 s daneben). Für Grafiken auf dem Wort erst tools/align.py.")
for w in dict.fromkeys(WARNUNGEN):
    print("HINWEIS:", w)
for p in problems:
    print("PRÜFEN:", p)
sys.exit(1 if problems else 0)
