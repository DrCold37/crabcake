from make import *
def H(e,c=None):
    c=e if c is None else c
    return c-(c-e)*np.clip(((xx-388)/75)**2,0,1.3)
def G(n): 
    E,i=align(load(n+'.webp'));print(n,i);return E
def top(E,id,h,long=False,**k): return split(E,wear(E,286,700,long)*(y<h),'top-'+id,1.07,**k)
def bot(E,id,h,to,**k):
    a=wear(E,440,to)*(y>=h-1)*(np.abs(xx-388)<150); w=wear(B,462,566)*(y<h+2)
    M=E.copy();sel=(y<h)&(w>0);M[sel]=B[sel];return split(M,np.maximum(a,w*(y<h)),'bottom-'+id,1.07,**k)
def shoe(E,id,frm): return split(E,wear(E,frm,760),'shoes-'+id,1.05)
def hr(E,id,cut=300,**k):
    a=hair(E,cut);k.setdefault('vivid',True);return split(E,a,'hair-'+id,1.04,**k)
def long_hair(E,id,chin=286,tip=None,**k):
    "hair that hangs behind the shoulders: a front piece plus a back piece with the body-shaped hole filled in"
    a=hair(E,640); bare=np.maximum(wear(B,300,740),0)
    a=a*np.where((y>296)&(np.abs(xx-388)<83)&(y>455),0,1)*(y<560)
    m=(a>.5)
    # rows below the chin: everything between the outer edges is hair
    hull=np.zeros(m.shape,np.uint8);last=None
    side=m&(np.abs(xx-388)>84); rows=[r for r in range(OY+250,OY+600) if side[r].sum()>10]
    # stop at the first real gap below the shoulders
    lo=hi=None
    for r in range(OY+250,(max(rows) if tip is None else OY+tip)+1):
        c=np.where(m[r]&(np.abs(xx[r]-388)<200))[0]
        if len(c):
            lo=c[0] if lo is None or c[0]<lo+3 else lo; hi=c[-1] if hi is None or c[-1]>hi-3 else hi
        hull[r,lo:hi+1]=1
    need=(hull>0)&~m
    img=E[...,:3].copy();s=4
    sm=cv2.resize(img,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA);nm=cv2.dilate(cv2.resize(((need)|(~m&(y>250))).astype(np.uint8),(sm.shape[1],sm.shape[0]),interpolation=cv2.INTER_NEAREST),np.ones((3,3),np.uint8))
    fill=cv2.resize(cv2.inpaint(sm,nm,4,cv2.INPAINT_TELEA),(768,1024),interpolation=cv2.INTER_CUBIC)
    back=np.dstack([np.where(m[...,None],img,fill),E[...,3]]);ba=np.maximum(a,cv2.GaussianBlur(hull.astype(np.float32),(0,0),.8))*(y>200)
    split(back,ba,'hairback-'+id,1.0)
    split(E,a*ss(-y,-chin,-chin+26),'hair-'+id,1.04,**k)
def dust(a,area=300):
    n,l,st,_=cv2.connectedComponentsWithStats((a>.04).astype(np.uint8));k=st[:,4]>=area;k[0]=False;return a*k[l]
def back_hair(id,wide,low):
    "combed clay hair behind the shoulders, drawn because the art hides most of it"
    m=np.zeros((1024,768),np.uint8);t,b=OY+110,OY+low
    pts=[(388-wide+14,t),(388-wide,OY+300),(388-wide+4,b-46),(388-wide+26,b-12),(388-wide+66,b),(388+wide-66,b),(388+wide-26,b-12),(388+wide-4,b-46),(388+wide,OY+300),(388+wide-14,t)]
    cv2.fillPoly(m,[np.int32(pts)],1);m=(cv2.GaussianBlur(m.astype(np.float32),(0,0),9)>.5).astype(np.float32)
    u=(xx-388)/wide;s=u*(1+.10*np.sin((y-300)/90.))
    v=np.abs(np.sin(s*13))**.45; g=205+38*v-52*np.exp(-(u/.62)**4)*ss(-y,-430,-300)-22*np.abs(u)**6
    d=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5);g=g-34*np.exp(-d/9)
    g=np.clip(cv2.GaussianBlur(g,(0,0),1.2),0,255).astype(np.uint8);save('hairback-'+id,np.dstack([g,g,g,(cv2.GaussianBlur(m,(0,0),.9)*255).astype(np.uint8)]))
def costume(E,id,frm=292,bg=None,hands=226,under=12):
    if under: E=under_arms(E,under)
    a=E[...,3]/255.*(y>=frm)
    zone=(xx<hands)|(xx>776-hands)|((np.abs(xx-388)<40)&(y<322))
    d=ss(D(E),12,26)
    a=a*np.where(zone,(1-skinness(E))*d,1)
    a=clean(a,200)
    if bg is not None: a=a*(1-bg)
    a=dust(a*ss(-y,-727,-723));save('costume-'+id,rgba(E,a));return a
def under_arms(E,margin=12):
    "remove trimmings that hang just under the sleeves: they would swing with the arm"
    poly=np.zeros((1024,768),np.uint8);P=np.int32([(296,552),(240,556),(60,600),(60,790),(206,790),(238,742),(290,688),(311,655),(317,608)])
    cv2.fillPoly(poly,[P],1);poly=np.maximum(poly,cv2.fillPoly(np.zeros_like(poly),[np.int32([(776-x,y_) for x,y_ in P])],1))
    cs=np.arange(205,290);bot=[290+np.where(B[OY+290:OY+505,c,3]>128)[0].max() for c in cs]
    k,m=np.polyfit(cs,bot,1);low=k*np.minimum(np.arange(768),776-np.arange(768))+m+margin
    F=E.copy();F[(poly>0)&(y>low[None])&(np.abs(xx-388)>70)&(np.abs(xx-388)<200)]=0;return F
def hat(E,id,kind,ymax=200,tan=False,q=1):
    "kind: brim (hair hidden above the brim), hood (hair only shows inside the opening) or open"
    d=ss(D(E),16,34);a=E[...,3]/255.*(y<ymax)*d*(1 if tan else 1-skinness(E))
    m=cv2.morphologyEx((a>.5).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))
    n,l,st,_=cv2.connectedComponentsWithStats(m);big=1+np.argmax(st[1:,4]);keep=(l==big)
    if kind=='open' or q>1:
        keep=np.isin(l,[i for i in range(1,n) if st[i,4]>300])
    a=np.maximum(a*cv2.dilate(keep.astype(np.uint8),np.ones((3,3),np.uint8)),cv2.GaussianBlur((m*keep*(E[...,3]>200)).astype(np.float32),(0,0),.7)*keep)
    # small holes (highlights that look like skin) belong to the hat
    n2,l2,st2,_=cv2.connectedComponentsWithStats(((a<.5)&(E[...,3]>200)&(y<ymax-6)).astype(np.uint8))
    for i in range(1,n2):
        if st2[i,4]<2500 and l2[OY+215,388]!=i: a=np.maximum(a,cv2.dilate((l2==i).astype(np.uint8),np.ones((3,3),np.uint8)))
    save('hat-'+id,rgba(E,a));k=a>.5
    if kind=='open': return a
    cut=np.zeros(k.shape,np.uint8)
    if kind=='brim':
        cols=np.where(k.any(0))[0];low=np.zeros(768,int)
        for c in cols: low[c]=np.where(k[:,c])[0].max()-3
        low[:cols[0]]=low[cols[0]+4];low[cols[-1]+1:]=low[cols[-1]-4]
        for c in range(768): cut[:max(low[c],0),c]=255
    else:
        inv=((~k)&(y<ymax)).astype(np.uint8);n,l,st,_=cv2.connectedComponentsWithStats(inv);op=l==l[OY+215,388]
        op=cv2.dilate(op.astype(np.uint8),np.ones((9,9),np.uint8));cut[(op==0)]=255
    Image.fromarray(np.dstack([cut*0]*3+[cut])).save(OUT+'cut-'+id+'.webp',quality=60,alpha_quality=60,method=5);return a
def face(E,id,y0=130,y1=262):
    a=E[...,3]/255.*(y>y0)*(y<y1)*ss(D(E),18,36)*(1-skinness(E));a=clean(a,120)
    save('glasses-'+id,rgba(E,a));return a
def cape(E,id,mask,top,hem,w0,w1,also=None):
    "the cloth behind the body, with the body-shaped hole filled in"
    hull=np.zeros(mask.shape,np.uint8)
    cv2.fillPoly(hull,[np.int32([(388-w0,OY+top),(388+w0,OY+top),(388+w1,OY+hem),(388-w1,OY+hem)])],1)
    m=mask>.5;s=4;sm=cv2.resize(E[...,:3],None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA)
    solid=cv2.erode(m.astype(np.uint8),np.ones((7,7),np.uint8));nm=1-cv2.resize(solid,(192,256),interpolation=cv2.INTER_NEAREST)
    fill=cv2.resize(cv2.inpaint(sm,nm,4,cv2.INPAINT_TELEA),(768,1024),interpolation=cv2.INTER_CUBIC)
    L=np.where(solid[...,None]>0,E[...,:3],fill);a=np.maximum(mask*(y>top),cv2.GaussianBlur(hull.astype(np.float32),(0,0),.8))
    for n in [id]+(also or []): save(n,rgba(L,a))
def red(E):
    r,g,b=[E[...,k].astype(np.float32)+1 for k in range(3)];return ((r/g>1.8)&(r/b>1.6)&(r>60)).astype(np.float32)

def crownfix(n):
    "no scalp may show above the hair: stretch the top edge up to the bare head's top"
    L=np.array(Image.open(OUT+'hair-'+n+'.webp').convert('RGBA'));k=0
    for c in range(290,487):
        q=np.where(L[:600,c,3]>200)[0];o=np.where(B[:,c,3]>60)[0]
        if len(q) and 0<q[0]-o[0]+1<18: L[o[0]-1:q[0]+2,c]=np.r_[L[min(q[0]+3,1000),c,:3],255];L[o[0]-1,c,3]=120;k+=1
    save('hair-'+n,L);print('crown',n,k)
