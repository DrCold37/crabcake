import sys
from PIL import Image
OUT='/home/user/crabcake/assets/avatar/'
for a in sys.argv[1:]:
    f,i=a.split(':');m=Image.open(f+'.webp').convert('RGBA');m=m.crop(m.point(lambda v:v).getchannel('A').point(lambda v:255*(v>20)).getbbox())
    s=440/max(m.size);m=m.resize((round(m.width*s),round(m.height*s)),Image.LANCZOS)
    c=Image.new('RGBA',(448,448));c.paste(m,((448-m.width)//2,444-m.height));c.save(OUT+'pet-'+i+'.webp',quality=86,method=6)
