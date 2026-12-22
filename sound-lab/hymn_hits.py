"""The drum hits of the hymn game: deep skin, dry rim, a double hit of each and the festival bell."""
from lab import *
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'somang', 'audio', 'sfx', '')
def cut(x,s):
    x=mono(x);i=int(np.argmax(np.abs(x)>.02*np.max(np.abs(x))));x=x[max(0,i-20):];n=int(s*SR);x=pad_to(x,n).copy();k=int(n*.45);x[-k:]*=np.linspace(1,0,k)**1.6;return x
def mixs(parts,s):
    out=np.zeros(int(s*SR))
    for x,g in parts:x=cut(x,s);out+=x/np.max(np.abs(x))*g
    return out
taiko=lambda p,v:note_sample(116,p,.5,v)
drum=lambda n,v,prog=0:note_sample(prog,n,.4,v,drum=True)
don=mixs([(taiko(48,120),.9),(drum(41,118,48),.35),(drum(36,115,16),.35)],.42)
big=mixs([(taiko(43,127),1),(drum(35,120,48),.5),(drum(36,122,16),.45),(drum(49,60,0),.05)],.75)
ka=mixs([(drum(37,120),.8),(drum(76,110),.42),(taiko(67,110),.3)],.2)
kab=mixs([(drum(37,127),.8),(drum(76,120),.45),(drum(39,110),.3),(taiko(64,120),.45)],.32)
bell=mixs([(note_sample(14,79,.6,110),.8),(note_sample(9,91,.4,100),.3)],.9)
for n,x,l in [('don',don,-14),('donbig',big,-12.5),('ka',ka,-15),('kabig',kab,-13.5),('dongdong',bell,-17)]:
    x=normalize(limit(x*1.2,-1.5),-1.5);encode_mp3(x,O+n+'.mp3',quality=5,channels=1);y=load(O+n+'.mp3');print(n,'%.2fs'%(len(y)/SR),'lufs %.1f'%loudness(y),'peak %.2f'%peak(y),os.path.getsize(O+n+'.mp3'))
