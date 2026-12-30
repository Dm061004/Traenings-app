import sys,json,gzip,struct,shutil;sys.path[:0]=['/home/user/kilder/tf/motions',S:='/tmp/claude-0/s/791776046461/scratchpad/tf']
import numpy as np
from pathlib import Path
from valg import V;from files import header,needs,DATA;from rig import Rig;import muscles
U=Path('/home/user/traenings-app/oev');[ (U/d).mkdir(parents=True,exist_ok=True) for d in('k','r','u')]
def gz(p,b):p.write_bytes(gzip.compress(b,9,mtime=0))
def pak(h,arr):   # samme TTF1-format
    lay,out={},b''
    for k,a in arr.items():lay[k]=[len(out),a.nbytes];out+=a.tobytes();out+=b'\0'*(-len(out)%4)
    t=json.dumps({**h,'layout':lay},separators=(',',':')).encode();s=-(-(8+len(t))//16)*16
    return b'TTF1'+struct.pack('<I',s)+t.ljust(s-8)+out
def med(j,b):   # json og bin i én fil
    t=json.dumps(j,separators=(',',':')).encode();s=-(-(8+len(t))//16)*16;return b'TTF1'+struct.pack('<I',s)+t.ljust(s-8)+b
G=[('Bryst',['Chest']),('Skuldre',['Side Delts','Front Delts','Rear Delts']),('Triceps',['Triceps']),('Biceps',['Biceps']),('Underarme',['Forearms']),('Mave',['Core','Obliques']),('Balder',['Glutes','Abductors']),('Baglår',['Hamstrings']),('Inderlår',['Adductors']),('Forlår',['Quads','Hip Flexors']),('Ryg',['Traps','Lats','Upper Back','Lower Back']),('Lægge',['Calves'])]
eq,rg=set(),set()
for v in V:
    for s in('male','female'):
        f=DATA/'clips'/f'{v}-{s}.bin';h=header(f);eq|=needs(h);rg.add(h['rig']);gz(U/'k'/f'{v}-{s}.gz',f.read_bytes())
for e in eq:gz(U/'u'/f'{e}.gz',med(json.load(open(DATA/'equipment'/f'{e}.json')),(DATA/'equipment'/f'{e}.bin').read_bytes()))
for r in rg:gz(U/'r'/f'{r}.gz',med(json.load(open(DATA/'rigs'/f'{r}.json')),(DATA/'rigs'/f'{r}.bin').read_bytes()))
for s in('male','female'):
    src=DATA/'clips'/f'dumbbell-lateral-raise-{s}.bin';b=src.read_bytes();h=header(src);o=struct.unpack('<I',b[4:8])[0]
    a=lambda k,t:np.frombuffer(b,t,h['layout'][k][1]//np.dtype(t).itemsize,o+h['layout'][k][0])
    rig=Rig(h['rig']);n=len(rig.joints);p=a('good','<f4').reshape(-1,n*12)[0]
    A=muscles.areas(rig);used=np.zeros(len(rig.tri),bool);F=[]
    for g,N in G:
        m=np.zeros(len(rig.tri),bool)
        for x in N:m|=A[x]
        m&=~used;used|=m;F.append(np.nonzero(m)[0])
    print(s,{g[0]:len(f) for g,f in zip(G,F)},'i alt',len(rig.tri))
    H=dict(rig=h['rig'],rigHash=h['rigHash'],fps=30,steps=[[0]],paths={'good':'good'},grupper=[g[0] for g in G],counts=[int(3*(~used).sum())]+[3*len(f) for f in F],colors=[0]*(len(G)+1),shadows=h['shadows'],camera={'center':[0,.5*rig.h,0],'from':[0,.06,1],'height':1.06*rig.h,'width':.5*rig.h})
    gz(U/'k'/f'krop-{s}.gz',pak(H,{'depth':np.zeros(2,'<f4'),'good':np.concatenate([p,p]).astype('<f4'),'faces':np.concatenate(F).astype('<u2')}))
    shutil.copy(DATA/'skins'/f'{s}.jpg',U/f'{s}.jpg')
shutil.copy('/home/user/kilder/tf/LICENSE',U/'LICENSE');shutil.copy(DATA/'equipment/gym3d-LICENSE.txt',U/'gym3d-LICENSE.txt')
