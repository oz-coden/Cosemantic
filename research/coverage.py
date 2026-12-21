"""Coverage probe only, no label remapping from NLI to equivalence."""
import json,sys,hashlib
from collections import Counter
from pathlib import Path
from run import analyze
data=Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(data).hexdigest()=='39a41d5a112cc6c5baafa7d2464e579843e904a4b7206a4e905517a257f6459c'
d=Counter();a=Counter();sentences=set()
for l in data.splitlines():
 r=json.loads(l);p,h=r['sentence1'],r['sentence2']
 sentences.update((p,h))
 d[analyze(dict(task='B',a=p,b=h))['decision']]+=1
for s in sentences:a[analyze(dict(task='A',text=s))['decision']]+=1
print(a,d)
Path('coverage.json').write_text(json.dumps(dict(unique=a,pairs=d),ensure_ascii=False))
