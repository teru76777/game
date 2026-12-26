import os;HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE))
import subprocess,time,base64,sys
from playwright.sync_api import sync_playwright
S=subprocess.Popen(['python3','-m','http.server','8471','--bind','127.0.0.1','--directory',HERE],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
L=[('wrist',900,600,3.0,.95,-.2,0),('heavy',1400,900,5.0,.95,-.2,0),('fold',1400,900,5.0,.35,-.2,0),('bolt',800,200,2.6,.3,-.12,0),('stake',1200,300,4.0,.3,-.12,0)]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print('C',m.text))
    g.goto('http://127.0.0.1:8471/prop.html');g.wait_for_function('window.ready',timeout=60000)
    for n,W,H,sp,rx,ry,rz in L:open(HERE+f'/{n}.png','wb').write(base64.b64decode(g.evaluate(f"shoot('{"heavy" if n=="fold" else n}',{W},{H},{sp},{rx},{ry},{rz})").split(',')[1]))
    b.close()
finally:S.terminate()
from PIL import Image
im=[Image.open(HERE+f'/{l[0]}.png') for l in L];W=1400;Hs=sum(i.height for i in im);C=Image.new('RGB',(W,Hs),'#6a6a72');y=0
for i in im:C.paste(i,(0,y),i);y+=i.height
C.thumbnail((1100,1600));C.save(HERE+'/all.jpg',quality=88)
