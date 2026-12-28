# look.py glb out.png y0 y1 view(front|left|back|right) [px per unit*1195] : flat z-buffered view with a grid in card points
import sys,bpy,numpy as np
from numba import njit
from PIL import Image,ImageDraw
src,out,y0,y1,views,k=sys.argv[-6:]; y0,y1,k=float(y0),float(y1),float(k)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
b=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices)); me=b.data; me.calc_loop_triangles(); n=len(me.loop_triangles)
tl=np.empty(n*3,np.int32); me.loop_triangles.foreach_get('loops',tl); tv=np.empty(n*3,np.int32); me.loop_triangles.foreach_get('vertices',tv)
co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)[tl]
im=max(bpy.data.images,key=lambda i:i.size[0]); N=im.size[0]; px=np.empty(N*im.size[1]*4,np.float32); im.pixels.foreach_get(px); T=px.reshape(im.size[1],N,4)[::-1,:,:3].copy()
SG=float(__import__('os').environ.get('SG','-1'))
@njit
def ras(P,D,U,T,W,H):
    o=np.full((H,W,3),.2,np.float32); z=np.full((H,W),-1e9,np.float32); N=T.shape[0]
    for t in range(len(P)//3):
        a,b,c=P[3*t],P[3*t+1],P[3*t+2]; d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if d*SG<1e-9: continue
        for y in range(max(0,int(min(a[1],b[1],c[1]))),min(H,int(max(a[1],b[1],c[1]))+2)):
            for x in range(max(0,int(min(a[0],b[0],c[0]))),min(W,int(max(a[0],b[0],c[0]))+2)):
                p=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d; q=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d; r=1-p-q
                if p<-.001 or q<-.001 or r<-.001: continue
                e=p*D[3*t]+q*D[3*t+1]+r*D[3*t+2]
                if e>z[y,x]:
                    z[y,x]=e; u=p*U[3*t,0]+q*U[3*t+1,0]+r*U[3*t+2,0]; v=p*U[3*t,1]+q*U[3*t+1,1]+r*U[3*t+2,1]
                    o[y,x]=T[min(N-1,max(0,int((1-v)*N))),min(N-1,max(0,int(u*N)))]
    return o
V=co[tv]; PY=(1-V[:,2])*1195; hw=300 if y1-y0>500 else (y1-y0)*.6; tiles=[]
for v in views.split(','):
    s,d={'front':(V[:,1],V[:,0]),'back':(-V[:,1],-V[:,0]),'left':(-V[:,0],V[:,1]),'right':(V[:,0],-V[:,1])}[v]
    W,H=int(2*hw*k),int((y1-y0)*k); P=np.stack([(s*1195+hw)*k,(PY-y0)*k],-1).astype(np.float64)
    o=Image.fromarray((np.clip(ras(P,d.astype(np.float64),uv.astype(np.float64),T,W,H),0,1)*255).astype(np.uint8)); dr=ImageDraw.Draw(o)
    st=20 if y1-y0<300 else 50
    for g in range(int(-hw//st*st),int(hw),st): dr.line([((g+hw)*k,0),((g+hw)*k,8)],fill=(255,255,0)); dr.text(((g+hw)*k+2,8),str(g),fill=(255,255,0))
    for g in range(int(y0//st*st),int(y1),st): dr.line([(0,(g-y0)*k),(8,(g-y0)*k)],fill=(255,255,0)); dr.text((10,(g-y0)*k-5),str(g),fill=(255,255,0))
    tiles.append(o)
o=Image.new('RGB',(sum(t.width for t in tiles),tiles[0].height)); x=0
for t in tiles: o.paste(t,(x,0)); x+=t.width
o.save(out); print(o.size)
