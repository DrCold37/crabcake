from items import *
# Builder's hard hat. Its bright yellow looks like skin, so above the brim take everything that is not background
E=G('J1a');a=hat(E,'hardhat','brim',172)
k=a>.5;low=np.array([np.where(k[:,c])[0].max() if k[:,c].any() else 0 for c in range(768)])
r,g,b=[E[...,q].astype(np.float32)+1 for q in range(3)]
up=(yy<low[None]-6)|((yy<=low[None])&(b/r<.5))
save('hat-hardhat',rgba(E,np.maximum(a,E[...,3]/255.*up)))
