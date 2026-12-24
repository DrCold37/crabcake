from items import *
def short(E,id): # short sleeves and bare knees: keep the child's own skin
    a=wear(E,286,724);save('costume-'+id,rgba(E,dust(a)))
if __name__=='__main__':
    E=load('C13a.webp');short(E,'soccer');hat(E,'cap','brim',165)
    E=G('C14a');costume(E,'snowsuit',292);hat(E,'beanie','brim',185)
    back_hair('long',157,456)
    E=G('C15a');short(E,'painter');hat(E,'party','open',120)
    for n in ('long','short','b1','g1','bob'): crownfix(n)
