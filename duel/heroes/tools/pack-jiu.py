# Cuts the pose sheets into one atlas for 小九, evens out size and trouser tone, measures hurtboxes, and makes the second colour.
import cv2,numpy as np,json
OUT='../';K=1.5;U=.02735          # atlas pixels per unit; sheet pixels per unit = blindfold length * U
# name: sheet, figure, blindfold length, x of the body centre, y of the ground (None = lowest pixel)
T=dict(idle=(1,1,72.5,258,0),step=(1,2,72.5,757,0),step2=(1,3,72.5,1228,0),crouch=(1,4,73,246,0),tuck=(1,5,71,756,0),guard=(1,6,71,1278,0),
 lowGuard=(2,1,76,238,0),windup=(2,2,77,752,0),charge=(2,3,77,1270,0),turn=(2,4,69,276,0),hurt=(2,5,68,752,0),win=(2,6,62,1268,0),
 punch=(3,1,80,362,0),front=(3,2,77,1036,0),lowPunch=(3,3,86,328,0),sweep=(3,4,86,1090,0),
 palm=(4,1,80,352,0),flyKick=(4,2,80,1070,470),high=(4,3,74,302,0),dash=(4,4,78,1140,0),
 raise_=(5,1,81,376,0),slam=(5,2,82,1096,0),airPunch=(5,3,82,372,0),airKick=(5,4,84,1000,0),
 down=(6,1,85,420,462),getup=(6,2,92,1130,0),flung=(6,3,75,410,900),roll=(6,4,92,1150,0),
 elbow=(7,1,71,262,0),rise=(7,2,67,742,0),flyKnee=(7,3,70,1222,505),clinch=(7,4,68,262,0),hop=(7,5,68,742,975),run=(7,6,73,1212,0),
 ready=(8,1,65,250,0),low=(8,2,63,738,0),hook=(8,3,63,1252,0),upper=(8,4,63,292,0),knee=(8,5,63,706,0),taunt=(8,6,62,1216,0),
 leap=(9,1,61,310,0),push=(9,2,61,728,0),drop=(9,3,61,1215,0),flat=(9,4,61,235,880),heel=(9,5,61,742,0),flip=(9,6,61,1195,0))
# Being hit: single cut-outs (hit/*.png). name: file, pixels per sheet pixel, centre x (share of the width), centre y (share of the height; None = stands on its lowest pixel), units added below
HU=1.88
HIT=dict(hitHead=('j1a1',1.0271,.45,None,0),hitBelly=('j1a2',1.0271,.42,None,0),swept=('j1a3',1.0271,.42,.52,0),hitLow=('j1b1',.9782,.48,None,0),hitShoulder=('j1b2',.9782,.47,None,0),pinned=('j1b3',.9782,.40,None,30),
 launched=('j2a1',.9439,.56,.38,0),blown=('j2a2',.9439,.36,.5,0),falling=('j2a3',.9439,.42,.6,0),impact=('j2b1',.7962,.42,None,0),prone=('j2b2',.7962,.5,None,0),rising=('j2b3',.7962,.44,None,0))
sheets={}
for s in range(1,10):
    im=cv2.imread(f'src/s{s}.png',cv2.IMREAD_UNCHANGED);a=im[...,3];n,lab,st,_=cv2.connectedComponentsWithStats((a>60).astype('uint8'),connectivity=8)
    big=sorted([k for k in range(1,n) if st[k][4]>9000],key=lambda k:(st[k][1]+st[k][3]/2>512,st[k][0]))
    hsv=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV);v=hsv[...,2];neutral=(hsv[...,1]<75)
    med=float(np.median(v[(a>200)&neutral&(v<95)]));g=min(1.0,40/med)
    lut=np.array([i*(g+(1-g)*np.clip((i-70)/60,0,1)) for i in range(256)]).clip(0,255).astype('uint8')
    dark=cv2.LUT(im[...,:3],lut);im[...,:3]=np.where(neutral[...,None],dark,im[...,:3]);sheets[s]=(im,lab,st,big)
def cut(name):
    s,q,L,ax,ay=T[name];im,lab,st,big=sheets[s];k=big[q-1];x,y,w,h,_=st[k];p=4;x0=max(0,x-p);y0=max(0,y-p);x1=min(1536,x+w+p);y1=min(1024,y+h+p)
    c=im[y0:y1,x0:x1].copy();near=cv2.dilate((lab[y0:y1,x0:x1]==k).astype('uint8'),np.ones((5,5),'uint8'));a=cv2.convertScaleAbs(c[...,3],alpha=1.28,beta=-52);a[c[...,3]<46]=0;a[near==0]=0
    # pull colour outward from the solid part, so no pale rim shows against a dark street
    solid=(a>235).astype('float32');col=c[...,:3].astype('float32');num=cv2.GaussianBlur(col*solid[...,None],(0,0),2.2);den=cv2.GaussianBlur(solid,(0,0),2.2)[...,None]
    c[...,:3]=np.where((a<=235)[...,None]&(den>.01),num/np.maximum(den,.01),col).clip(0,255).astype('uint8')
    f=K/(L*U);W,H=round(c.shape[1]*f),round(c.shape[0]*f);A=a.astype('float32')/255
    pm=cv2.resize(np.dstack([c[...,:3].astype('float32')*A[...,None],A]),(W,H),interpolation=cv2.INTER_AREA);al=pm[...,3]
    rgb=(pm[...,:3]/np.maximum(al,1e-3)[...,None]).clip(0,255);r=np.dstack([rgb,al*255]).astype('uint8')
    ys,xs=np.where(r[...,3]>8);l,t,rr,b=xs.min(),ys.min(),xs.max()+1,ys.max()+1
    oy=((ay-y0)*f if ay else b);return r[t:b,l:rr],((ax-x0)*f-l,oy-t)
def cutHit(name):
    f,q,cx,cy,low=HIT[name];c=cv2.imread(f'hit/{f}.png',cv2.IMREAD_UNCHANGED);a=c[...,3];hsv=cv2.cvtColor(c[...,:3],cv2.COLOR_BGR2HSV);v=hsv[...,2];neutral=(hsv[...,1]<75)
    med=float(np.median(v[(a>200)&neutral&(v<95)]));g=min(1.0,40/med);lut=np.array([i*(g+(1-g)*np.clip((i-70)/60,0,1)) for i in range(256)]).clip(0,255).astype('uint8');c[...,:3]=np.where(neutral[...,None],cv2.LUT(c[...,:3],lut),c[...,:3])
    solid=(a>235).astype('float32');col=c[...,:3].astype('float32');num=cv2.GaussianBlur(col*solid[...,None],(0,0),2.2);den=cv2.GaussianBlur(solid,(0,0),2.2)[...,None];c[...,:3]=np.where((a<=235)[...,None]&(den>.01),num/np.maximum(den,.01),col).clip(0,255).astype('uint8')
    f=K/(q*HU);W,H=round(c.shape[1]*f),round(c.shape[0]*f);A=a.astype('float32')/255;pm=cv2.resize(np.dstack([c[...,:3].astype('float32')*A[...,None],A]),(W,H),interpolation=cv2.INTER_AREA);al=pm[...,3];rgb=(pm[...,:3]/np.maximum(al,1e-3)[...,None]).clip(0,255);sh=cv2.addWeighted(rgb,1.35,cv2.GaussianBlur(rgb,(0,0),1.1),-.35,0).clip(0,255)
    r=np.dstack([sh,al*255]).astype('uint8');ys,xs=np.where(r[...,3]>8);l,t,rr,b=xs.min(),ys.min(),xs.max()+1,ys.max()+1;r=r[t:b,l:rr];h,w=r.shape[:2]
    return r,(w*cx,h*cy if cy else h+low*K)
def hurt(im,o):
    al=im[...,3]>120;ys=np.where(al.any(1))[0];t,b=ys[0],ys[-1];h=b-t;out=[];bands=[(0,.2),(.2,.55),(.55,1)] if h>330 else [(0,.42),(.42,1)] if h>200 else [(0,1)]
    for p,q in bands:
        c=al[int(t+h*p):int(t+h*q)+1].sum(0).cumsum();lo=np.searchsorted(c,c[-1]*.06);hi=np.searchsorted(c,c[-1]*.94);out.append([round((lo-o[0])/K),round((o[1]-(t+h*q))/K),round((hi-o[0])/K),round((o[1]-(t+h*p))/K)])
    return out
P={n:cut(n) for n in T};P.update({n:cutHit(n) for n in HIT});names=list(T)+list(HIT);W=2048;x=y=2;row=0;pos={}
for n in sorted(names,key=lambda n:-P[n][0].shape[0]):
    h,w=P[n][0].shape[:2]
    if x+w+3>W:x=2;y+=row+3;row=0
    pos[n]=(x,y);x+=w+3;row=max(row,h)
H=y+row+2;A=np.zeros((H,W,4),'uint8')
for n in names:
    im=P[n][0];h,w=im.shape[:2];X,Y=pos[n];A[Y:Y+h,X:X+w]=im
from PIL import Image
save=lambda a,f:Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA)).save(OUT+'assets/'+f,quality=90,method=6)
save(A,'jiu-a.webp')
# second colour: red cloth to blue, sand shirt to dark slate; skin is left alone
B=A.copy();hsv=cv2.cvtColor(A[...,:3],cv2.COLOR_BGR2HSV);lab=cv2.cvtColor(A[...,:3],cv2.COLOR_BGR2LAB).astype('int16');h,s,v=cv2.split(hsv);ch=np.hypot(lab[...,1]-128,lab[...,2]-128)
red=((h<7)|(h>172))&(s>125);hsv2=hsv.copy();hsv2[...,0]=np.where(red,108,h);blue=cv2.cvtColor(hsv2,cv2.COLOR_HSV2BGR)
w=np.clip((12.5-(lab[...,1]-128))/5.5,0,1)*np.clip((v.astype('float32')-40)/25,0,1)*np.clip((205-v.astype('float32'))/30,0,1)*(~red);w=cv2.GaussianBlur(w.astype('float32'),(0,0),1.6)[...,None]*.85
gray=cv2.cvtColor(A[...,:3],cv2.COLOR_BGR2GRAY).astype('float32')[...,None];cool=gray*np.array([1.06,.9,.8],'float32')
B[...,:3]=(np.where(red[...,None],blue,A[...,:3]).astype('float32')*(1-w)+cool*w).clip(0,255).astype('uint8');save(B,'jiu-b.webp')
F=[{'r':[*map(int,pos[n]),P[n][0].shape[1],P[n][0].shape[0]],'o':[round(P[n][1][0]),round(P[n][1][1])],'hurt':hurt(*P[n])} for n in names]
js='// Generated by tools/pack-jiu.py: atlas rectangles, body centre and ground (source px), hurtboxes measured from each silhouette.\n// hurt = [left, bottom, right, top] in world units, facing right, feet at 0,0.\nexport const SCALE='+str(K)+';\nexport const NAMES='+json.dumps({n.rstrip('_'):i for i,n in enumerate(names)})+';\nexport const FRAMES='+json.dumps(F).replace('}, {','},\n{')+';\n'
open(OUT+'src/chars/jiu-frames.js','w').write(js)
for f in (1,2):
    im=cv2.imread(f'src/fx{f}.png');yy,xx=np.mgrid[0:512,0:512];e=np.minimum(np.minimum(xx,511-xx),np.minimum(yy,511-yy)).clip(0,26)/26
    im=np.maximum(im.astype('int16')-5,0).astype('float32')*np.tile(e,(2,3))[...,None];cv2.imwrite(OUT+f'assets/fx-{f}.webp',im.clip(0,255).astype('uint8'),[cv2.IMWRITE_WEBP_QUALITY,86])
print(W,H,{n:(round(P[n][0].shape[0]/K),F[i]['hurt'][-1][2],round((P[n][0].shape[1]-P[n][1][0])/K)) for i,n in enumerate(names)})
# review sheet on a dark ground, second colour below
C=np.full((420*6,300*10,3),(58,44,38),'uint8')
for i,n in enumerate(names):
    for im,dy in ((P[n][0],0),):
        h,w=im.shape[:2];f=.62;r=cv2.resize(im,None,fx=f,fy=f,interpolation=cv2.INTER_AREA);cx,cy=i%10*300+130,i//10*420+350;X=int(cx-P[n][1][0]*f);Y=int(cy-P[n][1][1]*f);h,w=r.shape[:2]
        X0,Y0=max(0,X),max(0,Y);r=r[Y0-Y:,X0-X:];h=min(r.shape[0],C.shape[0]-Y0);w=min(r.shape[1],C.shape[1]-X0);r=r[:h,:w];al=r[...,3:]/255.;C[Y0:Y0+h,X0:X0+w]=(C[Y0:Y0+h,X0:X0+w]*(1-al)+r[...,:3]*al).astype('uint8')
        cv2.line(C,(i%10*300+6,cy),(i%10*300+294,cy),(120,110,100),1);cv2.line(C,(cx,cy-330),(cx,cy),(90,200,230),1);cv2.putText(C,n,(i%10*300+8,i//10*420+24),0,.7,(255,255,255),1,cv2.LINE_AA)
cv2.imwrite('review.jpg',C,[1,88]);cv2.imwrite('review_b.jpg',cv2.resize((B[...,:3]*(B[...,3:]/255.)+np.array([58,44,38])*(1-B[...,3:]/255.)).astype('uint8'),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),[1,86])
