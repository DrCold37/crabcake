# pieces(sheet, gap): the separate things on a sheet, in reading order, each trimmed
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def pieces(name,gap=9,least=400,rows=1):
    im=Image.open(f'/home/user/w/art/{name}.webp').convert('RGBA');a=np.asarray(im)[:,:,3]
    k=max(1,round(gap*im.width/1008));m=nd.binary_dilation(a>40,iterations=k)
    lab,n=nd.label(m);out=[]
    for i,s in enumerate(nd.find_objects(lab)):
        mine=(lab[s]==i+1)&(a[s]>10)
        if mine.sum()<least*(im.width/1008)**2: continue
        ys,xs=np.where(mine);y0,x0=s[0].start,s[1].start
        p=np.asarray(im.crop((x0,y0,s[1].stop,s[0].stop))).copy();p[~mine]=0
        q=Image.fromarray(p).crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1));out.append((x0+xs.min(),y0+ys.min(),x0+xs.max()+1,y0+ys.max()+1,q))
    if rows==1: out.sort(key=lambda o:o[0])
    else: out.sort(key=lambda o:(int((o[1]+o[3])/2/im.height*rows),o[0]))
    return out
if __name__=='__main__':
    ps=pieces(sys.argv[1],int(sys.argv[2]) if len(sys.argv)>2 else 9,rows=int(sys.argv[3]) if len(sys.argv)>3 else 1)
    for i,p in enumerate(ps): print(i,p[:4])
