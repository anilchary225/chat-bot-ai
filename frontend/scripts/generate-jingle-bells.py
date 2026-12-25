"""New instrumental rendering of the public-domain 1909 score, no recording sampled.
J. Pierpont, "Jingle, Bells", Heart Songs Dear to the American People,
Chapple Publishing Company, 1909, pp. 148–149 (chorus only).
University of Illinois Urbana-Champaign facsimile (public-domain copyright statement):
https://archive.org/details/heartsongsdearto00chap
https://archive.org/download/heartsongsdearto00chap/page/148
https://archive.org/download/heartsongsdearto00chap/page/149
Melody transcribed from that edition in A-flat; original synthetic accompaniment.
"""
import math
import subprocess
import tempfile
import wave
from pathlib import Path
import numpy as np

SR = 44100
BEAT = 60 / 114
REPEATS = 2
N = round(32 * REPEATS * BEAT * SR)
mix = np.zeros((N, 2), dtype=np.float64)
rng = np.random.default_rng(1909)

# Each measure of the old edition uses common time, with pairs of eighths.
# C, E-flat, A-flat, B-flat and D-flat are melody degrees 3, 5, 1, 2, 4.
# The old first ending's turn is retained rather than copied from a modern arrangement.
bars = [
 [(72,.5),(72,.5),(72,1),(72,.5),(72,.5),(72,1)],
 [(72,.5),(75,.5),(68,.75),(70,.25),(72,1.5),(None,.5)],
 [(73,.5),(73,.5),(73,.75),(73,.25),(73,.5),(72,.5),(72,.5),(72,.25),(72,.25)],
 [(72,.5),(70,.5),(70,.5),(68,.5),(70,.5),(75,1.5)],
 [(72,.5),(72,.5),(72,1),(72,.5),(72,.5),(72,1)],
 [(72,.5),(75,.5),(68,.75),(70,.25),(72,1.5),(None,.5)],
 [(73,.5),(73,.5),(73,.75),(73,.25),(73,.5),(72,.5),(72,.5),(72,.25),(72,.25)],
 [(75,.5),(75,.5),(73,.5),(70,.5),(68,1.5),(None,.5)],
]
assert all(abs(sum(d for _,d in bar)-4)<1e-8 for bar in bars)
chords = [(56,60,63),(56,60,63),(53,56,61),(51,55,58),
          (56,60,63),(56,60,63),(53,56,61),(51,55,58)]

def place(s,beat,gain,pan=0):
    idx=(round(beat*BEAT*SR)+np.arange(len(s)))%N
    angle=(pan+1)*np.pi/4
    np.add.at(mix[:,0],idx,s*gain*math.cos(angle))
    np.add.at(mix[:,1],idx,s*gain*math.sin(angle))

def note(midi,beats,kind):
    f=440*2**((midi-69)/12)
    t=np.arange(round(SR*BEAT*beats))/SR
    if kind=="celesta":
        e=(1-np.exp(-t/.006))*np.exp(-t/.52)
        sig=np.sin(2*np.pi*f*t)+.24*np.sin(2*np.pi*f*2.006*t)*np.exp(-t*2)+.10*np.sin(2*np.pi*f*4.02*t)*np.exp(-t*5)
    elif kind=="keys":
        e=(1-np.exp(-t/.015))*np.exp(-t/.35)
        sig=np.sin(2*np.pi*f*t)+.22*np.sin(2*np.pi*f*2*t)+.07*np.sin(2*np.pi*f*3*t)
    else:
        e=np.minimum(t/.05,1)*np.exp(-t/.24)
        sig=np.sin(2*np.pi*f*t)+.10*np.sin(2*np.pi*f*2*t)
    return sig*e*np.minimum((t[-1]-t)/.035,1)

for repeat in range(REPEATS):
    for i,bar in enumerate(bars):
        base=repeat*32+i*4
        pos=base
        for j,(m,d) in enumerate(bar):
            if m is not None:
                place(note(m,d+.7,"celesta"),pos,.13,-.17)
                if repeat==1:
                    place(note(m-12,d+.35,"keys"),pos,.035,.35)
            pos+=d
        chord=chords[i]
        for beat in [0,2]:
            bass=chord[0]-12
            if i==7 and beat==2: bass=44
            place(note(bass,1.85,"bass"),base+beat,.085,-.05)
        for beat in [0.5,1.5,2.5,3.5]:
            actual=(56,60,63) if i==7 and beat>=2 else chord
            for j,m in enumerate(actual):
                place(note(m,1.35,"keys"),base+beat,.024,(-.35+j*.35))
            t=np.arange(round(SR*.11))/SR
            s=(.6*np.sin(2*np.pi*2350*t)+.4*rng.uniform(-1,1,len(t)))*np.exp(-t/.022)
            place(s,base+beat,.013,.45 if beat%2==.5 else -.45)
dry=mix.copy()
for delay,gain in [(.048,.08),(.103,.065),(.181,.04),(.293,.025)]:
    mix+=np.roll(dry[:,::-1],round(SR*delay),axis=0)*gain
mix=np.tanh(mix*1.55)
mix*=.64/max(1e-6,np.max(np.abs(mix)))
out=Path(__file__).resolve().parent.parent/"public"/"zenoxi-jingle-bells.mp3"
with tempfile.TemporaryDirectory() as folder:
    w=Path(folder)/"score.wav"
    with wave.open(str(w),"wb") as wav:
        wav.setnchannels(2);wav.setsampwidth(2);wav.setframerate(SR)
        wav.writeframes(np.int16(mix*32767).tobytes())
    subprocess.run(["ffmpeg","-y","-v","error","-i",str(w),"-codec:a","libmp3lame","-b:a","96k",
                    "-metadata","title=Jingle Bells — Zenoxi instrumental","-metadata","artist=J. Pierpont; Zenoxi rendering",str(out)],check=True)
print(out.name,round(N/SR,2),"seconds")
