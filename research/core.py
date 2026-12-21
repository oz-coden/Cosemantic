"""A finite constraint fragment. Each proof points to one-based sentence numbers."""
from dataclasses import dataclass,asdict
from itertools import combinations

@dataclass(frozen=True)
class Fact:
    world:str
    time:str
    subject:str
    axis:str
    value:tuple
    lines:tuple
    @property
    def key(self):
        return self.world,self.time,self.subject,self.axis
    def derives(self,other):
        if self.key!=other.key:return False
        a,b=self.value,other.value
        if self.axis=='内容':return a[0]==b[0] and (a[1] or not b[1])
        if self.axis in ('人数','入室者数'):
            return a[0]>=b[0] and (b[1] is None or a[1]!=None and a[1]<=b[1])
        if self.axis=='出来事':
            return set(b)<=set(a)
        return a==b

def join(a,b):return tuple(sorted(set(a.lines+b.lines)))
def closure(facts):
    from discourse import derive
    result={(x.key,x.value):x for x in facts}
    while True:
        more=[]
        for x in list(result.values()):
            for y in list(result.values()):
                inferred=derive(x,y)
                if inferred:
                    more.append(Fact(*inferred.key,inferred.value,join(x,y)))
                if (x.world,x.time)!=(y.world,y.time):continue
                if x.axis in ('人数','入室者数') and x.key==y.key:
                    lo=max(x.value[0],y.value[0])
                    hi=min((v for v in (x.value[1],y.value[1]) if v is not None),default=None)
                    if hi is None or lo<=hi:
                        more.append(Fact(*x.key,(lo,hi),join(x,y)))
                if x.axis==y.axis=='先行' and x.value[0]==y.subject:
                    more.append(Fact(x.world,x.time,x.subject,'先行',y.value,join(x,y)))
                if x.axis=='所属' and y.axis=='全称' and x.value[0]==y.subject:
                    more.append(Fact(x.world,x.time,x.subject,y.value[0],y.value[1:],join(x,y)))
        n=len(result)
        for z in more:result.setdefault((z.key,z.value),z)
        if len(result)==n:return list(result.values())

def conflict(a,b):
    if a.key!=b.key:return
    x,y=a.value,b.value
    if a.axis in ('人数','入室者数'):
        if (x[1]!=None and x[1]<y[0])or(y[1]!=None and y[1]<x[0]):return '人数の範囲が重ならない'
    if a.axis=='内容':
        if (x[1] or y[1]) and x[0]!=y[0]:return '限定された集合に別の要素がある'
    if a.axis in ('開閉','認知','計画','受取人') or a.axis.startswith('属性/'):
        if x!=y:return a.axis+'について両立しない記述'

def inspect_doc(doc):
    fs=closure(doc.facts)
    proof=[]
    for x in fs:
        if x.axis=='先行' and x.subject==x.value[0]:
            proof.append(dict(reason='先行関係が循環',lines=x.lines))
    for x,y in combinations(fs,2):
        why=conflict(x,y)
        if why:proof.append(dict(reason=why,lines=join(x,y)))
    from discourse import evidence
    ledger=evidence(fs)
    for rec in ledger:
        if rec['state']=='quarantine' and rec['axis']!='開閉':
            proof.append(dict(reason=rec['axis']+'の根拠が衝突',lines=rec['lines']))
    verdict='矛盾' if proof else '保留' if doc.unread or not fs else '両立'
    return dict(decision=verdict,ledger=ledger,bindings=doc.links,sources=doc.sources,advisor=doc.advice,conflicts=proof,unread=doc.unread,facts=list(map(asdict,fs)))

def compare(a,b):
    left,right=map(inspect_doc,(a,b))
    out=dict(left=left,right=right)
    if any(r['decision']!='両立' for r in (left,right)):
        return dict(out,decision='保留',reason='未解釈または内部矛盾')
    def residual(x,y):
        have=closure(y.facts)
        return [asdict(f)for f in x.facts if not any(g.derives(f)for g in have)]
    lost,added=residual(a,b),residual(b,a)
    label='変更' if lost and added else '欠落' if lost else '追加' if added else '保存'
    # The vocabulary is closed for this fragment. Unknown synonyms may appear as changes.
    return dict(out,decision='保存' if label=='保存' else '変化',kind=label,
                original_only=lost,rewrite_only=added,style=[a.style,b.style])
