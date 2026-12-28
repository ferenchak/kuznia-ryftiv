import cv2,numpy as np,random
p=cv2.imread('/tmp/w/paint2.png'); p=p[8:-8]; h,w=p.shape[:2]; k=1024/w; p=cv2.resize(p,(1024,round(h*k)),interpolation=cv2.INTER_AREA); h,w=p.shape[:2]; f=w/1080
m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[(np.array([[0,1500],[0,800],[60,620],[130,500],[185,460],[190,350],[350,340],[400,280],[415,290],[440,265],[480,290],[500,270],[525,185],[545,150],[565,185],[600,290],[690,180],[690,340],[780,380],[850,385],[870,470],[890,430],[1000,430],[1010,600],[960,640],[1060,800],[1060,1500]])*f).astype(np.int32)],255)
m=cv2.dilate(m,np.ones((9,9)))
# the hidden middle: soft cloud colour carried in from around, stars on top
low=cv2.resize(cv2.inpaint(cv2.resize(p,(w//8,h//8),interpolation=cv2.INTER_AREA),cv2.resize(m,(w//8,h//8),interpolation=cv2.INTER_NEAREST),9,cv2.INPAINT_TELEA),(w,h),interpolation=cv2.INTER_CUBIC); low=cv2.GaussianBlur(low,(0,0),24)
n=np.random.default_rng(3); fog=sum(cv2.resize(n.random((4*2**i,3*2**i)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)*.5**i for i in range(5)); fog=(fog-fog.min())/np.ptp(fog)
low=low*(.75+.5*fog[...,None]); random.seed(4); st=np.zeros((h,w),np.float32)
for i in range(320): cv2.circle(st,(random.randrange(w),random.randrange(h)),random.choice((0,0,1,1)),random.uniform(80,220),-1,cv2.LINE_AA)
low=np.clip(low+cv2.GaussianBlur(st,(0,0),.7)[...,None],0,255); a=cv2.GaussianBlur(m,(0,0),7)[...,None]/255.
cv2.imwrite('/home/user/corner-page2/sky.webp',(p*(1-a)+low*a).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
