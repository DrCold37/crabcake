import sys,os,json
from ex import *
OUT='/home/user/crabcake/assets/avatar/';os.makedirs(OUT,exist_ok=True)
def save(name,L,q=88):
    L=bleed(L);L[L[...,3]<6]=0
    Image.fromarray(L).save(OUT+name+'.webp',quality=q,alpha_quality=92,method=5)
yy,xx=np.mgrid[0:1024,0:768].astype(np.float32);y=yy-OY
SK=np.float32([246,206,176]) # peach that becomes white when normalised
def lum(E): return E[...,:3].astype(np.float32)@np.float32([.3,.59,.11])
def body():
    F=np.zeros((1024,768,4),np.uint8);f=np.array(Image.open('faceless.png'));F[OY:OY+768]=f
    al=F[...,3]/255.;rgb=F[...,:3].astype(np.float32)
    n=neutral(F)*(al>0)*(y>298)
    n=cv2.GaussianBlur(n.astype(np.float32),(0,0),1)
    peach=np.clip(lum(F)[...,None]/232*np.float32([238,196,164]),0,255)
    full=rgb*(1-n[...,None])+peach*n[...,None]
    norm=np.clip(full/SK,0,1.0)*255
    shoes=(y>650)
    neck=(xx>362)&(xx<414)
    head=al*np.where(neck,ss(-y,-298,-296),ss(-y,-303,-301))
    b=al.copy();b[(y<299)]=0
    # only bare skin, plus a little under the edges: other clothes may be slimmer than these
    skin=((n<.5)&(al>.5)).astype(np.uint8)
    feet=np.zeros_like(skin)
    for cx in(345,432): cv2.ellipse(feet,(cx,OY+668),(27,26),0,0,360,1,-1)
    b*=cv2.GaussianBlur(np.maximum(cv2.dilate(skin,np.ones((9,9),np.uint8)),feet).astype(np.float32),(0,0),1)
    # neck runs up behind the chin so a tilted head never shows a gap
    N=norm.copy();row=norm[OY+306];
    for k in range(OY+268,OY+306): N[k]=row*.97;b[k]=np.where((xx[k]>363)&(xx[k]<413),1,0)
    save('head',np.dstack([norm.astype(np.uint8),(head*255).astype(np.uint8)]))
    save('body',np.dstack([N.astype(np.uint8),(b*255).astype(np.uint8)]))
def whiten(E,gain=None):
    L=lum(E);return np.repeat(np.clip(L*(gain or 1),0,255)[...,None],3,2).astype(np.uint8)
def D(E): 
    d=np.abs(E[...,:3].astype(np.float32)-B[...,:3].astype(np.float32)).max(2);d[(B[...,3]<128)&(E[...,3]>40)]=255
    return cv2.GaussianBlur(d,(0,0),.8)
def split(E,a,name,gain=1.06,accent=False,keep=False,vivid=False):
    "pale clay is saved for tinting, coloured bits go to name-c; accent=True tints the red instead"
    n=neutral(E)
    if vivid: # only strong colour counts, not warm shadows in curls
        r,g,b=[E[...,k].astype(np.float32)+1 for k in range(3)];n=1-ss((np.maximum(np.maximum(r,g),b)-np.minimum(np.minimum(r,g),b))/np.maximum(np.maximum(r,g),b),.55,.68)
    if accent:
        r,g,b=[E[...,k].astype(np.float32) for k in range(3)]
        red=1-n;v=np.clip(r*1.12,0,255);T=np.repeat(v[...,None],3,2).astype(np.uint8)
        save(name,rgba(T,a*red));save(name+'-c',rgba(E,a*n));return True
    c=clean(a*(1-n),120);has=keep and c.sum()>400
    if has:
        save(name,rgba(whiten(E,gain),a));save(name+'-c',rgba(E,c))
    else: save(name,rgba(whiten(E,gain),a))
    return bool(has)
def wear(E,ymin,ymax,long=False):
    "garment alpha between two heights"
    a=E[...,3]/255.*(1-skinness(E))
    # rim light on bare skin is pale too: drop pixels that did not change and were skin before
    was=(skinness(B)>.5)|(cv2.dilate((skinness(B)>.5).astype(np.uint8),np.ones((9,9),np.uint8))>0)&(neutral(B)>.5)&(y<650)&((y<300)|(np.abs(xx-388)>120)|((y>566)))
    if long: was&=(xx<222)|(xx>554)|(y<300)|(y>566)
    a=a*np.where(was,ss(D(E),14,30),1)
    neckz=(np.abs(xx-388)<34)&(y>288)&(y<330)&(neutral(B)<.5)
    a=a*np.where(neckz,np.maximum(ss(D(E),30,60)*np.maximum(neutral(E),(skinness(cv2.convertScaleAbs(E,alpha=1.5))<.3)),0),1)
    a=clean(a*(y>=ymin)*(y<=ymax));m=(a>.5).astype(np.uint8)
    # warm shadows on pale clay look like skin: fill small gaps inside the garment
    big=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)));small=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    f=np.where(((np.abs(xx-388)<52)&(y<336))|(np.abs(xx-388)>165)|(y<300),small,big)*(E[...,3]>200)*(y>=ymin)*(y<=ymax)
    return np.maximum(a,f)
def hair(E,ymax=700):
    a=wear(E,-236,ymax)*np.where(y<310,ss(D(E),14,30),1)
    m=(a>.5).astype(np.uint8);k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))
    face=cv2.ellipse(np.zeros_like(m),(388,OY+215),(112,72),0,0,360,1,-1)
    wide=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(49,49)))*(D(E)>22)
    m=np.maximum(cv2.morphologyEx(m,cv2.MORPH_CLOSE,k),wide)*(1-face)*(E[...,3]>128)
    # a thin rim of scalp outside the hair is really the hair's own bright edge
    hm=(np.maximum(a,m)>.5);op=E[...,3]>128
    for r in range(OY,OY+190):
        c=np.where(hm[r])[0];o=np.where(op[r])[0]
        if len(c)>20:
            if c[0]-o[0]<26:m[r,o[0]:c[0]]=1
            if o[-1]-c[-1]<26:m[r,c[-1]:o[-1]+1]=1
    for q in range(270,508):
        c=np.where(hm[:OY+200,q])[0];o=np.where(op[:OY+200,q])[0]
        if len(c) and c[0]-o[0]<30:m[o[0]:c[0],q]=1
    return np.maximum(a,cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)*m)
if __name__=='__main__':
    body()
    B0=B.copy()
    sh=wear(B,650,760);save('shoes-plain',rgba(whiten(B,1.05),sh))
    save('top-tee',rgba(whiten(B,1.08),wear(B,298,478)))
    save('bottom-shorts',rgba(whiten(B,1.08),wear(B,466,566)))
