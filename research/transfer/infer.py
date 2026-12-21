import torch,time,sys,json
from pathlib import Path
from transformers import AutoTokenizer,AutoModelForSequenceClassification
torch.set_num_threads(5)
tokenizer=AutoTokenizer.from_pretrained(sys.argv[1],local_files_only=True)
model=AutoModelForSequenceClassification.from_pretrained(sys.argv[1],local_files_only=True).eval()
rows=json.loads(Path('private.json').read_text())
pairs=[(i,j,p,h)for i,(g,a,b,_) in enumerate(rows)for j,(p,h) in enumerate([(a,b),(b,a)])if j==0 or g in ('B','BU','PAWS')]
pairs.sort(key=lambda x:len(x[2])+len(x[3]))
out=[[None,None]for _ in rows]
t0=time.time()
with torch.inference_mode():
 for i in range(0,len(pairs),16):
  part=pairs[i:i+16]
  batch=tokenizer([p for _,_,p,h in part],[h for _,_,p,h in part],padding=True,truncation=True,max_length=256,return_tensors='pt')
  y=model(**batch).logits.softmax(1).tolist()
  for (idx,j,_,_),s in zip(part,y):out[idx][j]=s
  if i%160==0:print(i,round(time.time()-t0,2),flush=True)
Path('bert.json').write_text(json.dumps(out))
print('complete',time.time()-t0)
