import argparse, json, subprocess
import numpy as np
import librosa
import soundfile as sf
from scipy.signal import resample_poly
from pathlib import Path
parser=argparse.ArgumentParser(description='Assemble the SSP SOFT sonic logo from a Controlla arrangement and a recorded bark.')
parser.add_argument('--controlla',type=Path,required=True)
parser.add_argument('--bark',type=Path,required=True)
parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args()
args.output.mkdir(parents=True,exist_ok=True)
sr=48000
sample,rate=sf.read(args.bark);sample=sample.mean(axis=1) if sample.ndim>1 else sample
sample=librosa.resample(sample,orig_sr=rate,target_sr=sr)
# Keep the attack and body of one recorded bark.
bark=sample[int(.03*sr):int(.30*sr)].copy()
bark/=max(.001,np.max(np.abs(bark)));bark[:480]*=np.linspace(0,1,480);bark[-1200:]*=np.linspace(1,0,1200)
bellTimes=[.18,.413,.645,.878,1.343]
barkTimes=[1.808,2.506,2.971,3.32,3.668,4.133]
duration=5.6
out=np.zeros((int(duration*sr),2))
def add(x,t,gain=.4,pan=0):
 n=int(t*sr);k=min(len(x),len(out)-n)
 out[n:n+k,0]+=x[:k]*gain*(1-pan*.3);out[n:n+k,1]+=x[:k]*gain*(1+pan*.3)
def bell(midi,seconds=1.2):
 t=np.arange(int(seconds*sr))/sr;f=440*2**((midi-69)/12)
 return (np.sin(2*np.pi*f*t)*np.exp(-t*4)+.26*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*8)+.09*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*16))*np.minimum(1,t/.004)
for i,t in enumerate(bellTimes):add(bell(79),t,.30,(-1)**i*.5);add(bell(67),t,.07)
for i,t in enumerate(barkTimes):
 target=[60,55,60,55,60,55][i]; semitones=12*np.log2((440*2**((target-69)/12))/150.92)
 tuned=librosa.effects.pitch_shift(bark,sr=sr,n_steps=semitones)
 add(tuned,t,.38,(-1)**i*.15);add(bell(target+24,.55),t,.09)
for note in [60,64,67,72]:add(bell(note,1.1),4.5,.07)
# Controlla arrangement under the exact bell-and-bark motif.
from scipy.signal import butter,sosfilt
bed,bed_sr=sf.read(args.controlla)
bed=librosa.resample(bed[:int(5.6*bed_sr)].T,orig_sr=bed_sr,target_sr=sr).T
bed=bed[:len(out)]
bed=sosfilt(butter(2,2700,fs=sr,output='sos'),bed,axis=0)
envelope=np.minimum(1,np.arange(len(bed))/(sr*.07))*np.clip((5.45-np.arange(len(bed))/sr)/.75,0,1)
bed*=envelope[:,None]
bed*=.045/max(.001,np.sqrt(np.mean(bed**2)))
out[:len(bed)]+=bed
# Gentle short room around individual accents.
for delay,level in [(int(.073*sr),.10),(int(.127*sr),.07)]:out[delay:]+=out[:-delay].copy()*level
out[-int(.25*sr):]*=np.linspace(1,0,int(.25*sr))[:,None]
out*=.8/max(.8,np.max(np.abs(out)))
sf.write(args.output/'softik-new-year-logo.wav',out,sr,subtype='PCM_24')

score={'duration':duration,'settleAt':4.55,'cues':[]}
for i,t in enumerate(bellTimes):score['cues'].append({'time':t,'kind':'bell','duration':.24,'yaw':(-1)**i*.17})
for i,t in enumerate(barkTimes):score['cues'].append({'time':t,'kind':'bark','duration':.24,'yaw':(-1)**(i+1)*.23})
(args.output/'audio-logo.json').write_text(json.dumps(score,indent=2))
print('Guide duration',len(out)/sr,'peak',np.max(np.abs(out)))

subprocess.run(['ffmpeg','-y','-v','error','-i',str(args.output/'softik-new-year-logo.wav'),'-af','loudnorm=I=-16:TP=-1.5:LRA=7','-ar','48000','-c:a','libmp3lame','-b:a','192k',str(args.output/'softik-new-year-logo.mp3')],check=True)
