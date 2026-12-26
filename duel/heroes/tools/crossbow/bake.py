import os;HERE=os.path.dirname(os.path.abspath(__file__));HITS=HERE+'/hit';ROOT=os.path.dirname(os.path.dirname(HERE))      # hit/T-*.png come from size-hits.py
# Puts the hunter's gear on every picture of 堂堂 and packs a new sheet. python3 bake.py
import json,math
from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageEnhance
import numpy as np
d=json.load(open(HERE+'/frames.json'));F=d['f'];src=Image.open(ROOT+'/assets/tang-a.webp').convert('RGBA');M=130
P={n:Image.open(HERE+f'/{n}.png').convert('RGBA') for n in ('wrist','heavy','fold')}
P2={n:Image.open(HERE+f'/{n}.png').convert('RGBA') for n in ('bolt','stake')}
# mount point on the forearm, direction of the forearm (image px), over or under the body, size
ARM={0:(222,140,40,-34,1),1:(222,140,40,-34,1),2:(222,138,40,-34,1),3:(222,140,40,-34,1),4:(204,146,42,-26,1),5:(208,82,-6,-65,0),6:(168,112,2,-55,0),7:(292,86,70,-5,1),8:None,9:(160,128,40,-16,1),10:(184,114,40,-6,0),11:(214,166,46,18,1),12:(268,140,30,-42,1),13:(190,112,2,-55,0),14:(254,66,26,-72,1),15:(270,84,70,-4,1),16:(172,106,-60,-8,0),17:(236,178,34,18,1),18:None,19:None,20:(170,266,16,55,1),21:(140,168,50,-2,0),22:(176,118,6,-55,0),23:(207,142,10,-34,0),24:(178,122,-26,-52,0),25:(230,102,55,-8,1),26:None,27:(92,128,6,-40,0),28:None,29:(226,110,42,20,1)}
# back of the collar and the shoulder behind it: where the cloak hangs and the big crossbow is slung
NECK={0:(103,68,72,95),1:(100,68,70,95),2:(100,68,70,92),3:(102,68,70,92),4:(105,70,80,95),5:(112,68,78,90),6:(95,62,70,85),7:(125,70,85,92),8:(205,68,160,90),9:(45,62,15,85),10:(45,72,20,85),11:(58,66,38,90),12:(200,62,150,70),13:(85,60,55,75),14:(140,140,115,165),15:(115,55,85,80),16:(70,62,40,95),17:(155,75,100,95),18:(215,60,185,80),19:(62,14,80,8),20:(58,132,45,150),21:(68,80,30,100),22:(98,62,55,85),23:(130,70,95,95),24:(108,72,75,85),25:(105,68,72,95),26:(112,65,85,80),27:(30,62,10,85),28:(128,10,100,10),29:(75,62,60,90)}
LENS={0:(147,42),1:(140,33),2:(143,47),3:(142,42),4:(148,42),5:(150,44),6:(137,43),7:(165,45),8:(237,44),9:(73,43),10:(75,42),11:(55,28),12:(232,48),13:(122,43),14:(168,122),15:(170,45),16:(112,46),17:(200,46),18:(243,45),19:(45,20),20:(97,110),21:(101,44),22:(130,43),23:(172,43),24:(136,43),25:(142,42),26:(152,42),27:(65,42),28:(168,55),29:(122,38)}
# Pictures of him being hit, and the ones for his big super: file, ground or centre (share of width, share of height or None = lowest pixel, units below), forearm, collar and shoulder, glasses + their slant, 0 up / 1 lying (no crossbow on the back) / 2 the big one in his hands
NEW=dict(
 hitHead=((.47,None,0),(200,88,75,25,1),(48,72,38,95),(46, 18, -0.6),0), hitBelly=((.5,None,0),(70,108,45,25,1),(135,28,85,15),(176, 74, 0.3),0), swept=((.42,.5,0),(185,80,50,3,1),(38,72,25,95),(69, 28, 0),0), hitLow=((.48,None,0),(185,28,-30,-20,1),(75,85,62,110),(91, 40, -0.75),0),
 hitShoulder=((.5,None,0),(212,140,25,45,1),(75,60,62,80),(116, 52, -0.43),0), pinned=((.38,None,30),(128,88,30,0,1),(75,35,45,45),(115, 57, 0.4),0), launched=((.52,.4,0),(68,135,-12,50,1),(90,25,85,55),(35, 12, -0.9),0), blown=((.35,.5,0),(192,104,45,28,1),(155,15,105,15),(177, 71, 0.6),0),
 falling=((.45,.6,0),(100,135,25,-35,1),(45,185,40,215),(59, 214, -0.75),1), impact=((.42,None,0),(48,232,35,30,1),(30,145,28,180),(58, 98, -0.4),1), prone=((.5,None,0),(150,192,-40,15,1),(75,120,90,110),(40, 171, 0.2),1), rising=((.48,None,0),(268,168,40,55,1),(215,10,170,10),(257, 75, 0.2),0),
 spray=((.5,None,0),(175,133,165,-6,1),(170,62,125,75),(228, 45, 0.05),2), recoil=((.42,None,0),(130,132,95,-32,1),(45,65,30,90),(50, 24, -0.45),2), reach=((.5,None,0),(188,60,35,-30,1),(90,108,62,135),(115, 62, -0.25),0), offer=((.48,None,0),(210,100,50,-5,1),(80,62,55,80),(112, 45, 0),0),
 laugh=((.5,None,0),(60,150,40,20,1),(55,65,40,85),(86, 14, -0.1),0), point=((.42,None,0),(232,106,55,32,1),(140,40,85,50),(193, 52, 0.15),0))
KIND={};EXTRA={};NAMES={}
for n,(foot,arm,neck,lens3,kind) in NEW.items():
    im=Image.open(f'{HITS}/T-{n}.png').convert('RGBA');i=len(F);w,h=im.size;K0=d['s'];F.append({'r':[0,0,w,h],'o':[round(w*foot[0]),round(h*foot[1]) if foot[1] else round(h+foot[2]*K0)],'hurt':F[11]['hurt']});EXTRA[i]=im;NAMES[n]=i;ARM[i]=arm;NECK[i]=neck;LENS[i]=lens3;KIND[i]=kind
def put(c,im,x,y,ang,scale,ox,oy,flip=False):
    # draw `im` turned by ang (radians, clockwise on screen) with its point (ox,oy) on (x,y)
    S=4;w,h=im.size;k=scale*S;big=Image.new('RGBA',(c.width*S//2,c.height*S//2),(0,0,0,0));k/=2;X,Y=x*S/2,y*S/2;co,si=math.cos(ang),math.sin(ang);f=-1 if flip else 1
    # inverse map
    a=co/k;b=si/k;dd=-si/k*f;e=co/k*f;cx=ox-(a*X+b*Y);cy=oy-(dd*X+e*Y)
    r=im.transform(big.size,Image.AFFINE,(a,b,cx,dd,e,cy),Image.BICUBIC);r=r.resize(c.size,Image.LANCZOS);return r
def shade(layer,k):
    r,g,b,a=layer.split();return Image.merge('RGBA',[ImageEnhance.Brightness(Image.merge('RGB',(r,g,b))).enhance(k).split()[i] for i in range(3)]+[a])
def lens(im,i):
    if i not in LENS:return im
    x0,y0,*sl=LENS[i];A=np.array(im).astype(np.float32);H,W=A.shape[:2];yy,xx=np.mgrid[0:H,0:W];xx=xx-M-x0;yy=yy-M-y0
    if i==11:xx,yy=xx*.82-yy*-.57,yy*.82+xx*-.57
    if sl:c0,s0=math.cos(sl[0]),math.sin(sl[0]);xx,yy=xx*c0+yy*s0,yy*c0-xx*s0
    lum=A[...,:3].mean(-1);rx,ry=(27,12) if i not in(19,28) else (14,22);inside=np.clip((1-(xx/rx)**2-(yy/ry)**2)*3,0,1);dark=np.clip((74-lum)/30,0,1)*(A[...,3]>200);m=inside*dark
    m=np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7))).astype(np.float32)/255
    t=np.clip((yy+ry*.8)/(ry*1.6),0,1)[...,None];top=np.array([128,8,20.]);bot=np.array([24,0,5.]);col=top*(1-t)+bot*t;spec=np.clip(1-np.abs(xx*.5+yy+3)/3.2,0,1)[...,None]*90
    A[...,:3]=A[...,:3]*(1-m[...,None])+np.clip(col+spec+lum[...,None]*.25,0,255)*m[...,None];return Image.fromarray(np.clip(A,0,255).astype('uint8'),'RGBA')
def dress(im,shirt):
    # the polo a shade closer to black leather; the second set of clothes is dark red
    A=np.array(im).astype(np.float32);r,g,b=A[...,0],A[...,1],A[...,2];mx=np.maximum(np.maximum(r,g),b);navy=np.clip((b-r-3)/10,0,1)*np.clip((95-mx)/40,0,1)*np.clip((b-g)/6,0,1)
    navy=np.array(Image.fromarray((navy*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))).astype(np.float32)/255;L=(r*.3+g*.5+b*.2)[...,None]
    to=np.concatenate([L*.98,L*.9,L*1.28],-1) if not shirt else np.concatenate([L*2.15+6,L*.62,L*.78],-1);A[...,:3]=A[...,:3]*(1-navy[...,None])+np.clip(to,0,255)*navy[...,None];return Image.fromarray(np.clip(A,0,255).astype('uint8'),'RGBA')
def build(shirt):
    out=[]
    for i,f in enumerate(F):
        x,y,w,h=f['r'];c=Image.new('RGBA',(w+2*M,h+2*M),(0,0,0,0));body=c.copy();body.paste(EXTRA.get(i) or src.crop((x,y,x+w,y+h)),(M,M));body=lens(dress(body,shirt),i)
        nx,ny,sx,sy=NECK[i];lie=i in(19,28) or KIND.get(i)==1;two=KIND.get(i)==2
        if i!=18 and not lie and not two:                                    # slung across the back, the bow over the shoulder
            tx,ty=sx-nx,sy-ny;ang=-1.02 if i not in(11,29,16) else (-1.7 if i==11 else -1.25);px,py=(sx+nx)/2-13,(sy+ny)/2+38
            back=put(c,P['fold'],px+M,py+M,ang,.158,640,455);c=Image.alpha_composite(c,shade(back,.66))
        arm=None if two else ARM[i]
        def wrist(k=1.0):
            ax,ay,dx,dy,over=arm;return shade(put(c,P['wrist'],ax+M,ay+M,math.atan2(dy,dx),.158,428,392),k)
        if arm and not arm[4]:c=Image.alpha_composite(c,wrist(.72))
        c=Image.alpha_composite(c,body)
        if arm and arm[4]:
            g=wrist(1.0);sh=Image.new('RGBA',c.size,(0,0,0,0));sh.putalpha(ImageChops.offset(g.getchannel('A'),1,5).filter(ImageFilter.GaussianBlur(4)).point(lambda v:int(v*.5)));sh.putalpha(ImageChops.multiply(sh.getchannel('A'),body.getchannel('A')));c=Image.alpha_composite(Image.alpha_composite(c,sh),g)
        if i==18:
            g=put(c,P['heavy'],352+M,92+M,-.02,.215,470,470);sh=Image.new('RGBA',c.size,(0,0,0,0));sh.putalpha(ImageChops.offset(g.getchannel('A'),0,6).filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.5)));sh.putalpha(ImageChops.multiply(sh.getchannel('A'),body.getchannel('A')));c=Image.alpha_composite(Image.alpha_composite(c,sh),g)
        if two:                                                  # both hands on the big one: grip in the fist, the other hand under the bow
            hx0,hy0,dx,dy,_=ARM[i];g=put(c,P['heavy'],hx0+M,hy0+M-2,math.atan2(dy,dx),.245,524,505);sh=Image.new('RGBA',c.size,(0,0,0,0));sh.putalpha(ImageChops.offset(g.getchannel('A'),0,7).filter(ImageFilter.GaussianBlur(6)).point(lambda v:int(v*.5)));sh.putalpha(ImageChops.multiply(sh.getchannel('A'),body.getchannel('A')));c=Image.alpha_composite(Image.alpha_composite(c,sh),g)
            fist=Image.new('L',c.size,0);ImageDraw.Draw(fist).ellipse((hx0+M-19,hy0+M-15,hx0+M+17,hy0+M+19),fill=255);fist=ImageChops.multiply(fist.filter(ImageFilter.GaussianBlur(2)),body.getchannel('A'));top=body.copy();top.putalpha(fist);c=Image.alpha_composite(c,top)
        bb=c.getchannel('A').point(lambda v:255 if v>10 else 0).getbbox();out.append((c.crop(bb),(f['o'][0]+M-bb[0],f['o'][1]+M-bb[1])))
    return out
def pack(items,W=2560):
    order=sorted(range(len(items)),key=lambda i:-items[i][0].height);x=y=2;row=0;pos={}
    for i in order:
        w,h=items[i][0].size
        if x+w+2>W:x=2;y+=row+4;row=0
        pos[i]=(x,y);x+=w+4;row=max(row,h)
    H=y+row+2;S=Image.new('RGBA',(W,H),(0,0,0,0))
    for i,(im,_) in enumerate(items):S.paste(im,pos[i])
    return S,pos
A=build(0);S,pos=pack(A);S.save(ROOT+'/assets/van-a.webp',quality=88,method=6);B=build(1);S2,_=pack(B);S2.save(ROOT+'/assets/van-b.webp',quality=88,method=6)
K=d['s'];rows=[]
for i,f in enumerate(F):
    im,o=A[i];nx,ny,sx,sy=NECK[i];hx=lambda v:round((v-f['o'][0])/K,1);hy=lambda v:round((f['o'][1]-v)/K,1);lx,ly=LENS[i][:2]
    rows.append({'r':[pos[i][0],pos[i][1],*im.size],'o':list(o),'hurt':f['hurt'],'neck':[hx(nx),hy(ny),hx(sx),hy(sy)],'lens':[hx(lx),hy(ly)],**({'flat':1} if i in(19,28) or KIND.get(i)==1 else {})})
open(ROOT+'/src/chars/van-frames.js','w').write("// Generated: 堂堂 with the hunter's gear. Rectangles and foot anchors in sheet pixels; hurt boxes, the back of the collar + shoulder (neck) and the glasses (lens) in world units before SIZE.\nexport const SCALE = %s;\nexport const MORE = %s;\nexport const FRAMES = [\n%s\n];\n"%(K,json.dumps(NAMES),',\n'.join('  '+json.dumps(r) for r in rows)))
fx=Image.new('RGBA',(640,300),(0,0,0,0))
for n,y,W in (('bolt',4,560),('stake',84,620)):
    im=P2[n];bb=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox();im=im.crop(bb);im=im.resize((W,round(im.height*W/im.width)),Image.LANCZOS);fx.paste(im,(2,y));print(n,(2,y,*im.size))
fx.save(ROOT+'/assets/van-fx.webp',quality=90,method=6)
import os
print(S.size,os.path.getsize(ROOT+'/assets/van-a.webp'),os.path.getsize(ROOT+'/assets/van-b.webp'))
v=Image.new('RGB',S.size,'#6e6e76');v.paste(S,(0,0),S);v.thumbnail((1700,1700));v.save(HERE+'/van.jpg',quality=88)
