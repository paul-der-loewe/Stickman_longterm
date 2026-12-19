#!/usr/bin/env python3
"""Tonmischung: Stimme + selbst erzeugte Hintergrundmusik + Geräusche -> work/mix.wav (48 kHz, Stereo, -14 LUFS).

Usage: python3 tools/mix.py projects/<slug> [--musik-db -20] [--ohne-musik] [--ohne-sfx] [--probe 60]
Alles wird hier per Programm erzeugt (keine fremden Dateien, keine Kosten, keine Lizenzfragen):
  Musik     je Abschnitt eine Stimmung, die zum Set passt (Tag = fröhlich, Nacht = Schleichen,
            Untergrund am Anfang = geheimnisvoll, später = Baustellen-Groove, Schluss = Fest).
            Unter der Stimme etwa 20 dB leiser, in Sprechpausen etwas lauter (Ducking).
  Geräusche aus dem Szenenplan: Reißschwenk = Wusch, Schild = Pop, dust = Graben, kick = Rumms,
            exclaim = Ding, question = Boing, sparkle = Glitzern, confetti = Knaller, coins = Münzen,
            hop = Boing, Schild-Texte wie PIEP / KLOPF / BLUBB / KLING bekommen ihr eigenes Geräusch.
  Atmo      Vögel (Tag), Grillen (Nacht), Raumklang + Tropfen (Untergrund).
Braucht: numpy, scipy, ffmpeg. Erst bauen (tools/build_project.py), dann mischen.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
args = sys.argv[1:]
proj = os.path.abspath(args[0])
opt = lambda k, d=None: args[args.index(k) + 1] if k in args else d
MUSIC_DB = float(opt("--musik-db", -20))
PROBE = float(opt("--probe", 0))           # nur die ersten N Sekunden (zum Anhören)
rng = np.random.default_rng(7)

# ---------- Daten ----------
t = open(os.path.join(proj, "web", "scene.js"), encoding="utf-8").read()
SC = json.loads(t[t.index("{"):t.rindex("}") + 1])
SHOTS, FPS = SC["shots"], SC.get("fps", 30)
voice_path = os.path.join(proj, "work", "voice.mp3")
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", voice_path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, np.float32).astype(np.float64)
N = max(len(voice), int(SC["frames"] / FPS * SR) + SR)
if PROBE: N = int(PROBE * SR)
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
T = N / SR

# ---------- Synth-Bausteine ----------
def tt(d): return np.arange(int(d * SR)) / SR
def env(d, a=0.005, dec=0.2):
    x = tt(d); return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / dec)
def noise(d): return rng.standard_normal(int(d * SR))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "bandpass", fs=SR, output="sos"), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, "lowpass", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "highpass", fs=SR, output="sos"), x)
def sweep(f0, f1, d):
    x = tt(d); f = f0 * (f1 / f0) ** (x / d); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def put(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    if i < 0: x, i = x[-i:], 0
    n = min(len(x), len(buf) - i); buf[i:i + n] += g * x[:n]
def hz(m): return 440 * 2 ** ((m - 69) / 12)

def marimba(f, d=0.6):
    x = tt(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x / 0.28) + 0.35 * np.sin(2 * np.pi * 3.98 * f * x) * np.exp(-x / 0.04)) * np.minimum(1, x / 0.002)
def bell(f, d=0.9):
    x = tt(d); return sum(a * np.sin(2 * np.pi * f * k * x) * np.exp(-x / (0.5 / k)) for k, a in [(1, 1), (2.76, 0.4), (5.4, 0.2)])
def pizz(f, d=0.45):
    x = tt(d); fd = f * (1 + 0.02 * np.exp(-x / 0.02)); ph = 2 * np.pi * np.cumsum(fd) / SR
    return (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.exp(-x / 0.16) * np.minimum(1, x / 0.003)
def pad(fs, d):
    x = tt(d); a = np.minimum(1, x / 0.6) * np.minimum(1, (d - x) / 0.6)
    return a * sum(np.sin(2 * np.pi * f * x + i) + 0.3 * np.sin(2 * np.pi * 2.003 * f * x) for i, f in enumerate(fs)) / len(fs)
def kick(g=1.0): return g * sweep(140, 42, 0.32) * env(0.32, 0.001, 0.12)
def snap(): return hp(bp(noise(0.12), 900, 5000), 600) * env(0.12, 0.001, 0.035) * 1.2
def hat(d=0.04): return hp(noise(d), 7000) * env(d, 0.0005, d / 3) * 0.6

# ---------- Musik ----------
BPM = 104; BEAT = 60 / BPM; BAR = 4 * BEAT
# Akkorde als MIDI-Grundton + Dur/Moll
PROG = {"tag": [(60, 0), (57, 1), (53, 0), (55, 0)],        # C  Am F  G
        "gold": [(53, 0), (55, 0), (57, 1), (60, 0)],       # F  G  Am C
        "nacht": [(57, 1), (53, 0), (50, 1), (52, 0)],      # Am F  Dm E
        "geheim": [(50, 1), (58, 0), (55, 1), (57, 0)],     # Dm Bb Gm A
        "bau": [(55, 0), (52, 1), (60, 0), (62, 0)],        # G  Em C  D
        "fest": [(60, 0), (55, 0), (57, 1), (53, 0)]}       # C  G  Am F
def chord(root, minor): return [root, root + (3 if minor else 4), root + 7]

def music_track(mood):
    L = np.zeros(N); R = np.zeros(N); bars = int(T / BAR) + 1
    for b in range(bars):
        t0 = b * BAR; root, mi = PROG[mood][b % 4]; ch = chord(root, mi)
        if mood in ("tag", "gold", "bau", "fest"):
            arp = [ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1], ch[0], ch[1]]
            for k, m in enumerate(arp):
                if mood == "gold" and k % 2: continue
                pan = 0.35 if k % 2 else -0.35; w = marimba(hz(m + 12)) * (0.22 if k else 0.3)
                put(L, w, t0 + k * BEAT / 2, 1 - pan); put(R, w, t0 + k * BEAT / 2, 1 + pan)
            for k in (0, 2): w = pizz(hz(root - 12 + (7 if k else 0))) * 0.5; put(L, w, t0 + k * BEAT); put(R, w, t0 + k * BEAT)
            if mood in ("bau", "fest"):
                for k in (1, 3): w = pizz(hz(root - 12 + 12)) * 0.25; put(L, w, t0 + k * BEAT + BEAT / 2); put(R, w, t0 + k * BEAT + BEAT / 2)
            kicks = (0, 1, 2, 3) if mood in ("bau", "fest") else (0, 2)
            for k in kicks: w = kick(0.55); put(L, w, t0 + k * BEAT); put(R, w, t0 + k * BEAT)
            for k in (1, 3): w = snap() * 0.35; put(L, w, t0 + k * BEAT, 0.8); put(R, w, t0 + k * BEAT, 1.2)
            if mood != "gold":
                for k in range(8): w = hat() * (0.18 if k % 2 else 0.1); put(L, w, t0 + k * BEAT / 2, 1.2); put(R, w, t0 + k * BEAT / 2, 0.8)
            if mood == "fest" and b % 2 == 1:
                for k, m in enumerate([ch[0] + 24, ch[1] + 24, ch[2] + 24]): w = bell(hz(m)) * 0.12; put(L, w, t0 + 3 * BEAT + k * BEAT / 3); put(R, w, t0 + 3 * BEAT + k * BEAT / 3)
        elif mood == "nacht":   # auf Zehenspitzen: staccato Bass, vereinzelte Töne, leises Ticken
            for k in range(8):
                m = root - 12 + (12 if k % 2 else 0); w = pizz(hz(m), 0.2) * (0.45 if k % 2 == 0 else 0.3)
                put(L, w, t0 + k * BEAT / 2); put(R, w, t0 + k * BEAT / 2)
                put(L, hat(0.02) * 0.08, t0 + k * BEAT / 2 + BEAT / 4); put(R, hat(0.02) * 0.08, t0 + k * BEAT / 2 + BEAT / 4)
            for k in (3, 6):
                m = ch[rng.integers(0, 3)] + 24; w = marimba(hz(m)) * 0.16; put(L, w, t0 + k * BEAT / 2, 0.7); put(R, w, t0 + k * BEAT / 2, 1.3)
            put(L, kick(0.35), t0); put(R, kick(0.35), t0)
        else:   # geheim: Flächen + vereinzelte Glockentöne
            w = pad([hz(m) for m in ch], BAR + 0.6) * 0.16; put(L, w, t0 - 0.3); put(R, w, t0 - 0.3)
            w = pizz(hz(root - 12), 1.2) * 0.4; put(L, w, t0); put(R, w, t0)
            for k in rng.choice(8, 2, replace=False):
                m = ch[rng.integers(0, 3)] + 24; w = bell(hz(m)) * 0.07; p = rng.uniform(-0.5, 0.5)
                put(L, w, t0 + k * BEAT / 2, 1 - p); put(R, w, t0 + k * BEAT / 2, 1 + p)
    # etwas Raum
    ir = noise(1.3) * np.exp(-tt(1.3) / 0.35); ir = lp(ir, 5000) * 0.02
    L = L + fftconvolve(L, ir)[:N]; R = R + fftconvolve(R, ir)[:N]
    return np.stack([L, R])

def mood_of(i, S):
    if i >= len(SHOTS) - 8: return "fest"
    if S["set"] == "untergrund": return "bau" if S.get("stage", 7) >= 3 and i > 1 else ("fest" if i <= 1 else "geheim")
    return {"night": "nacht", "golden": "gold"}.get(S.get("light"), "tag")

# Stimmung je Zeitpunkt; kurze Einschübe (< 6 s) behalten die vorherige Stimmung
segs = []
for i, S in enumerate(SHOTS):
    m = mood_of(i, S); a = S["a"] / FPS
    if segs and segs[-1][0] == m: continue
    segs.append([m, a])
clean = []
for k, (m, a) in enumerate(segs):
    nxt = segs[k + 1][1] if k + 1 < len(segs) else T
    if clean and nxt - a < 6 and clean[-1][0] != m: continue
    if clean and clean[-1][0] == m: continue
    clean.append([m, a])
segs = clean

if "--ohne-musik" in args: music = np.zeros((2, N))
else:
    music = np.zeros((2, N)); cache = {}
    for k, (m, a) in enumerate(segs):
        b = segs[k + 1][1] if k + 1 < len(segs) else T
        if m not in cache: cache[m] = music_track(m)
        g = np.zeros(N); i0, i1, xf = int(a * SR), int(b * SR), int(1.2 * SR)
        if i0 >= N: break
        g[i0:min(N, i1)] = 1
        ra = np.arange(xf) / xf
        if k: g[i0:min(N, i0 + xf)] *= ra[:min(xf, N - i0)]
        if i1 < N: e = min(N, i1 + xf); g[i1:e] = (1 - ra)[:e - i1]
        music += cache[m] * g
    # Ducking: unter der Stimme leiser, in Pausen lauter
    w = int(0.05 * SR); ve = np.sqrt(np.convolve(voice ** 2, np.ones(w) / w, "same"))
    act = ve > 0.02
    v_rms = np.sqrt(np.mean(voice[act] ** 2)) if act.any() else 0.1
    m_rms = np.sqrt(np.mean(music[:, act] ** 2)) + 1e-9 if act.any() else np.sqrt(np.mean(music ** 2)) + 1e-9
    base = v_rms * 10 ** (MUSIC_DB / 20) / m_rms
    tgt = np.where(act, 1.0, 10 ** (6 / 20))
    k = int(0.4 * SR); sm = np.convolve(tgt, np.ones(k) / k, "same")   # weich
    music *= base * sm
    fade = np.minimum(1, np.arange(N) / (1.5 * SR)) * np.minimum(1, (N - np.arange(N)) / (3 * SR)); music *= fade

# ---------- Geräusche ----------
def make_whoosh():
    d = 0.45; x = noise(d); out = np.zeros_like(x); n = len(x); parts = 8
    for p in range(parts):
        lo = 300 * 2 ** (p * 0.45); s = slice(p * n // parts, (p + 1) * n // parts + 200)
        out[s] += bp(x, lo, min(lo * 3, 16000))[s]
    return out * np.sin(np.pi * np.arange(n) / n) ** 2 * 0.5
def pop(): return sweep(500, 1300, 0.07) * env(0.07, 0.001, 0.03) * 0.7
def dig():
    x = lp(noise(0.3), 2500) * env(0.3, 0.01, 0.09); th = sweep(110, 50, 0.2) * env(0.2, 0.001, 0.06)
    out = np.zeros(int(0.3 * SR)); out[:len(x)] += x * 0.6; out[:len(th)] += th * 0.6; return out
def boom(): x = sweep(80, 32, 0.7) * env(0.7, 0.002, 0.25); n = lp(noise(0.7), 400) * env(0.7, 0.002, 0.2) * 0.6; return (x + n) * 0.9
def ding(): return bell(1568, 0.8) * 0.4
def boing(): x = tt(0.4); f = 280 + 260 * np.minimum(1, x / 0.25) + 25 * np.sin(2 * np.pi * 18 * x); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(0.4, 0.005, 0.15) * 0.5
def twinkle():
    out = np.zeros(int(0.9 * SR))
    for k, m in enumerate([84, 88, 91, 96]): w = bell(hz(m), 0.5) * 0.18; i = int(k * 0.08 * SR); out[i:i + len(w)] += w[:len(out) - i]
    return out
def popper():
    out = np.zeros(int(1.0 * SR)); b = hp(noise(0.06), 800) * env(0.06, 0.0005, 0.015); out[:len(b)] += b
    for k in range(14): c = hp(noise(0.01), 4000) * env(0.01, 0.0005, 0.003) * 0.4; i = int(rng.uniform(0.05, 0.8) * SR); out[i:i + len(c)] += c
    return out * 0.8
def coins():
    out = np.zeros(int(1.0 * SR))
    for k in range(7):
        f = rng.uniform(2200, 4200); x = tt(0.25); c = (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 1.5 * x)) * np.exp(-x / 0.06) * 0.25
        i = int(rng.uniform(0, 0.7) * SR); out[i:i + len(c)] += c[:len(out) - i]
    return out
def beep(n=1):
    out = np.zeros(int(0.32 * n * SR)); x = tt(0.12); b = np.sign(np.sin(2 * np.pi * 1760 * x)) * 0.12 * np.minimum(1, (0.12 - x) / 0.01)
    for k in range(n): i = int(k * 0.32 * SR); out[i:i + len(b)] += b
    return lp(out, 6000)
def knock(n=2):
    out = np.zeros(int(0.25 * n * SR))
    for k in range(n): x = lp(noise(0.08), 900) * env(0.08, 0.0005, 0.02) + sweep(180, 120, 0.08) * env(0.08, 0.0005, 0.03); i = int(k * 0.25 * SR); out[i:i + len(x)] += x * 0.7
    return out
def blubb():
    out = np.zeros(int(0.9 * SR))
    for k in range(5): f0 = rng.uniform(250, 500); w = sweep(f0, f0 * 2.2, 0.08) * env(0.08, 0.002, 0.03) * 0.4; i = int(k * 0.15 * SR + rng.uniform(0, 0.05) * SR); out[i:i + len(w)] += w
    return out
def rumble(): x = lp(noise(1.4), 120, 4) * np.sin(np.pi * np.arange(int(1.4 * SR)) / (1.4 * SR)) * 3; return x
WHOOSH = make_whoosh()

sfx = np.zeros(N); amb = np.zeros((2, N))
def sfx_at(x, sec, g=1.0): put(sfx, x, sec, g)
for i, S in enumerate(SHOTS):
    a = S["a"] / FPS
    prev = SHOTS[i - 1] if i else None
    if prev and prev["set"] != S["set"] and (S["cam"].get("in") or "whip") == "whip": sfx_at(WHOOSH, a - 0.25, 0.9)
    for e in S.get("fx", []):
        at = e.get("f", S["a"]) / FPS; ty = e["type"]
        if ty == "sign":
            txt = e.get("text", "").upper()
            sfx_at(pop(), at, 0.8)
            if "PIEP" in txt or "PFI" in txt: sfx_at(beep(txt.count("PIEP") or 1), at + 0.1, 0.9)
            elif "KLOPF" in txt: sfx_at(knock(2), at + 0.1)
            elif "BLUBB" in txt: sfx_at(blubb(), at + 0.1)
            elif "KLING" in txt: sfx_at(bell(2093, 0.7) * 0.3, at + 0.1); sfx_at(bell(2093, 0.7) * 0.3, at + 0.45)
            elif "ZITTER" in txt: sfx_at(rumble(), at)
        elif ty == "dust": sfx_at(dig(), at); sfx_at(dig(), at + 0.35, 0.7)
        elif ty == "water": sfx_at(lp(noise(1.6), 2500, 2) * np.sin(np.pi * np.arange(int(1.6 * SR)) / (1.6 * SR)) * 0.5, at); sfx_at(blubb(), at + 0.3, 0.7)
        elif ty == "exclaim": sfx_at(ding(), at)
        elif ty == "question": sfx_at(boing(), at)
        elif ty == "sparkle": sfx_at(twinkle(), at)
        elif ty == "confetti": sfx_at(popper(), at)
        elif ty in ("coins", "bills"): sfx_at(coins(), at + 0.2)
    for kf in S.get("kicks", []): sfx_at(boom(), kf / FPS)
    for A in S.get("actors", []):
        for bt in A.get("beats", []):
            if bt.get("hop"): sfx_at(boing() * 0.6, bt.get("f", S["a"]) / FPS)
    # Atmo je Shot
    b = S["b"] / FPS
    if S["set"] in ("reihenhaus", "street") and S.get("light") in ("day", "golden", None):
        for c in np.arange(a + rng.uniform(0, 2), b, rng.uniform(2.5, 5)):
            f0 = rng.uniform(2800, 4200); x = tt(0.09)
            for k in range(rng.integers(2, 5)):
                w = np.sin(2 * np.pi * np.cumsum(f0 + 900 * np.sin(2 * np.pi * 12 * x)) / SR) * env(0.09, 0.005, 0.04) * 0.05; p = rng.uniform(-0.8, 0.8)
                put(amb[0], w, c + k * 0.11, 1 - p); put(amb[1], w, c + k * 0.11, 1 + p)
    elif S.get("light") == "night":
        for c in np.arange(a, b, 0.9):
            x = tt(0.25); w = np.sin(2 * np.pi * 4600 * x) * (np.sin(2 * np.pi * 30 * x) > 0) * env(0.25, 0.01, 0.2) * 0.02; p = rng.uniform(-0.6, 0.6)
            put(amb[0], w, c + rng.uniform(0, 0.3), 1 - p); put(amb[1], w, c + rng.uniform(0, 0.3), 1 + p)
    elif S["set"] == "untergrund":
        rt = lp(noise(b - a + 0.2), 180) * 0.02; put(amb[0], rt, a); put(amb[1], rt, a)
        if S.get("stage", 7) >= 3.5:
            for c in np.arange(a + rng.uniform(0, 3), b, rng.uniform(3, 6)):
                w = sweep(1400, 2600, 0.05) * env(0.05, 0.001, 0.015) * 0.08; put(amb[0], w, c, 0.7); put(amb[1], w, c, 1.3)

if "--ohne-sfx" in args: sfx[:] = 0; amb[:] = 0
# Geräusche auf die Stimme beziehen: Spitzen etwa 8 dB unter den Stimmspitzen
vp = np.percentile(np.abs(voice), 99.9) + 1e-9; sp = np.percentile(np.abs(sfx[sfx != 0]), 99.9) if np.any(sfx) else 1
sfx *= vp / sp * 10 ** (-8 / 20); amb *= vp / max(1e-9, np.abs(amb).max() or 1) * 10 ** (-24 / 20) if np.any(amb) else 1

mix = np.stack([voice, voice]) + music + np.stack([sfx, sfx]) + amb
out_tmp = os.path.join(proj, "work", "mix_raw.wav"); out = os.path.join(proj, "work", "mix.wav")
pk = mix / max(1e-9, np.abs(mix).max()) * 0.9
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", out_tmp], input=pk.T.astype(np.float32).tobytes(), check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_tmp, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
os.remove(out_tmp)
print("Stimmungen:", ", ".join(f"{m}@{a:.0f}s" for m, a in segs))
print(f"Musik {MUSIC_DB:+.0f} dB unter der Stimme -> {os.path.relpath(out)}  ({N / SR:.1f} s, -14 LUFS)")
