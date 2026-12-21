from collections import Counter
import json,spacy
from pathlib import Path
def dice(a,b):
 return 2*sum((Counter(a)&Counter(b)).values())/max(1,len(a)+len(b))
nlp=spacy.load('ja_ginza')
rows=json.loads(Path('private.json').read_text())
ss=list(dict.fromkeys(s for _,a,b,_ in rows for s in (a,b)))
features={}
for s,doc in zip(ss,nlp.pipe(ss,batch_size=32)):
 features[s]=([t.lemma_ for t in doc if not t.is_punct],[(t.lemma_,t.dep_,t.head.lemma_) for t in doc if t.pos_ in ['NOUN','VERB','PROPN','NUM','ADJ']])
out=[]
for g,a,b,y in rows:
 out.append([dice(a,b)]+[dice(u,v) if u or v else 0 for u,v in zip(features[a],features[b])])
Path('simple.json').write_text(json.dumps(out))
