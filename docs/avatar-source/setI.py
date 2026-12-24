from items import *
from setH import short
from setG import colour
E=G('C16a');costume(E,'bee',292)
a=E[...,3]/255.*(y<56)*(1-skinness(E))*ss(D(E),25,50);save('hat-antennae',rgba(E,dust(cv2.medianBlur((a*255).astype(np.uint8),3)/255.,120)))
E=G('C17a');
arm=(np.abs(xx-388)>112)&(y<555);knee=(y>560)&(y<655);neck=(np.abs(xx-388)<42)&(y<318)
a=E[...,3]/255.*np.where(arm|knee|neck,(1-skinness(E))*ss(D(E),18,36),1)*ss(-y,-727,-723)*(y>286);save('costume-explorer',rgba(E,dust(clean(a,200))))
#
hat(E,'safari','brim',160,tan=True)
