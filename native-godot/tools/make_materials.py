"""Seamless original albedo, normal and roughness maps, generated offline."""
import numpy as np
from PIL import Image,ImageDraw
from pathlib import Path
P=Path(__file__).resolve().parent.parent/'assets'; P.mkdir(exist_ok=True)
N=256; rng=np.random.default_rng(19); y,x=np.mgrid[:N,:N]
def noise(k):
 a=rng.random((k,k)); a=np.tile(a,(3,3))
 im=Image.fromarray((a*255).astype('uint8')).resize((N*3,N*3),Image.Resampling.BICUBIC)
 return np.asarray(im,dtype=float)[N:2*N,N:2*N]/255
def maps(name,col,h,rough):
 a=np.clip(np.array(col)[None,None,:]*(0.78+0.40*h[:,:,None])+rng.normal(0,1.1,(N,N,1)),0,255)
 if name=='stone':
  a*=np.where(h[:,:,None]<.24,.68,1)
 Image.fromarray(a.astype('uint8')).save(P/f'{name}_albedo.jpg',quality=88,subsampling=0)
 dx=(np.roll(h,-1,1)-np.roll(h,1,1))*2.4;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*2.4
 n=np.dstack((-dx,dy,np.ones_like(h)));n/=np.linalg.norm(n,axis=2)[:,:,None]
 Image.fromarray(((n*.5+.5)*255).astype('uint8')).save(P/f'{name}_normal.png',optimize=True)
 Image.fromarray(np.clip(rough*255+(h-.5)*42,0,255).astype('uint8')).save(P/f'{name}_rough.jpg',quality=84)
a=noise(8); b=noise(32); f=noise(64)
row=(y//64); dx=(x+(row%2)*64)%128; edge=np.minimum(np.minimum(dx,127-dx),np.minimum(y%64,63-y%64))
h=np.clip(edge/4,0,1)*(.36+.3*a+.14*b+.16*f)
maps('stone',[202,165,116],h,.78)
h=.3+.22*a+.19*b+.16*f
maps('earth',[165,120,72],h,.91)
grain=.5+.3*np.sin(x*2*np.pi/32+a*3)+.12*b
maps('wood',[113,69,39],np.clip(grain,0,1),.7)
