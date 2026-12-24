# make-art.py: cuts the Ludo sheets into the pictures in assets/clay/sprout/ and writes games/sprout-garden/art.js.
# Needs, in the folder W: the sheets, config.json (which piece of which sheet is what), spots.json (where the parts of a plant are)
# and cut.py, the function that takes a sheet apart. All of them are kept in the project files under sprout-garden/art.
import sys,os,json
sys.path.insert(0,'/home/user/w/art')
import numpy as np
from PIL import Image
from cut import pieces
W='/home/user/w/art/';O='/home/user/crabcake/assets/clay/sprout/';os.makedirs(O,exist_ok=True)
C=json.load(open(W+'config.json'))
def fit(im,h,w=None):
    k=min(h/im.height,(w or 9999)/im.width,1);return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS) if k<1 else im
def base(im):
    a=np.asarray(im)[:,:,3];r=a[-max(3,im.height//40):];xs=np.where(r.max(0)>60)[0];return round(float(xs.mean())/im.width,3) if len(xs) else .5
def put(im,name,q=84): im.save(O+name+'.webp',quality=q,method=5);print(name,im.size,os.path.getsize(O+name+'.webp')//1024,'KB')
sizes={};ims={}
for k,(sheet,idx,gap,bx) in C['plants'].items():
    if not os.path.exists(W+sheet+'.webp'): continue
    ps=pieces(sheet,gap);ps=[ps[i] for i in idx];top=max(p[4].height for p in ps);s=[]
    if k=='carrot':
        for n,p in enumerate(ps):
            y=round(p[4].height*C['crown'][n]);r=p[4].crop((0,y,p[4].width,p[4].height));r=r.crop(r.getbbox())
            if n: put(fit(r,520),f'carrot-root-{n}')
            else: pass
            if n==3: put(fit(p[4],900),'carrot-whole')
            t=p[4].crop((0,0,p[4].width,y));ps[n]=p[:4]+(t.crop(t.getbbox()),)
        top=max(p[4].height for p in ps)
    for n,p in enumerate(ps,1):
        im=p[4];ims[k,n]=im;put(fit(im,900),f'{k}-{n}');b=base(im) if not bx else (bx[n-1] or base(im))
        s.append([round(im.width/top,3),round(im.height/top,3),b])
    sizes[k]=s
for sheet,(gap,rows,names,h) in C['items'].items():
    if not os.path.exists(W+sheet+'.webp'): print('no',sheet);continue
    ps=pieces(sheet,gap,rows=rows)
    if len(ps)!=len(names): print('!!',sheet,len(ps),'pieces for',len(names))
    for p,n in zip(ps,names):
        if n:
            for m in n.split('+'): put(fit(p[4],h),m)
for n,(sh,b) in C['crops'].items():
    im=Image.open(W+sh+'.webp').convert('RGBA').crop(b);put(im.crop(im.getbbox()),n)
im=Image.open(O+'bloom-pine.webp');im=im.crop((0,round(im.height*.15),im.width,im.height));put(im.crop(im.getbbox()),'bloom-pine')
for a,b in C['copy'].items(): put(fit(Image.open(f'{O}../{b}.webp').convert('RGBA'),360),a)
# whole plants with their roots, for tapping the parts
for k,rw in (('bean',.5),('pine',.62)):
    if (k,4) not in ims or not os.path.exists(O+'roots-3.webp'): continue
    im=fit(ims[k,4],900);ro=pieces('seed2',5,rows=3)[8][4];w=round(im.width*rw);ro=ro.resize((w,round(ro.height*w/ro.width)),Image.LANCZOS)
    if k=='pine':
        q=np.asarray(ro).astype(float);q[...,:3]*=(.72,.55,.45);ro=Image.fromarray(q.astype('uint8'))
    bx=sizes[k][3][2]*im.width;x=round(bx-w/2);L=max(0,-x);W2=max(im.width,x+w)+L;o=Image.new('RGBA',(W2,im.height+ro.height-14))
    o.alpha_composite(ro,(x+L,im.height-14));o.alpha_composite(im,(L,0));put(o,k+'-whole',86);print('ratio',k,round(o.width/o.height,3))
json.dump(sizes,open(W+'sizes.json','w'))
sp=json.load(open(W+'spots.json')) if os.path.exists(W+'spots.json') else {}
for k in C['plants']: sizes.setdefault(k,[[.3,.25,.5],[.5,.5,.5],[.6,.8,.5],[.7,1,.5]])
open('/home/user/crabcake/games/sprout-garden/art.js','w').write('/* Sprout Garden: sizes of the plant pictures, for each [width, height, where the stem stands], next to the tallest one.\n   spots: where the parts are on the pictures of whole plants, in percent. Written by hand and by docs/sprout-source/make-art.py */\nconst SproutArt = {\n'+',\n'.join('  '+k+': '+json.dumps(v) for k,v in sizes.items())+',\n  spots: '+json.dumps(sp)+'\n};\n')

im=Image.open(W+'soil1.webp').convert('RGBA').crop((0,281,1344,467));im.save(O+'soil.webp',quality=86)
