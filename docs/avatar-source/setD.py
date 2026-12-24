from items import *
E=load('t6.webp',True);E,_=align(E);costume(E,'pirate')
E=G('C1a');E[(y<345)&(np.abs(xx-388)>92)&(y>299)&(skinness(E)>.2)]=0;costume(E,'astronaut',300);hat(E,'helmet','hood',326)
E=G('C3b');g_=E.astype(np.float32);green=cv2.morphologyEx(((g_[...,1]>g_[...,0]*1.08)&(g_[...,1]>45)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((7,7),np.uint8));green=cv2.dilate(green,np.ones((3,3),np.uint8))
F=E.copy();F[(np.abs(xx-388)>84)&(y<462)&(y>285)&(green==0)]=0;F[y>722]=0;F=under_arms(F,2);costume(F,'dino',292,under=0);hat(E,'dinohood','hood',300)
E=G('C4a');costume(E,'wizard',under=0);hat(E,'witch','brim',150)
E=G('C2b');c=red(E)*(y>330)*(y<615)*(np.abs(xx-388)>74)*(E[...,3]>128)
c=cv2.morphologyEx(c,cv2.MORPH_OPEN,np.ones((5,5)))
costume(E,'superhero',bg=cv2.dilate(c,np.ones((3,3))));cape(E,'costumeback-superhero',c,322,604,72,146,['back-cape']);face(E,'mask')
