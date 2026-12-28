# bake + aligned paintings -> the page's folder
import json,sys,re,math,os,shutil
import cv2,numpy as np,random
B,D='/tmp/w/bake8/','/home/user/corner-page3/'
src=open('/home/user/kuznia-ryftiv/art-src/base3d/corner.py').read(); g={'math':math}; exec(src[src.index('LOTS = [dict('):src.index('def wild(x, y)')],g)
d=json.load(open(B+'scene.json')); fov=2*math.atan(18/44)*180/math.pi
for f in os.listdir(B):
    if f.endswith('.webp') or f=='scene-data.json': shutil.copy(B+f,D+f)
d['houses']=['hall','forge','market','keep']; d['paint']=dict(fov=fov,aim=[-.8,.4,4.9],el=math.radians(41),tint='1.05, 1., .92',portal=[-10.4,14.4,8.2],shore=[-7.6,-4.1],rock=[.03,.2,.03,.09])
d['news']={'4':'armory','5':'shrine','6':'workshop','7':'beacon','8':'tap','9':'tap'}
d['home']=dict(x=-.8,y=1.2,z=4,az=0,el=41,zoom=1,tall=20); d['frame']=[23.4,23.6]
def rad(L): return max(math.dist(q,L['c']) for q in L['p'])
d['lots']=[dict(c=list(L['c']),z=L['z'],r=round(rad(L),2),**({'w':L['w']} if 'w' in L else {})) for L in g['LOTS'] if 'fix' not in L]
d['lands']=[dict(at=list(w['at']),r=list(w['r']),z=w['z'],heaps=len(w['heaps'])) for w in g['WILD']]
json.dump(d,open(D+'scene.json','w'))
S=int(sys.argv[3]) if len(sys.argv)>3 else 2560
for a,n in ((sys.argv[1],'paint'),(sys.argv[2],'land'),(sys.argv[4],'built')):
    p=cv2.imread(a); cv2.imwrite(D+n+'.webp',cv2.resize(p,(S,)*2,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,88])
# the sky behind the 3D is a painting of its own
p=cv2.imread('/tmp/w/skyw.png'); cv2.imwrite(D+'sky.webp',cv2.resize(p,(2048,int(p.shape[0]*2048/p.shape[1])),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84])
