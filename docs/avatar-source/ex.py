import numpy as np, cv2
from PIL import Image
OY=236
def load(p,small=False):
    i=Image.open(p).convert('RGBA')
    if small:
        c=Image.new('RGBA',(1024,1024));c.paste(i.resize((768,768)),(128,OY));i=c
    elif i.size!=(1024,1024): i=i.resize((1024,1024),Image.LANCZOS)
    return np.array(i)[:,128:896]
B=load('base1024.png')
def ss(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def align(E):
    "shift+scale from the face, which every edit keeps"
    e=cv2.cvtColor(E[...,:3],cv2.COLOR_RGB2GRAY).astype(np.float32);b=cv2.cvtColor(B[...,:3],cv2.COLOR_RGB2GRAY).astype(np.float32)
    y0,y1,x0,x1=OY+155,OY+275,285,490
    M=np.eye(2,3,dtype=np.float32)
    try: cc,M=cv2.findTransformECC(b[y0:y1,x0:x1],e[y0:y1,x0:x1],M,cv2.MOTION_TRANSLATION,(3,60,1e-5),None,3)
    except cv2.error: return E,None
    dx,dy=M[0,2],M[1,2]
    if abs(dx)+abs(dy)>14: return E,(dx,dy,cc,'SKIP')
    P=E.astype(np.float32);P[...,:3]*=P[...,3:]/255
    P=cv2.warpAffine(P,np.float32([[1,0,dx],[0,1,dy]]),(768,1024),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
    P[...,:3]/=np.maximum(P[...,3:],1)/255
    return np.clip(P,0,255).astype(np.uint8),(round(float(dx),2),round(float(dy),2),round(float(cc),4))
def skinness(E):
    "1 where the colour could be the bare peach clay, blush or its shadows"
    r,g,b=[E[...,k].astype(np.float32)+1 for k in range(3)]
    gr,br=g/r,b/r
    s=ss(br,.36,.44)*(1-ss(br,.80,.87))*ss(gr,.50,.58)*(1-ss(gr,.90,.94))*ss(r,60,95)*ss(gr-br,.03,.07)
    return s
def neutral(E):
    r,g,b=[E[...,k].astype(np.float32)+1 for k in range(3)];mx=np.maximum(np.maximum(r,g),b);mn=np.minimum(np.minimum(r,g),b)
    return 1-ss((mx-mn)/mx,.20,.30)
def clean(a,minarea=160):
    m=cv2.morphologyEx((a>.5).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)));n,l,st,_=cv2.connectedComponentsWithStats(m,connectivity=8)
    keep=np.zeros(n,bool);keep[1:]=st[1:,4]>=minarea
    near=cv2.dilate(keep[l].astype(np.uint8),np.ones((7,7),np.uint8));return a*near
def rgba(E,a): return np.dstack([E[...,:3],np.clip(a*255,0,255).astype(np.uint8)])
def bleed(L):
    "push solid colours under soft edges so no halo is left"
    a=L[...,3];m=(a<235)&(a>0)
    if not m.any(): return L
    src=L[...,:3].copy();solid=(a>=235).astype(np.float32)
    w=cv2.GaussianBlur(solid,(0,0),2.2);c=cv2.GaussianBlur(src.astype(np.float32)*solid[...,None],(0,0),2.2)/np.maximum(w,1e-4)[...,None]
    k=(m&(w>.02));src[k]=np.clip(c[k],0,255);return np.dstack([src,a])
