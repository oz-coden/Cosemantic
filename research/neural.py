"""Optional character Transformer. Model proposes a frame and labels spans in reading order."""
import sys
BASE='base' in sys.argv
CLEAN='clean' in sys.argv
import torch as t,random,json
from torch import nn
from pathlib import Path
t.set_num_threads(2)
verbs=[['渡した','手渡した','引き渡した'],['受け取った','受領した'],['置いた','運んだ','移した'],['見せた','渡さなかった','貸した','返した','置く予定だ']]
def data(split):
 g=random.Random(260+split)
 people=['葵 姉 店長 店員 少年 父 教師 助手 母 娘 兄 太郎','渚 花子 職人 教員 祖母 係員 修理工 杏'][split].split()
 items=['本 鍵 荷物 帽子 手紙 時計 鞄','原稿 包み 折紙 手帳 模型 切符'][split].split()
 where=['倉庫 玄関 棚 箱 台所','本館 屋上 庭 書斎'][split].split()
 rows=[]
 for i in range(2560 if not split else 480):
  k=i%4;a,b=g.sample(people,2);x=g.choice(items);v=g.choice(verbs[k])
  if k==2:b=g.choice(where)
  parts=[(a,g.choice('はが'),2 if k==1 else 1),(b,'から' if k==1 else 'に',1 if k==1 else 4 if k==2 else 2),(x,'を',3)]
  if split or (not BASE and g.random()<.7):g.shuffle(parts)
  elif g.random()<.5:parts[1:]=parts[1:][::-1]
  s='';tags=[]
  for word,p,role in parts:
   s+=word+p;tags.extend([role]*len(word)+[0]*len(p))
  rows.append((s+v,[0,0,1,2][k],tags+[0]*len(v) if k!=3 or CLEAN else [0]*len(s+v)))
 return list({r[0]:r for r in rows}.values())
vocab=''.join(sorted(set(''.join(x for x,*_ in data(0)))))
def batch(rows):
 pad=lambda xs,v:nn.utils.rnn.pad_sequence([t.tensor(x)for x in xs],batch_first=True,padding_value=v)
 return pad([[vocab.find(c)+2 for c in s]for s,_,_ in rows],0),t.tensor([k for _,k,_ in rows]),pad([y for _,_,y in rows],-100)
class Model(nn.Module):
 def __init__(self):
  super().__init__();d=96
  self.e=nn.Embedding(len(vocab)+2,d);self.p=nn.Embedding(64,d)
  self.stack=nn.TransformerEncoder(nn.TransformerEncoderLayer(d,4,3*d,batch_first=True,norm_first=True),3,enable_nested_tensor=False)
  self.head=nn.Sequential(nn.LayerNorm(d),nn.Linear(d,8))
 def forward(self,x):
  z=self.head(self.stack(self.e(x)+self.p(t.arange(x.size(1))),src_key_padding_mask=x.eq(0)))
  return z[:,0,:3],z[:,:,3:]
@t.no_grad()
def predict(net,rows):
 x,k,y=batch(rows);a,r=net(x)
 return a.argmax(-1).tolist(),r.argmax(-1).tolist()
def load():
 n=Model();n.load_state_dict(t.load(Path(__file__).with_name('clean.pt'),weights_only=True));return n.eval()
if __name__=='__main__':
 t.manual_seed(43);g=random.Random(43);ds=data(0);test=data(1)
 net=Model();opt=t.optim.AdamW(net.parameters(),lr=.001)
 print(len(ds),len(test),sum(p.numel()for p in net.parameters()),flush=True)
 for epoch in range(7):
  net.train();g.shuffle(ds)
  for i in range(0,len(ds),48):
   x,k,y=batch(ds[i:i+48]);x[(y>0)&(t.rand(x.shape)<.80)]=1
   a,r=net(x);loss=nn.functional.cross_entropy(a,k)+nn.functional.cross_entropy(r.transpose(1,2),y)
   opt.zero_grad();loss.backward();nn.utils.clip_grad_norm_(net.parameters(),1);opt.step()
  a,r=predict(net.eval(),test)
  print(epoch,sum(k==j for (_,k,_),j in zip(test,a)),sum(k==j and y==z[:len(s)] for (s,k,y),j,z in zip(test,a,r)),flush=True)
 t.save(net.state_dict(),'first.pt' if BASE else 'clean.pt' if CLEAN else 'frames.pt')
