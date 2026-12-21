from pathlib import Path
import json,numpy as np
from scipy.stats import rankdata
def auc(y,s):
 n=sum(y);m=len(y)-n
 return (sum(rankdata(s)[y==1])-n*(n+1)/2)/(n*m) if m*n else np.nan
def report(y,p):
 tp,tn,fp,fn=[int(((y==a)&(p==b)).sum())for a,b in [(1,1),(0,0),(0,1),(1,0)]]
 return dict(n=len(y),tp=tp,tn=tn,fp=fp,fn=fn,acc=(tp+tn)/max(len(y),1),balanced=(tp/max(tp+fn,1)+tn/max(tn+fp,1))/2)
def load(name):return json.loads(Path(name+'.json').read_text())
ds=load('labels');sm=load('simple');nn=load('bert')
out={};errors=[]
for group in ('A','B','JNLI','PAWS'):
 prev=[];b=group in ('B','PAWS')
 for i,((g,y),base,(v,w))in enumerate(zip(ds,sm,nn,strict=True)):
  if g!=group:continue
  score=1-min(v[0],w[0]) if b else v[2]
  decision=int((np.argmax(v)!=0 or np.argmax(w)!=0)if b else np.argmax(v)==2)
  prev.append([y,decision,score,*base])
  if g in ('A','B') and decision!=y:errors.append([g,i,y,decision,round(score,3)])
 y,p,s,*base=np.array(prev).T
 z=[auc(y,a) for a in base]
 best=max(range(3),key=lambda i:abs(.5-z[i]))
 ctrl=base[best] if z[best]>=.5 else -base[best]
 mask=(s>=.9)|(s<=.1)
 rng=np.random.default_rng(27)
 boot=[]
 for j in range(1000):
  ix=rng.integers(0,len(y),len(y));a=auc(y[ix],s[ix]);boot.append([a,a-auc(y[ix],ctrl[ix])])
 d=dict(full=report(y,p),confident=report(y[mask],(s[mask]>=.9).astype(int)),auc=auc(y,s),raw_similarity=z,ci95=np.nanpercentile(boot,[2.5,97.5],axis=0).T.tolist())
 out[group]=d
 print(group,round(d['auc'],3),np.round(z,3),d['full'],d['confident']['n'])
Path('results.json').write_text(json.dumps(out,indent=2))
Path('errors.json').write_text(json.dumps(errors))
