"""Recount the primary decisions. No credit for abstention on decidable items."""
from pathlib import Path
from collections import Counter
import csv,sys,json
from run import analyze

def rows(name):
    with (Path(__file__).parent/'cases'/(name+'.tsv')).open(encoding='utf8') as f:
        yield from csv.reader(f,delimiter='\t')

def cases():
    for _,text,bad,ok in rows('consistency'):
        yield 'dev','矛盾',dict(task='A',text=text+bad)
        yield 'dev','両立',dict(task='A',text=text+ok)
    for _,kind,a,b in rows('equivalence'):
        yield 'dev','保存' if kind in ('同じ','補足') else '変化',dict(task='B',a=a,b=b)
    for name in ('challenge','fresh'):
        for label,a,*b in rows(name):
            yield name,label,dict(task='B',a=a,b=b[0]) if b else dict(task='A',text=a)

counts=Counter()
for group,label,item in cases():
    pred=analyze(item)['decision']
    result=('required_hold' if pred==label else 'overclaim') if label=='保留' else (
        'correct' if pred==label else 'missed' if pred=='保留' else 'wrong')
    counts[group,item['task'],result]+=1
for key,n in sorted(counts.items()): print(*key,n)
assert sum(counts.values())==80
if len(sys.argv)>1:
    records=[json.loads(s) for s in Path(sys.argv[1]).read_text(encoding='utf8').splitlines()]
    pairs=set()
    tally=Counter()
    matches=0
    for row in records:
        a,b=row['sentence1'],row['sentence2']
        pairs.add(tuple(sorted((a,b))))
        y=row['label']=='contradiction'
        matches+=('-g' in row['yjcaptions_id'])==y
        common=sum((Counter(a)&Counter(b)).values())
        flag=200*common>=81*(len(a)+len(b))
        tally[y,flag]+=1
    tp,fn,fp,tn=[tally[k] for k in [(1,1),(1,0),(0,1),(0,0)]]
    print('rows unordered_pairs metadata_matches TP FN FP TN F1')
    print(len(records),len(pairs),matches,tp,fn,fp,tn,2*tp/(2*tp+fp+fn))
