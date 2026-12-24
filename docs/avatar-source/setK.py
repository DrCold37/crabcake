from items import *
E=load('D4a.webp')
H_=E.copy();
s_=(skinness(E)>.35)&(y>66)
for c in range(255,522):
    r=np.where(s_[:,c])[0]
    if len(r): H_[r[0]-2:,c]=0
hat(H_,'piratehat','brim',165)
m=((lum(E)<70)&(y>120)&(y<262)&(np.abs(xx-388)<150)&(xx>395)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8));n,l,st,_=cv2.connectedComponentsWithStats(m);print(st[1:])
m=l==1+np.argmax(st[1:,4]);save('glasses-eyepatch',rgba(E,cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)))
