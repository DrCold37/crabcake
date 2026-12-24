# cat.py list 'id: { … }' … : add items to the catalog in the engine
import sys,re
p='/home/user/crabcake/crabcake-avatar.js';s=open(p).read();i=s.index('/*CATALOG*/');j=s.index('/*END*/');c=s[i:j]
l=sys.argv[1]
for it in sys.argv[2:]:
    k=re.match(r'\w+',it)[0]; m=re.search(r'\b'+l+r': \{',c);d=0;e=m.end()-1
    while True:
        d+={'{':1,'}':-1}.get(c[e],0)
        if d==0: break
        e+=1
    body=c[m.end():e].rstrip()
    if re.search(r'(^|[ ,{])'+k+r': \{',body): print('have',k);continue
    c=c[:m.end()]+(body+', ' if body.strip() else ' ')+it+' '+c[e:]
open(p,'w').write(s[:i]+c+s[j:])
