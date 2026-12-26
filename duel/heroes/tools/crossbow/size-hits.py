# The cut-out pictures of 堂堂 being hit, at the size of his sheet: hit/T-*.png. Run it in this folder; the cut-outs (hit/t1a1.png ...) are not kept here.
import cv2,numpy as np
K=1.5;HU=1.92
SRC=dict(hitHead=('t1a1',.9131),hitBelly=('t1a2',.9131),swept=('t1a3',.9131),hitLow=('t1b1',.9454),hitShoulder=('t1b2',.9454),pinned=('t1b3',.9454),launched=('t2a1',.9424),blown=('t2a2',.9424),falling=('t2a3',.9424),impact=('t2b1',.792),prone=('t2b2',.792),rising=('t2b3',.792))
SRC.update(spray=('t3a1',0.8845),recoil=('t3a2',0.8845),reach=('t3a3',0.8845),offer=('t3b1',0.9131),laugh=('t3b2',0.9131),point=('t3b3',0.9131))
for n,(f,q) in SRC.items():
    c=cv2.imread(f'hit/{f}.png',cv2.IMREAD_UNCHANGED);a=c[...,3];solid=(a>235).astype('float32');col=c[...,:3].astype('float32');num=cv2.GaussianBlur(col*solid[...,None],(0,0),2.2);den=cv2.GaussianBlur(solid,(0,0),2.2)[...,None];c[...,:3]=np.where((a<=235)[...,None]&(den>.01),num/np.maximum(den,.01),col).clip(0,255).astype('uint8')
    f=K/(q*HU);W,H=round(c.shape[1]*f),round(c.shape[0]*f);A=a.astype('float32')/255;pm=cv2.resize(np.dstack([c[...,:3].astype('float32')*A[...,None],A]),(W,H),interpolation=cv2.INTER_AREA);al=pm[...,3];rgb=(pm[...,:3]/np.maximum(al,1e-3)[...,None]).clip(0,255);sh=cv2.addWeighted(rgb,1.35,cv2.GaussianBlur(rgb,(0,0),1.1),-.35,0).clip(0,255);sh=(sh-0)*np.array([.96,.95,.95]);r=np.dstack([sh,al*255]).clip(0,255).astype('uint8');ys,xs=np.where(r[...,3]>8);r=r[ys.min():ys.max()+1,xs.min():xs.max()+1];cv2.imwrite(f'hit/T-{n}.png',r)
from PIL import Image,ImageDraw
names=list(SRC);o=Image.new('RGB',(6*400,((len(names)+5)//6)*400),(80,75,95));d=ImageDraw.Draw(o)
for i,n in enumerate(names):
    im=Image.open(f'hit/T-{n}.png');X,Y=i%6*400+10,i//6*400+20;o.paste(im,(X,Y),im)
    for k in range(0,390,50):d.line((X+k,Y,X+k,Y+370),fill=(255,255,255) if k%100==0 else (140,140,150));d.line((X,Y+k,X+380,Y+k),fill=(255,255,255) if k%100==0 else (140,140,150))
    d.text((X,Y-14),f'{n} {im.size}',fill=(255,255,0))
o.save('hit/grid.png')
