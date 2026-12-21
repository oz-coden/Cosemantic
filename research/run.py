from core import inspect_doc,compare
from discourse import expand,document
from itertools import product
from difflib import SequenceMatcher
import json,sys,re

def delta(a,b):
    if a['axis']==b['axis']=='出来事':
        return {'removed':sorted(set(a['value'])-set(b['value'])),'added':sorted(set(b['value'])-set(a['value']))}
    return dict(before=a['value'],after=b['value'])
def differences(r):
    if 'kind' not in r or r['kind']=='保存':return []
    out=[]
    for k,side,other in [('original_only','left','right'),('rewrite_only','right','left')]:
        for f in r[k]:
            candidates=[x for x in r[other]['facts'] if all(x[p]==f[p] for p in ['subject','axis','world','time'])]
            if len(candidates)==1:
                a,b=(f,candidates[0])if side=='left' else (candidates[0],f)
                item=dict(subject=f['subject'],axis=f['axis'],original=a['lines'],rewrite=b['lines'],difference=delta(a,b))
            else:item=dict(side=side,unmatched=f)
            if item not in out:out.append(item)
    return out
def locate(text,lines,value):
    if not isinstance(value,str) or not value:return []
    return [[i,m.start(),m.end()] for i,s in enumerate(text.split('。'),1) if i in lines
            for m in re.finditer(re.escape(value),s)]
def highlight(x,r):
    "Emit lexical anchors only for unique event participants and attributes."
    marks=[]
    for edit in r['changes']:
        if edit.get('axis')!='出来事':continue
        diff=edit['difference']
        for key,which,lines in [('removed','a','original'),('added','b','rewrite')]:
            for feature in diff[key]:
                if '=' not in feature:continue
                role,value=feature.split('=',1)
                hits=locate(x[which],edit[lines],value)
                marks.append(dict(side=which,role=role,value=value,span=hits[0] if len(hits)==1 else None))
    return marks
def ranges(a,b):
    return [dict(original=[l,h,a[l:h]],rewrite=[i,j,b[i:j]]) for op,l,h,i,j in SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if op!='equal']
def analyze(x,use_net=False):
    def reads(t):return [document(s,use_net) for s in expand(t)]
    if x['task']=='A':
        results=[inspect_doc(d) for d in reads(x['text'])]
    elif x['task']=='B':
        results=[]
        for a,b in product(reads(x['a']),reads(x['b'])):
            r=compare(a,b);r['changes']=differences(r)
            if r['changes']:
                r['text_edits']=ranges(x['a'],x['b'])
                r['anchors']=highlight(x,r)
            results.append(r)
    else:raise ValueError('task')
    if not results:return dict(decision='保留',reason='解釈候補上限')
    if len(results)==1:return results[0]
    labels={r['decision'] for r in results}
    kinds={r.get('kind')for r in results}
    return dict(decision=next(iter(labels)) if len(labels)==1 else '保留',
                kind=next(iter(kinds)) if len(kinds)==1 else None,readings=results,
                reason='解釈で結論が分かれる' if len(labels)>1 else '各解釈で主判定が一致')
if __name__=='__main__':
    for line in sys.stdin:
        x=json.loads(line)
        print(json.dumps(dict(id=x.get('id'),**analyze(x,'--net' in sys.argv)),ensure_ascii=False))
