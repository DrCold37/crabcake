from items import *
from setG import colour
def ell(k=0): return (((np.abs(xx-388)-51)/(30+k))**2+((y-204)/(32+k))**2>1)
def big(a,area): return dust(a,area)
def held(E,id,x0=552):
    m=((E[...,3]>110)&(xx>np.where(y<330,x0,500))&(y<565)&((D(E)>40)&(skinness(E)<.5)|(B[...,3]<20)&(D(E)>40)&(skinness(E)<.6))).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8));n,l,st,_=cv2.connectedComponentsWithStats(cv2.dilate(m,np.ones((23,23),np.uint8)),connectivity=8);l=l*m
    big=[i for i in range(1,n) if st[i,4]>250];k=max(big,key=lambda i:st[i,1]+st[i,3]);m=(l==k).astype(np.uint8);m=(dust(m*1.,400)>0).astype(np.float32)
    save('held-'+id,rgba(E,np.maximum(cv2.GaussianBlur(m,(0,0),.8),0)*(E[...,3]/255.)))
def fill(m,area=1500):
    n,l,st,_=cv2.connectedComponentsWithStats((1-m).astype(np.uint8),connectivity=4)
    return np.maximum(m,np.isin(l,[i for i in range(1,n) if st[i,4]<area]).astype(np.uint8))
def onhead(E,id,ymax,area=300,extra=1):
    a=E[...,3]/255.*(y<ymax)*(np.abs(xx-388)<185)*(1-skinness(E))*ss(D(E),25,50)*extra
    m=cv2.morphologyEx((a>.5).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8));m=fill(m)*(E[...,3]>128)
    save('hat-'+id,rgba(E,dust(cv2.GaussianBlur(m.astype(np.float32),(0,0),.8),area)))
if __name__=='__main__':
    E=G('D1a');held(E,'wand')
    a=colour(E,'',lambda r,g,b:(r/g>2.1)&(r/b>1.9)&(y>125)&(y<262));save('glasses-round',rgba(E,big(a*ell(-3),900)))
    onhead(E,'catears',152)
    E=G('D2a');held(E,'balloon')
    E=load('D2b.webp');onhead(E,'flowers',128)
    r,g,b=[E[...,k].astype(np.float32)+1 for k in range(3)]
    m=((((b/g>1.02)&(r/g>1.22))|(lum(E)<95))&(y>132)&(y<258)&(np.abs(xx-388)<136)&(E[...,3]>128)&(D(E)>22)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    m=fill(cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))),9000)
    save('glasses-hearts',rgba(E,dust(cv2.GaussianBlur(cv2.medianBlur(m,5).astype(np.float32),(0,0),.8),900)))
    E=G('D3b');held(E,'paintbrush')
    a=colour(E,'',lambda r,g,b:(b/r<.5)&(g/r>.7)&(y>90)&(y<270));save('glasses-stars',rgba(E,big(a,900)))
    a=colour(E,'',lambda r,g,b:(b/r>1.12)&(y<262)&(xx<588));save('hat-headphones',rgba(E,big(a,900)))
