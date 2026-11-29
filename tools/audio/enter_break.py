"""Original 340 ms key strike / digital tape-stop sound. No sampled music."""
import numpy as np
from scipy.io.wavfile import write
from pathlib import Path
sr=44100
rng=np.random.default_rng(2027)
t=np.arange(int(.34*sr))/sr
# Downward motor brake, a dry mechanical click, then a tiny confirmation ping.
f=48+640*np.exp(-t*26)
phase=2*np.pi*np.cumsum(f)/sr
brake=np.sin(phase)*np.exp(-t*20)*(.55+.1*np.sin(phase*3))
noise=rng.normal(0,1,len(t))
click=(noise-np.roll(noise,1))*.09*np.exp(-t*140)
clack=rng.normal(0,1,len(t))*.08*np.exp(-np.abs(t-.026)*180)
pt=np.maximum(t-.17,0)
ping=(t>=.17)*(.10*np.sin(2*np.pi*1320*pt)+.045*np.sin(2*np.pi*1980*pt))*np.exp(-pt*34)
x=brake+click+clack+ping
x*=np.minimum(1,t/.001)*np.minimum(1,(.34-t)/.025)
x=x/max(1,np.max(np.abs(x))/.75)
write('/tmp/softik-enter-break.wav',sr,(x*32767).astype('int16'))
