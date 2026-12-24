import sys
from items import *
def back(f,id,k=.86,dy=0,cy=560):
    i=np.array(Image.open(f+'.webp').convert('RGBA').resize((1024,1024),Image.LANCZOS))
    M=np.float32([[k,0,388-516*k],[0,k,cy-cy*k+dy]]);P=i.astype(np.float32);P[...,:3]*=P[...,3:]/255
    P=cv2.warpAffine(P,M,(768,1024),flags=cv2.INTER_AREA);P[...,:3]/=np.maximum(P[...,3:],1)/255
    save('back-'+id,np.clip(P,0,255).astype(np.uint8))
if __name__=='__main__':
    E=G('C18b');costume(E,'mermaid',292);hat(E,'tiara','open',58,tan=True)
    back('W1a','fairywings',.84)
