# bake + paintings -> the page: finish6.py paint land built
import json,sys,math,os,shutil,cv2,random

B,D='/tmp/w/v6/bake9/','/home/user/corner-page4/'; src=open('/tmp/w/v6/corner8.py').read(); g={'math':math}; exec(src[src.index('ROWS = ['):src.index('def wild(x, y)')],g)
d=json.load(open(B+'scene.json'))
for f in os.listdir(B):
    if f.endswith('.webp') or f=='scene-data.json': shutil.copy(B+f,D+f)
A=[0,-7.3,1.0]; d['houses']=['hall','forge','market','keep']; d['paint']=dict(fov=2*math.atan(18/60.5)*180/math.pi,aim=A,el=math.radians(52),tint='1.05, 1., .92',portal=[-10,14.6,7.6],shore=[-13.01,-9.5],rock=[.09,.05,.47,.04])
d['news']={'4':'armory','5':'shrine','6':'workshop','7':'beacon','8':'tap','9':'tap'}
d['home']=dict(x=0,y=A[1]+30,z=1,az=0,el=52,zoom=1,tall=20); d['frame']=[15.2,32.5]
rad=lambda L:max(math.dist(q,L['c']) for q in L['p'])
d['lots']=[dict(c=list(L['c']),z=L['z'],r=round(rad(L),2),**({'w':L['w']} if 'w' in L else {})) for L in g['LOTS'] if 'fix' not in L]
d['lands']=[dict(at=list(w['at']),r=list(w['r']),z=w['z'],heaps=len(w['heaps'])) for w in g['WILD']]
json.dump(d,open(D+'scene.json','w'))
for a,n in zip(sys.argv[1:4],('paint','land','built')): cv2.imwrite(D+n+'.webp',cv2.resize(cv2.imread(a),(1280,2560),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,88])
