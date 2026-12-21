from neural import *
from frames import audit
from collections import Counter
def main():
 rows=data(1)
 result={}
 for name in ['first','frames','clean','rules']:
  if name!='rules':
   net=Model();net.load_state_dict(t.load(name+'.pt',weights_only=True))
   ks,ys=predict(net.eval(),rows)
  counts=Counter()
  for i,(s,k,y) in enumerate(rows):
   candidate=audit(s)
   if name!='rules':
    pred=ks[i],ys[i][:len(s)]
    counts['class']+=int(k==ks[i])
    counts['frame']+=int(k==ks[i] and (k==2 or y==pred[1]))
    if candidate!=pred:candidate=None
   counts['positive' if k!=2 else 'negative']+=1
   if candidate:counts['accepted_correct' if candidate==(k,y)else 'accepted_wrong']+=1
   else:counts['held' if k!=2 else 'rejected_negative']+=1
  result[name]=dict(counts)
 print(result)
 Path('net_eval.json').write_text(json.dumps(result,indent=1))
if __name__=='__main__':main()
