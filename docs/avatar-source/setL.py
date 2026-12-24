from items import *
from setJ import onhead,held,fill
from setG import colour
E=load('D7a.webp')
s_=E[...,:3].astype(np.float32);H=E.copy();H[(lum(E)>105)&~((s_[...,2]/(s_[...,0]+1)<.5))]=0;hat(H,'gradcap','brim',150)
held(E,'magnifier',525)
p=OUT+'held-magnifier.webp';L=np.array(Image.open(p).convert('RGBA'));yy_,xx_=yy,xx
f=L[...,3]>120;ys=np.where(f.any(1))[0];rg=slice(ys[0],ys[0]+170);xs=np.where(f[rg].any(0))[0];cx=(xs[0]+xs[-1])/2;w=(xs[-1]-xs[0])/2;cy=ys[0]+w
inside=(xx-cx)**2+(yy-cy)**2<(w*.84)**2;print(cx,cy-OY,w)
gl=np.clip(180+60*((xx-cx)+(cy-yy))/w/1.6,150,255);sh=(xx-cx+w*.35)**2/(w*.13)**2+(yy-cy+w*.4)**2/(w*.2)**2<1
L[inside]=np.dstack([gl*.92,gl,np.clip(gl*1.06,0,255),np.where(sh,200,95)])[inside].astype(np.uint8);Image.fromarray(L).save(p,quality=88,method=5)
E=load('D8a.webp')
onhead(E,'bunnyears',150)
a=colour(E,'',lambda r,g,b:(b/g>1.22)&(b/r>1.02)&(y>120)&(y<270)&(np.abs(xx-388)<190));n_,l_,s_t,_=cv2.connectedComponentsWithStats((a>.3).astype(np.uint8));print(s_t[1:]);kp=np.zeros_like(a)
for side in(xx<388,xx>388):
    c=[i for i in range(1,n_) if side[l_==i].any()];b_=max(c,key=lambda i:s_t[i,4]);kp=np.maximum(kp,cv2.dilate((l_==b_).astype(np.uint8),np.ones((3,3),np.uint8)))
save('aids',rgba(E,a*kp))
poly=cv2.fillPoly(np.zeros((1024,768),np.uint8),[np.int32([(552,OY+347),(646,OY+347),(607,OY+470),(592,OY+508),(584,OY+508),(570,OY+430)])],1)
m=((E[...,3]>128)&(((y<350)&(y>205)&(xx>540))|(poly>0))).astype(np.uint8);
for r in range(OY+375,OY+509): # fingers wrap the right side of the cone: use its left side instead
    ax=599-11*(r-OY-350)/158.
    for c in range(int(ax),650):
        q=int(round(2*ax-c));E[r,c]=E[r,q];m[r,c]=m[r,q]
m=cv2.medianBlur(m,7);save('held-icecream',rgba(E,cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)*(E[...,3]/255.)))
