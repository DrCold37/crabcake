from make import *
import make
A0='/mnt/project-files/snow-day/art/'
yy,xx=np.mgrid[0:1024,0:768].astype(np.float32)
def G(f):
    E,i=align(load(A0+f));print(f,i);return E
def ch(E): return [E[...,k].astype(np.float32)+1 for k in range(3)]
OUTP='/home/user/crabcake/assets/avatar/'
E=G('kidm2.webp');r,g,b=ch(E);A=E[...,3]/255.
red=((r>1.9*g)&(r>1.9*b)&(r>60)).astype(np.uint8)
mit=red*((np.abs(xx-388)>130)&(yy>560)&(yy<800));mit=cv2.morphologyEx(mit.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
mit=cv2.dilate(mit,np.ones((3,3),np.uint8))
M=clean(cv2.GaussianBlur(mit.astype(np.float32),(0,0),.8)*A,300)
# scarf: red plus the white wool between; compare with base for the white shirt
sr=red*((np.abs(xx-388)<110)&(yy>480)&(yy<800))
hull=cv2.morphologyEx(sr.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))
np.save('sr.npy',sr)
Image.fromarray(rgba(E,M)).save('m.png');Image.fromarray(rgba(E,hull*A)).save('s.png');Image.fromarray(E).save('E.png')
R=G('kidr2.webp');Image.fromarray(R).save('R.png')
def poly(pts):
    m=np.zeros((1024,768),np.uint8);cv2.fillPoly(m,[np.int32(pts)],1,cv2.LINE_AA);return m.astype(np.float32)
P=lambda l:[(150+x*1.175,470+y*1.175) for x,y in l]
lo=poly(P([(98,28),(306,28),(308,60),(303,92),(290,108),(270,117),(276,170),(281,218),(212,224),(208,170),(208,117),(170,117),(135,112),(112,100),(100,80)]))
warm=ss(-skinness(E),-.6,-.3)
lo=lo*cv2.GaussianBlur(((np.abs(xx-388)<88)&~((np.abs(xx-388)>78)&((yy<512)|(yy>585)))).astype(np.float32),(0,0),1.6)
S=lo*A*np.maximum(warm,red)
S=clean(cv2.morphologyEx(S,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))*lo*A,300)*np.where(yy<560,np.maximum(warm,red),1)
def put(n,L): make.save(n,L)
make.OUT=OUTP
scarf=rgba(E,S);mits=rgba(E,M)
def over(a,b):
    a=a.astype(np.float32);b=b.astype(np.float32);k=b[...,3:]/255;o=np.maximum(a[...,3:]/255*(1-k)+k,1e-4)
    return np.dstack([(a[...,:3]*a[...,3:]/255*(1-k)+b[...,:3]*k)/o,o*255]).clip(0,255).astype(np.uint8)
import shutil
for n in('m','s','ms'): shutil.copy(OUTP+'top-puffer.webp',OUTP+f'top-sd-{n}.webp')
shutil.copy(OUTP+'top-tee.webp',OUTP+'top-sd-tees.webp');put('top-sd-tees-c',scarf)
put('top-sd-m-c',mits);put('top-sd-s-c',scarf);put('top-sd-ms-c',over(mits,scarf))
r,g,b=ch(R);RA=R[...,3]/255.
yel=((b<.72*g)&(r>1.02*g)&(g>.62*r)&(yy>520)&(yy<760)&(r>90)).astype(np.uint8)
yel=cv2.morphologyEx(yel,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))
yel=cv2.morphologyEx(yel,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
c,_=cv2.findContours(yel,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);f=np.zeros_like(yel);cv2.drawContours(f,[max(c,key=cv2.contourArea)],-1,1,-1)
f=f*(1-((np.abs(xx-388)<40)&(yy<560)&(yel==0)))
put('top-sd-raincoat',rgba(R,cv2.GaussianBlur(f.astype(np.float32),(0,0),.8)*RA))
pa=RA*(1-yel)*(yy>690)*(yy<912)*neutral(R)*(np.abs(xx-388)<115)
pa=np.maximum(clean(pa),cv2.morphologyEx((pa>.5).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))*RA)*(yy<912)
# up under the coat hem, so a shorter coat shows no gap
L=rgba(whiten(R,1.12),pa);row=int(np.argmax((pa>.5).sum(1)>150))+6
for k in range(700,row): L[k]=L[row]
put('bottom-sd-snowpants',L)
print(row)

from PIL import Image as I
bt=np.array(I.open(OUTP+'shoes-boots.webp').convert('RGBA'));top=np.where((bt[...,3]>128).any(1))[0][0];print('boots',top,bt.shape)
t=np.array(I.open(OUTP+'bottom-trousers.webp').convert('RGBA'));t[top+14:]=0;I.fromarray(t).save(OUTP+'bottom-sd-tucked.webp',quality=88,alpha_quality=92,method=5)
