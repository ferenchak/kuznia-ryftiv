# RealESRGAN .pth -> onnx, no torch: the .pth is a zip of a pickle and raw floats.
import zipfile,pickle,sys,numpy as np,onnx,collections
from onnx import helper as h,numpy_helper as nh,TensorProto as T
def load(p):
    z=zipfile.ZipFile(p); root=z.namelist()[0].split('/')[0]
    class U(pickle.Unpickler):
        def find_class(s,m,n):
            if n=='_rebuild_tensor_v2': return lambda st,off,size,stride,*a: st[off:off+int(np.prod(size))].reshape(size)
            if n=='FloatStorage': return 'f'
            if n=='OrderedDict': return collections.OrderedDict
            raise ValueError((m,n))
        def persistent_load(s,i): return np.frombuffer(z.read(f'{root}/data/{i[2]}'),np.float32)
    return U(z.open(f'{root}/data.pkl')).load()['params_ema']
w,nb,dst=sys.argv[1],int(sys.argv[2]),sys.argv[3]; P=load(w); N=[]; I=[]; k=[0]
def op(t,*i,**a): k[0]+=1; o=f't{k[0]}'; N.append(h.make_node(t,list(i),[o],**a)); return o
def cst(n,v): I.append(nh.from_array(np.asarray(v,np.float32),n)); return n
s2=cst('s2',.2); sc=cst('sc',[1,1,2,2])
def conv(n,x):
    for q in('weight','bias'): I.append(nh.from_array(np.ascontiguousarray(P[f'{n}.{q}']),f'{n}.{q}'))
    return op('Conv',x,f'{n}.weight',f'{n}.bias',kernel_shape=[3,3],pads=[1,1,1,1])
L=lambda x:op('LeakyRelu',x,alpha=.2); up=lambda x:op('Resize',x,'',sc,mode='nearest',nearest_mode='floor',coordinate_transformation_mode='asymmetric')
f=conv('conv_first','x'); b=f
for i in range(nb):
    r=b
    for d in(1,2,3):
        fs=[r]
        for c in range(1,5): fs.append(L(conv(f'body.{i}.rdb{d}.conv{c}',op('Concat',*fs,axis=1) if c>1 else r)))
        r=op('Add',op('Mul',conv(f'body.{i}.rdb{d}.conv5',op('Concat',*fs,axis=1)),s2),r)
    b=op('Add',op('Mul',r,s2),b)
f=op('Add',f,conv('conv_body',b)); f=L(conv('conv_up1',up(f))); f=L(conv('conv_up2',up(f))); o=conv('conv_last',L(conv('conv_hr',f)))
g=h.make_graph(N,'g',[h.make_tensor_value_info('x',T.FLOAT,[1,3,None,None])],[h.make_tensor_value_info(o,T.FLOAT,None)],I)
m=h.make_model(g,opset_imports=[h.make_opsetid('',17)],ir_version=9); onnx.save(m,dst); print('ok',len(N))
