"""Eigener Western-Duell-Sound, auf Wunsch nur noch das Pfeifen im Canyon-Hall. Ursprünglich (Stil Italo-Western, eigene Töne): Glocke, tiefe Twang-Gitarre mit Tremolo,
dunkler Klangteppich, einsames Pfeifen, großer Canyon-Hall. Gemafrei, weil neu komponiert."""
import sys, wave
import numpy as np
SR = 48000
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 3.6
TAIL = 1.5
N = int(SR * (DUR + TAIL))
rng = np.random.default_rng(11)
dry = np.zeros((N, 2))
t_all = np.arange(N) / SR

def hz(note):
    names = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}
    n, acc, o = note[0], note[1:-1], int(note[-1])
    return 440 * 2 ** ((names[n] + (1 if acc == "#" else -1 if acc == "b" else 0) + 12 * (o - 4)) / 12)

def add(sig, t, gain, pan=0.0):
    i = int(t * SR); sig = sig[: N - i]
    dry[i:i + len(sig), 0] += sig * gain * np.cos((pan + 1) * np.pi / 4)
    dry[i:i + len(sig), 1] += sig * gain * np.sin((pan + 1) * np.pi / 4)

def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / np.sqrt(1 + (f / fc) ** 4), len(x))

def highpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / np.sqrt(1 + (fc / np.maximum(f, 1)) ** 4), len(x))

def twang(f, dur, bend=0.0):
    """E-Gitarre mit Federhall-Charakter: obertonreich, Tremolo, leichtes Bending nach unten am Ende"""
    t = np.arange(int(SR * dur)) / SR
    fr = f * (1 - bend * np.clip((t - dur * 0.55) / (dur * 0.45), 0, 1))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = sum(np.sin(k * ph) * (0.9 ** k) / k ** 0.6 for k in range(1, 14))
    x = np.tanh(2.2 * x)  # leicht angezerrt
    env = np.exp(-t * 1.1) * np.minimum(1, t / 0.004)
    trem = 1 - 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * 6.5 * t))
    return highpass(lowpass(x * env * trem, 3600), 180)

def whistle(f, dur, slide_from=None):
    t = np.arange(int(SR * dur)) / SR
    base = np.full_like(t, f)
    if slide_from:
        base = f + (slide_from - f) * np.exp(-t / 0.06)
    vib = 1 + 0.018 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.25) / 0.3, 0, 1)
    ph = 2 * np.pi * np.cumsum(base * vib) / SR
    env = np.minimum(1, t / 0.05) * np.minimum(1, (dur - t) / 0.12)
    return (np.sin(ph) + 0.04 * np.sin(2 * ph)) * env + lowpass(rng.normal(0, 0.05, len(t)), 6000) * env

def bell(f, dur):
    t = np.arange(int(SR * dur)) / SR
    parts = [(1, 1, 1.0), (2.76, 0.5, 1.6), (5.4, 0.25, 2.5), (8.93, 0.12, 3.5), (0.5, 0.35, 0.8)]
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in parts) * np.minimum(1, t / 0.002)

def pad(f, dur):
    t = np.arange(int(SR * dur)) / SR
    x = sum(np.sin(2 * np.pi * f * m * t + rng.uniform(0, 6)) * a for m, a in ((1, 1), (1.5, 0.5), (2, 0.35), (1.003, 0.6)))
    env = np.clip(t / 1.2, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)
    return highpass(x * env, 160)

# Klangteppich (A-Moll, tief) schwillt an
# (raus: zu synthetisch) add(pad(hz("A2"), DUR + 0.6), 0.0, 0.05, pan=0.0)
# Glocke auf die Eins
# (raus: zu synthetisch) add(bell(hz("A4"), 3.0), 0.0, 0.22, pan=0.25)
# Twang-Gitarre: tiefes A, dann E mit Bending
# (raus: zu synthetisch) add(twang(hz("A2"), 1.6), 0.02, 0.30, pan=-0.35)
# (raus: zu synthetisch) add(twang(hz("E3"), 2.2, bend=0.03), 1.55, 0.28, pan=-0.35)
# Einsames Pfeifen, eigenes Motiv: lang - kurz - lang, dann der Ton fällt
add(whistle(hz("E5"), 0.95, slide_from=hz("D5")), 0.12, 0.20, pan=0.2)
add(whistle(hz("A5"), 0.28), 1.09, 0.20, pan=0.2)
add(whistle(hz("G5"), 0.30), 1.37, 0.20, pan=0.2)
add(whistle(hz("E5"), 1.25, slide_from=hz("F5")), 1.67, 0.20, pan=0.2)
# Antwort-Phrase (für das längere Plakat, 6 s)
if DUR > 4.5:
    add(whistle(hz("B4"), 0.85, slide_from=hz("A4")), 3.15, 0.18, pan=0.2)
    add(whistle(hz("D5"), 0.26), 4.05, 0.18, pan=0.2)
    add(whistle(hz("C5"), 0.26), 4.31, 0.18, pan=0.2)
    add(whistle(hz("A4"), 1.05, slide_from=hz("B4")), 4.57, 0.18, pan=0.2)

# Canyon-Hall: Faltung mit 2,6 s abklingendem Rauschen, Echo bei 0,38 s
L = int(SR * 2.6); tt = np.arange(L) / SR
ir = rng.normal(0, 1, (L, 2)) * np.exp(-tt * 2.6)[:, None]
for c in range(2):
    ir[:, c] = highpass(ir[:, c], 250)
ir[int(0.38 * SR)] += 0.35
ir[int(0.77 * SR)] += 0.15
wet = np.zeros_like(dry)
for c in range(2):
    n = 1 << int(np.ceil(np.log2(N + L)))
    wet[:, c] = np.fft.irfft(np.fft.rfft(dry[:, c], n) * np.fft.rfft(ir[:, c], n), n)[:N]
wet /= np.max(np.abs(wet)) + 1e-9
mix = dry / (np.max(np.abs(dry)) + 1e-9) + 0.55 * wet
mix *= np.minimum(1, (DUR + TAIL - t_all) / (TAIL + 0.3))[:, None]
mix = mix[: int(SR * DUR)]
mix *= np.minimum(1, (DUR - t_all[: len(mix)]) / 0.6)[:, None]
mix = mix / np.max(np.abs(mix)) * 0.7
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print("ok")
