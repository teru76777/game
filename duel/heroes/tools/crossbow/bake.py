import os;HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE))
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
    x0,y0=LENS[i];A=np.array(im).astype(np.float32);H,W=A.shape[:2];yy,xx=np.mgrid[0:H,0:W];xx=xx-M-x0;yy=yy-M-y0
    if i==11:xx,yy=xx*.82-yy*-.57,yy*.82+xx*-.57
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
        x,y,w,h=f['r'];c=Image.new('RGBA',(w+2*M,h+2*M),(0,0,0,0));body=c.copy();body.paste(src.crop((x,y,x+w,y+h)),(M,M));body=lens(dress(body,shirt),i)
        nx,ny,sx,sy=NECK[i];lie=i in(19,28)
        if i!=18 and not lie:                                    # slung across the back, the bow over the shoulder
            tx,ty=sx-nx,sy-ny;ang=-1.02 if i not in(11,29,16) else (-1.7 if i==11 else -1.25);px,py=(sx+nx)/2-13,(sy+ny)/2+38
            back=put(c,P['fold'],px+M,py+M,ang,.158,640,455);c=Image.alpha_composite(c,shade(back,.66))
        arm=ARM[i]
        def wrist(k=1.0):
            ax,ay,dx,dy,over=arm;return shade(put(c,P['wrist'],ax+M,ay+M,math.atan2(dy,dx),.158,428,392),k)
        if arm and not arm[4]:c=Image.alpha_composite(c,wrist(.72))
        c=Image.alpha_composite(c,body)
        if arm and arm[4]:
            g=wrist(1.0);sh=Image.new('RGBA',c.size,(0,0,0,0));sh.putalpha(ImageChops.offset(g.getchannel('A'),1,5).filter(ImageFilter.GaussianBlur(4)).point(lambda v:int(v*.5)));sh.putalpha(ImageChops.multiply(sh.getchannel('A'),body.getchannel('A')));c=Image.alpha_composite(Image.alpha_composite(c,sh),g)
        if i==18:
            g=put(c,P['heavy'],352+M,92+M,-.02,.215,470,470);sh=Image.new('RGBA',c.size,(0,0,0,0));sh.putalpha(ImageChops.offset(g.getchannel('A'),0,6).filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.5)));sh.putalpha(ImageChops.multiply(sh.getchannel('A'),body.getchannel('A')));c=Image.alpha_composite(Image.alpha_composite(c,sh),g)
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
    im,o=A[i];nx,ny,sx,sy=NECK[i];hx=lambda v:round((v-f['o'][0])/K,1);hy=lambda v:round((f['o'][1]-v)/K,1);lx,ly=LENS[i]
    rows.append({'r':[pos[i][0],pos[i][1],*im.size],'o':list(o),'hurt':f['hurt'],'neck':[hx(nx),hy(ny),hx(sx),hy(sy)],'lens':[hx(lx),hy(ly)]})
open(ROOT+'/src/chars/van-frames.js','w').write("// Generated: 堂堂 with the hunter's gear. Rectangles and foot anchors in sheet pixels; hurt boxes, the back of the collar + shoulder (neck) and the glasses (lens) in world units before SIZE.\nexport const SCALE = %s;\nexport const FRAMES = [\n%s\n];\n"%(K,',\n'.join('  '+json.dumps(r) for r in rows)))
fx=Image.new('RGBA',(640,300),(0,0,0,0))
for n,y,W in (('bolt',4,560),('stake',84,620)):
    im=P2[n];bb=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox();im=im.crop(bb);im=im.resize((W,round(im.height*W/im.width)),Image.LANCZOS);fx.paste(im,(2,y));print(n,(2,y,*im.size))
fx.save(ROOT+'/assets/van-fx.webp',quality=90,method=6)
import os
print(S.size,os.path.getsize(ROOT+'/assets/van-a.webp'),os.path.getsize(ROOT+'/assets/van-b.webp'))
v=Image.new('RGB',S.size,'#6e6e76');v.paste(S,(0,0),S);v.thumbnail((1700,1700));v.save(HERE+'/van.jpg',quality=88)
