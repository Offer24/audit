"""Describe the original A01 audio, not the lion's intent or a call classifier.
Usage: python analyze_lion.py Lionroar.wav > lion-audio.json
Requires NumPy and SciPy. Half-overlapped frames, Hann-window spectrum via scipy.periodogram.
"""
import sys, json, hashlib
from pathlib import Path
from scipy.io import wavfile
from scipy.signal import periodogram
import numpy as np
p=Path(sys.argv[1]); fs,y=wavfile.read(p)
assert y.ndim == 1 and fs >= 2000, 'A01 is expected to be mono, >=2kHz'
y=y.astype(float)
w=round(.25*fs); hop=round(.125*fs); bands=[(20,100),(100,300),(300,1000)]; energy=np.zeros(len(bands)); rows=[]
for i in range(0,len(y)-w+1,hop):
 f,P=periodogram(y[i:i+w],fs=fs,window='hann',detrend='constant',scaling='spectrum'); vals=np.asarray([P[(f>=l)&(f<h)].sum() for l,h in bands]); energy+=vals
 mask=(f>=20)&(f<1000); rows.append(dict(time_s=round((i+w/2)/fs,3),band_power=sum(vals),spectral_peak_hz=float(f[mask][np.argmax(P[mask])])))
power=np.array([a['band_power'] for a in rows]); ref=max(power); high_energy=[{**a,'relative_db':float(10*np.log10(a['band_power']/ref))} for a in sorted(rows,key=lambda a:a['band_power'],reverse=True)[:5]]
print(json.dumps(dict(id='A01',source='https://commons.wikimedia.org/wiki/File:Lionroar.wav',media_url='https://upload.wikimedia.org/wikipedia/commons/d/d3/Lionroar.wav',license='CC BY 4.0',authors='Jonathan Growcott, Alex Lobora, Andrew Markham, Charlotte E. Searle, Johan Wahlström, Matthew Wijers, Benno I. Simmons',sha256=hashlib.sha256(p.read_bytes()).hexdigest(),sample_rate_hz=fs,frames=len(y),duration_s=len(y)/fs,window_s=w/fs,hop_s=hop/fs,n_windows=len(rows),frequency_resolution_hz=fs/w,band_energy=[dict(lower_hz=a,upper_hz_excluded=b,pct_in_20_to_1000_hz=round(float(q/energy.sum()*100),3)) for (a,b),q in zip(bands,energy)],strongest_overlapping_windows=high_energy,limitations='Summed relative file power in the stated bands only. Spectral peak is not a fundamental-frequency estimate. Consecutive windows overlap, can be from the same call, and are not independent or call counts. No behavioral meaning assigned.'),ensure_ascii=False,indent=2))
