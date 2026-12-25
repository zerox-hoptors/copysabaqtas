# Strand picture for manes and tails: brightness of the strands and where hair ends (alpha).
import numpy as np,sys
from PIL import Image
r=np.random.default_rng(5);W,H=256,512;A=np.zeros((H*2,W*2));C=np.full((H*2,W*2),.55);y=np.arange(H*2)/(H*2)
for i in range(420):
    x0=r.uniform(.06,.94);end=r.uniform(.55,1.0)*(1-.25*abs(x0-.5)*2);pull=r.normal(0,.05);x=(x0+(x0-.5)*-.25*y**2+pull*y**2+.012*np.sin(y*r.uniform(4,12)+r.uniform(0,6)))*W*2
    b=np.clip(r.normal(.62,.17),.2,1);w=r.uniform(1.1,2.6)*(1-y/end*.6)
    for k in np.where(y<end)[0]:
        lo=int(max(0,x[k]-w[k]));hi=int(min(W*2-1,x[k]+w[k]))+1;C[k,lo:hi]=b;A[k,lo:hi]=1
im=np.dstack([C*255,A*255]).astype('u1');m=Image.merge('RGBA',[Image.fromarray(im[...,0])]*3+[Image.fromarray(im[...,1])]).resize((W,H),Image.LANCZOS);m.save(sys.argv[1],quality=82)
