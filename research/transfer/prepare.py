import json,csv,random,sys
from pathlib import Path
import pyarrow.parquet as pq
def tsv(name):return csv.reader((Path('../cases')/(name+'.tsv')).open(),delimiter='\t')
def make(jn,paws):
 rows=[]
 def add(group,p,h,y):rows.append([group,p,h,y])
 for _,a,b,c in tsv('consistency'):
  add('A',a,b,1);add('A',a,c,0)
 for _,k,a,b in tsv('equivalence'):add('B',a,b,int(k not in ['同じ','補足']))
 for name in ('challenge','fresh'):
  for k,p,*h in tsv(name):
   if h:add('B' if k!='保留' else 'BU',p,h[0],int(k=='変化'))
   else:
    a,b=p.rstrip('。').rsplit('。',1)
    add('A' if k!='保留' else 'AU',a+'。',b+'。',int(k=='矛盾'))
 src=[json.loads(s)for s in Path(jn).read_text().splitlines()]
 unique={}
 for r in src:unique.setdefault(tuple(sorted([r['sentence1'],r['sentence2']])),r)
 for r in random.Random(721).sample(list(unique.values()),400):
  add('JNLI',r['sentence1'],r['sentence2'],int(r['label']=='contradiction'))
 for r in random.Random(721).sample(pq.read_table(paws).to_pylist(),400):
  add('PAWS',r['sentence1'],r['sentence2'],1-int(r['label']))
 Path('private.json').write_text(json.dumps(rows,ensure_ascii=False))
 Path('labels.json').write_text(json.dumps([[g,y] for g,p,h,y in rows]))
if __name__=='__main__':make(*sys.argv[1:])
