"""Kurzes, eigenes Western-Stück (Gitarre per Karplus-Strong, Galopp-Bass, Holzblock, Pfeifen). Gemafrei: neu komponiert."""
import sys, wave
import numpy as np
SR = 48000
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 3.6
N = int(SR * DUR)
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))

def hz(note):  # "E2" etc.
    names = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}
    n, acc, octv = note[0], note[1:-1], int(note[-1])
    s = names[n] + (1 if acc == "#" else -1 if acc == "b" else 0)
    return 440 * 2 ** ((s + 12 * (octv - 4)) / 12)

def pluck(f, dur, bright=0.5, decay=0.996):
    L = int(SR / f)
    buf = rng.uniform(-1, 1, L)
    buf = np.convolve(buf, np.ones(3) / 3, "same") * (0.6 + bright)
    out = np.empty(int(SR * dur))
    for i in range(len(out)):
        v = buf[i % L]
        out[i] = v
        buf[i % L] = decay * 0.5 * (v + buf[(i + 1) % L])
    # Twang: leichte Obertonbetonung
    return np.tanh(out * 1.6) * 0.7

def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[: N - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    mix[i:i + len(sig), 0] += sig * gain * l
    mix[i:i + len(sig), 1] += sig * gain * r

def woodblock(f):
    t = np.arange(int(SR * 0.06)) / SR
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 70) + 0.3 * rng.uniform(-1, 1, len(t)) * np.exp(-t * 200)

def whistle(f, dur, vib=5.5):
    t = np.arange(int(SR * dur)) / SR
    env = np.minimum(1, t / 0.04) * np.minimum(1, (dur - t) / 0.08)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.012 * np.sin(2 * np.pi * vib * t) * np.minimum(1, t / 0.15))) / SR
    breath = rng.normal(0, 0.03, len(t))
    return (np.sin(ph) + 0.05 * np.sin(2 * ph) + breath) * env

beat = 0.2  # Galopp: lang-kurz-kurz in Achteln
# 1. Auftakt: geschlagener E-Moll-Akkord
for k, n in enumerate(["E2", "B2", "E3", "G3", "B3", "E4"]):
    add(pluck(hz(n), DUR, bright=0.7, decay=0.9975), 0.0 + k * 0.012, 0.32, pan=-0.2 + k * 0.08)
# 2. Galopp-Bass und Holzblock
t = 0.6
while t < DUR - 0.9:
    for off, g in ((0, 1.0), (beat * 0.66, 0.6), (beat, 0.8)):
        add(pluck(hz("E2"), 0.35, bright=0.2, decay=0.99), t + off, 0.5 * g, pan=-0.3)
        add(woodblock(900 if off == 0 else 1250), t + off, 0.18 * g, pan=0.35)
    t += beat * 2
# 3. Melodie (gepfiffen), eigenes Motiv
mel = [("B4", 0.6, 0.25), ("E5", 0.85, 0.25), ("G5", 1.1, 0.2), ("F#5", 1.3, 0.2), ("E5", 1.5, 0.45), ("D5", 1.95, 0.2), ("B4", 2.15, 0.5)]
for n, s, d in mel:
    add(whistle(hz(n), d), s, 0.22, pan=0.1)
# 4. Schluss: Akkord mit Tremolo
for rep in range(5):
    for k, n in enumerate(["E3", "B3", "E4", "G4"]):
        add(pluck(hz(n), 0.5, bright=0.5, decay=0.995), 2.6 + rep * 0.07 + k * 0.004, 0.16 * (1 - rep * 0.12), pan=0.15)
add(pluck(hz("E2"), 1.2, bright=0.3, decay=0.997), 2.6, 0.45, pan=-0.2)
# Hall (einfach, ein paar Echos) und Ausblendung
wet = np.zeros_like(mix)
for d, g in ((0.031, 0.35), (0.047, 0.3), (0.073, 0.25), (0.11, 0.2), (0.17, 0.12)):
    i = int(d * SR); wet[i:] += mix[:-i] * g
mix = mix + 0.5 * wet[:, ::-1]
tt = np.arange(N) / SR
mix *= np.minimum(1, (DUR - tt) / 0.7)[:, None]
mix *= np.minimum(1, tt / 0.005)[:, None]
mix = mix / np.max(np.abs(mix)) * 0.7
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print("ok", DUR)
