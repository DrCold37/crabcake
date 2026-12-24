import sys
from PIL import Image,ImageDraw
out=sys.argv[1];n=sys.argv[2:];c=min(4,len(n));s=1600//c if c>1 else 900
r=(len(n)+c-1)//c;S=Image.new('RGB',(c*s,r*s),(150,190,220));d=ImageDraw.Draw(S)
for k,f in enumerate(n):
    i=Image.open(f).convert('RGBA');i.thumbnail((s,s));p=(k%c*s,k//c*s);S.paste(i,p,i);d.text((p[0]+4,p[1]+4),f,fill=(0,0,0))
S.save(out)
