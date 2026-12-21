"""Post-hoc check of unanswered Semantics 02 items. Ambiguous cases are scored separately."""
import json
from pathlib import Path
s=json.load(open('bert.json'))
d=json.load(open('labels.json'))
rows=[]
for i in (58,62,65,73,78,79):
 g,y=d[i];a,b=s[i]
 v=(a.index(max(a))==2) if g.startswith('A')else not (max(a)==a[0] and max(b)==b[0])
 q=a[2] if g.startswith('A') else 1-min(a[0],b[0])
 rows.append(dict(index=i,task=g,gold=None if 'U'in g else y,decision=int(v),positive_score=q))
print(rows)
Path('fallback.json').write_text(json.dumps(rows,indent=1))
