"""Frame proposals and advisor checks. Unverified spans are never committed."""
import re
from functools import lru_cache
from scope import flags
from core import Fact
noun=r'[一-龥々ァ-ヶーA-Za-z0-9]+(?:み|り|れ|き|し|け|め|い|物)?'
@lru_cache(1)
def model():
 import neural
 return neural.load()
def guess(s):
 from neural import predict
 a,r=predict(model(),[(s,0,[0]*len(s))])
 return a[0],r[0]
def audit(s):
 if flags(s) or len(s)>63:return
 verb=re.search('引き渡した|手渡した|渡した|受け取った|受領した|移した|置いた|運んだ',s)
 if not verb or verb.end()!=len(s):return
 v=verb[0];k=1 if v in ['移した','置いた','運んだ'] else 0
 reverse=v in ('受け取った','受領した')
 roles={'は':2 if reverse else 1,'が':2 if reverse else 1,'を':3}
 roles.update({'から':1} if reverse else {'に':4 if k else 2})
 spans={};tags=[0]*len(s);pos=0
 for m in re.finditer(f'({noun})(から|は|が|を|に)',s[:verb.start()]):
  r=roles.get(m[2])
  if pos!=m.start() or not r or r in spans:return
  spans[r]=m[1];pos=m.end()
  tags[m.start():m.end(1)]=[r]*len(m[1])
 if len(spans)!=3 or pos!=verb.start() or spans.get(2)==spans[1]:return
 return k,tags
def decode(s,k,tags,i):
 words={n:''.join(c for c,j in zip(s,tags) if n==j)for n in range(1,5)}
 val=('授受','渡す人='+words[1],'受け手='+words[2]) if k==0 else ('移動','人='+words[1],'場所='+words[4])
 if s.endswith('置いた'):val=('置く',*val[1:])
 if s.endswith('運んだ'):val=('運搬',*val[1:])
 return Fact('本文','基準',words[3],'出来事',val,(i,))
def frame(s,i,use_net):
 check=audit(s)
 if check is None:return
 if use_net:
  proposal=guess(s)
  if proposal!=check:return
  check=proposal
 return decode(s,*check,i)
