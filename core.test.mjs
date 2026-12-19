import test from 'node:test'
import assert from 'node:assert/strict'
import {compare} from './core.mjs'
for (const [a,b,v] of [
  ['申請は任意です。','Applying is optional.', 'equivalent'],
  ['申請は必須です。','You must not apply.', 'changed'],
  ['申請は禁止です。','You must not apply.', 'equivalent'],
  ['申請は任意です。','You must apply.', 'changed'],
  ['100人以下','Fewer than 101 people','equivalent'],
  ['100以下','Less than 101','unknown'],
  ['1分以内','At most 60 seconds','equivalent'],
  ['1分以下','At most 60 seconds','equivalent'],
  ['1分以下','Less than 60 seconds','changed'],
  ['0人未満','At most 0 people','changed'],
  ['10秒以下','At most 10 people','unknown'],
  ['申請は原則必須です。','You must apply.', 'unknown'],
  ['100人以下','At most 100 people except staff','unknown'],
  ['100人以下','At most 100 people. No fee.', 'unknown'],
  ['','', 'unknown'], ['a','a','equivalent']
]) test(a+' ↔ '+b,()=>{
  for(const pair of [[a,b],[b,a]]) assert.equal(compare(...pair).verdict,v)
})
test('counterexample',()=>{
  const r=compare('100以下','Less than 101',{domain:'real'})
  assert.deepEqual([r.witness,r.beforeAccepts,r.afterAccepts],[100.5,false,true])
})
test('3200 boundary comparisons against independent enumeration',()=>{
  const ops=['以下','以上','未満','超'], en=['at most','at least','less than','more than']
  const ok=(v,n,i)=>[v<=n,v>=n,v<n,v>n][i]
  for(const domain of ['integer','real']) for(let x=0;x<10;x++) for(let y=0;y<10;y++)
    for(let i=0;i<4;i++) for(let j=0;j<4;j++){
      let same=true
      for(let v=-1;v<=10;v+=domain==='integer'?1:.5) if(ok(v,x,i)!==ok(v,y,j))same=false
      const r=compare(x+ops[i],en[j]+' '+y,{domain})
      assert.equal(r.verdict,same?'equivalent':'changed')
      if(!same)assert.notEqual(ok(r.witness,x,i),ok(r.witness,y,j))
    }
})
