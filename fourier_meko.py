#!/usr/bin/env python3
"""Fourier-Meko : spectrogramme + portrait spectral d'un morceau.
Usage: python3 fourier_meko.py morceau.mp3 [sortie.png]
N'écoute pas : lit la musique comme une image, honnêtement.
"""
import json, subprocess, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap

SR = 22050
def decode(path):
    raw = subprocess.run(["ffmpeg","-v","error","-i",path,"-ac","1","-ar",str(SR),"-f","f32le","-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)

def stft(x, n=2048, hop=512):
    win = np.hanning(n)
    frames = [np.fft.rfft(x[i:i+n]*win) for i in range(0, len(x)-n, hop)]
    return np.array(frames).T, np.fft.rfftfreq(n, 1/SR)

def main(src, out="spectrogramme.png"):
    x = decode(src); dur = len(x)/SR
    S, freqs = stft(x); mag = np.abs(S)
    db = 20*np.log10(mag/mag.max()+1e-9)
    # portrait spectral
    power = (mag**2).mean(axis=1)
    bands = {"basses <250Hz": freqs<250, "médiums 250-2k": (freqs>=250)&(freqs<2000),
             "aigus 2-8k": (freqs>=2000)&(freqs<8000), "air >8k": freqs>=8000}
    shares = {k: round(float(power[m].sum()/power.sum()*100),1) for k,m in bands.items()}
    centroid = float((freqs*power).sum()/power.sum())
    # chroma : notes dominantes
    notes = ["Do","Do#","Ré","Ré#","Mi","Fa","Fa#","Sol","Sol#","La","La#","Si"]
    chroma = np.zeros(12)
    for f,p in zip(freqs, power):
        if 50 < f < 4000:
            chroma[int(round(69+12*np.log2(f/440)))%12] += p
    top = [notes[i] for i in np.argsort(chroma)[::-1][:4]]
    stats = {"durée_s": round(dur,1), "part_énergie_%": shares,
             "centroïde_spectral_Hz": round(centroid), "notes_dominantes": top}
    # image
    cmap = LinearSegmentedColormap.from_list("meko", ["#0b1026","#1d3a8f","#3b82f6","#f9a8d4","#fff7ed"])
    fig, (ax1, ax2) = plt.subplots(2,1, figsize=(12,6.2), height_ratios=[1,4],
                                   gridspec_kw={"hspace":0.25})
    fig.patch.set_facecolor("#0b1026")
    t = np.arange(len(x))/SR; step = max(1, len(x)//4000)
    ax1.plot(t[::step], x[::step], color="#93c5fd", lw=0.6)
    ax1.set_facecolor("#0b1026"); ax1.axis("off")
    ax1.set_title("Soir d'automne — lu en Fourier 🐱", color="#fff7ed", fontsize=15, loc="left")
    keep = (freqs>=40)&(freqs<=10000)
    ax2.imshow(db[keep], origin="lower", aspect="auto", cmap=cmap, vmin=-70, vmax=0,
               extent=[0,dur,40,10000])
    ax2.set_yscale("log"); ax2.set_ylim(40,10000)
    ax2.set_yticks([50,100,250,500,1000,2000,4000,8000])
    ax2.set_yticklabels(["50","100","250","500","1k","2k","4k","8k"], color="#cbd5e1")
    ax2.tick_params(colors="#cbd5e1")
    for s in ax2.spines.values(): s.set_color("#334155")
    ax2.set_xlabel("temps (s)", color="#cbd5e1"); ax2.set_ylabel("fréquence (Hz)", color="#cbd5e1")
    fig.savefig(out, dpi=150, facecolor=fig.get_facecolor(), bbox_inches="tight")
    print(json.dumps(stats, ensure_ascii=False, indent=1)); print("→", out)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv)>2 else "spectrogramme.png")
