"""v37: livelier motion for the finished buildings. Edits the exported json; run once after export.sh, then raise J in src/plaza3d.ts."""
import json
import os; P=os.path.join(os.path.dirname(__file__),'../../public/models/plaza/')
def ed(n,f):
    d=json.load(open(P+n+'.json'));f(d);json.dump(d,open(P+n+'.json','w'),separators=(',',':'))
def hall(d):
    for m in d['move']:
        if m['t']=='cloth': m['a']=1.25;m['c']=6
        if m['n']=='dummy' and m['t']=='swing': m['a']=.13;m['c']=9
    d['move']+=[{'n':'bell','t':'swing','ax':'x','a':.10,'c':4},{'n':'dummy','t':'spin','ax':'z','a':-6.2832,'on':[150,190,400,401]},{'n':'dummy','t':'spin','ax':'z','a':6.2832,'on':[318,352,400,401]}]
    d['emit'][0]['r']=3.4
    d['emit']+=[{'p':[1.55,-3.7,.6],'k':'ember','r':4},{'p':[.2,-.9,6.2],'k':'mote','r':16,'on':[206,226,276,312]}]
ed('hall',hall)
def flags(k,c):
    def f(d):
        for m in d['move']:
            if m['t']=='cloth': m['a']=round(m['a']*k,3);m['c']=c
    return f
ed('gate',flags(1.35,6)); ed('tower',flags(1.4,6)); ed('shrine',flags(1.4,6))
ed('workshop',lambda d:d['emit'][0].update(r=3.2))
def armory(d): d['emit'][0]['r']=14
ed('armory',armory)
def tower(d):
    for m in d['move']:
        if m['n']=='eye' and m['t']=='bob': m['a']=.2
    d['emit'][1]['r']=4
ed('tower',tower)
def vault(d):
    for m in d['move']:
        if m['n']=='key' and m['t']=='bob': m['a']=.18
        if m['n']=='key' and m['t']=='swing': m['a']=.85
    d['emit'][1]['r']=4
ed('vault',vault)
