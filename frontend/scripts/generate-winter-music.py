"""Render an original gentle winter instrumental for Zenoxi's seasonal player.
Requires NumPy and ffmpeg; no external music, samples, or model APIs.
"""
import math
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 44100
BEAT = 60 / 88
BARS = 12
N = round(SR * BEAT * 4 * BARS)
mix = np.zeros((N, 2), dtype=np.float64)
rng = np.random.default_rng(26)

def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)

def place(samples, beat, pan=.0, gain=.1):
    i = (round(beat * BEAT * SR) + np.arange(len(samples))) % N
    angle = (pan + 1) * np.pi / 4
    np.add.at(mix[:, 0], i, samples * gain * math.cos(angle))
    np.add.at(mix[:, 1], i, samples * gain * math.sin(angle))

def tone(midi, beats, kind):
    t = np.arange(round(SR * BEAT * beats)) / SR
    f = hz(midi)
    if kind == 'bell':
        env = (1-np.exp(-t/.008))*np.exp(-t/0.65)
        signal = sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*d) for a,m,d in
                     [(1,1,.7),(.3,2.01,2.7),(.14,3.97,5),(.07,6.01,9)])
    elif kind == 'pad':
        env = np.minimum(t/.22,1)*np.minimum((t[-1]-t)/.35,1)
        signal = .65*np.sin(2*np.pi*f*t)+.21*np.sin(2*np.pi*f*2.002*t)+.12*np.sin(2*np.pi*f*3*t)
    else:
        env = np.minimum(t/.025,1)*np.exp(-t/.35)*np.minimum((t[-1]-t)/.1,1)
        signal = np.sin(2*np.pi*f*t)+.17*np.sin(2*np.pi*f*2*t)
    return signal*np.maximum(env,0)*np.minimum((t[-1]-t)/.05,1)

# Gentle original harmonic sequence and independent, syncopated bell phrases.
chords = [
 (50,57,62,66,69), (47,54,59,62,66), (43,50,55,59,66), (45,52,57,61,64),
 (50,57,62,64,66), (42,49,54,57,61), (43,50,55,59,64), (45,52,57,59,64),
 (47,54,59,62,66), (43,50,55,59,62), (52,55,59,62,66), (45,52,57,62,64),
]
phrases = [
 [(0.55,78),(1.65,74),(2.7,76),(3.45,81)],
 [(0.25,77),(1.75,78),(2.6,71)],
 [(0.7,74),(1.4,79),(2.35,76),(3.72,78)],
 [(0.35,73),(1.95,76),(3.25,69)],
 [(0.4,74),(1.1,81),(2.2,78),(3.1,76)],
 [(0.75,73),(2,69),(2.8,71)],
 [(0.2,79),(1.35,74),(2.7,76)],
 [(0.5,73),(1.5,74),(3.2,76)],
 [(0.6,78),(1.8,83),(2.6,81)],
 [(0.45,79),(1.45,74),(2.9,71)],
 [(0.55,76),(1.7,78),(3,74)],
 [(0.3,73),(1.35,76),(2.7,69),(3.6,74)],
]
for bar, chord in enumerate(chords):
    base = bar*4
    for i, note in enumerate(chord[1:]):
        place(tone(note, 4.55, 'pad'), base-.15, (-.48+i*.3), .026)
    place(tone(chord[0], 1.7, 'bass'), base, -.10, .09)
    place(tone(chord[1], 1.45, 'bass'), base+2, .07, .065)
    for j,(on,note) in enumerate(phrases[bar]):
        place(tone(note,2.3,'bell'),base+on,(-.3 if j%2==0 else .3),.085)
    for on in [1.5, 3.5]:
        t=np.arange(round(SR*.12))/SR
        shimmer=np.sin(2*np.pi*1450*t+.2*rng.standard_normal(len(t)))*np.exp(-t/.025)
        place(shimmer,base+on,.55,.008)
# Soft circular room reflections keep the loop smooth without a hard reverb cut.
dry=mix.copy()
for delay,level in [(0.057,.09),(.104,.07),(.188,.04),(.311,.025)]:
    mix+=np.roll(dry[:,::-1],round(SR*delay),axis=0)*level
mix=np.tanh(mix*1.7)
mix*=.65/max(1e-6,np.max(np.abs(mix)))
output=Path(__file__).resolve().parent.parent/'public'/'zenoxi-winter-loop.mp3'
with tempfile.TemporaryDirectory() as tmp:
    wav=Path(tmp)/'original.wav'
    with wave.open(str(wav),'wb') as file:
        file.setnchannels(2);file.setsampwidth(2);file.setframerate(SR)
        file.writeframes(np.int16(np.clip(mix,-1,1)*32767).tobytes())
    subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),'-codec:a','libmp3lame','-b:a','96k',
                    '-metadata','title=Zenoxi Winter Glow','-metadata','artist=Zenoxi',str(output)],check=True)
print(output.name,round(N/SR,2),"seconds")
