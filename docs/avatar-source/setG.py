from items import *
def colour(E,id,test):
    r,g,b=[E[...,k].astype(np.float32)+1 for k in range(3)]
    m=(test(r,g,b)&(E[...,3]>128)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    n,l,st,_=cv2.connectedComponentsWithStats(m);m=np.isin(l,[i for i in range(1,n) if st[i,4]>250]).astype(np.uint8)
    return cv2.GaussianBlur(cv2.medianBlur(m,5).astype(np.float32),(0,0),.8)*(E[...,3]/255.)
if __name__=='__main__':
    E=G('C10b');hat(E,'hockeyhelmet','brim',165);E[y<297]=0;costume(E,'hockey',292)
    E=G('C11a');costume(E,'knight',292);hat(E,'knighthelm','hood',300)
    E=G('C12b');save('glasses-goggles',rgba(E,dust(colour(E,'goggles',lambda r,g,b:(b/r>1.35)&(y<262)&(y>110)&(((np.abs(xx-388)-52)/30)**2+((y-203)/32)**2>1)),3000)))
    hs=cv2.cvtColor(E[...,:3],cv2.COLOR_RGB2HSV);p=((hs[...,1]>70)&(xx>416)&(xx<480)&(y>335)&(y<415)).astype(np.uint8);p=cv2.dilate(p,np.ones((9,9),np.uint8))
    E=np.dstack([cv2.inpaint(E[...,:3].copy(),p,5,cv2.INPAINT_TELEA),E[...,3]]);costume(E,'scientist',292)
