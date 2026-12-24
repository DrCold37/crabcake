from items import *
# Diving gear: flippers replace the shoes, the snorkel mask sits on the face
E=G('E1b');r,g,b=[E[...,k].astype(np.float32) for k in range(3)];A=E[...,3]/255.
yel=((r>150)&(g>120)&(b<.62*g)&(yy>840)).astype(np.float32)
m=np.maximum(yel,A*(yy>885));m=clean(cv2.GaussianBlur(m,(0,0),.8)*A,200)
save('shoes-flippers',rgba(E,m))
teal=((b>r*1.12)&(g>r*1.08)).astype(np.uint8); orange=((r>1.7*g)&(r>2.0*b)&(r>120)&(xx>470)).astype(np.uint8)
m=((teal|orange)&(yy>150)&(yy<560)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
# thin shine on the lens so it reads as glass
n,l,st,_=cv2.connectedComponentsWithStats(m);k=st[:,4]>250;k[0]=False;m=k[l].astype(np.float32)
save('glasses-snorkel',rgba(E,cv2.GaussianBlur(m,(0,0),.9)*A))
E=G('E2a');hat(E,'traincap','brim',200)
