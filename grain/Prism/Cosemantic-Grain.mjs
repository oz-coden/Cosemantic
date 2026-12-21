// A second grammar, independent of Scope's token boundaries and logical compiler.
function senseLines(s){
 return s.normalize('NFC').trim().replace(/[０-９]/g,d=>String.fromCharCode(d.charCodeAt(0)-65248)).replace(/。$/,'').split(/。\s*|\n+/).map(t=>t.trim())
}
const senseValid=(p,h)=>[p,h].every(s=>typeof s==='string'&&s.trim()&&s.length<=512)
const senseName=s=>/^(?:[\p{Script=Han}ァ-ヶーA-Za-z]{1,14}(?:さん)?|私たち|りんご|みかん|お菓子|お茶|お金|お小遣い|消しゴム|お土産|うどん|ご飯|おにぎり)$/u.test(s)&&!/以外|全員|誰|全部|昨日|明日|今日|今回|全て|毎|必ず|参加者|以上|以下|限定|一部|本人|一人|同時|全学生|先週|現在/.test(s)
const senseLex=(()=>{
 const pairs=('食べた/食べなかった 食べる/食べない 読んだ/読まなかった 飲んだ/飲まなかった 飲む/飲まない 買った/買わなかった 買う/買わない 贈った/贈らなかった 送った/送らなかった もらった/もらわなかった あげた/あげなかった 渡した/渡さなかった 受け取った/受け取らなかった 書いた/書かなかった 配った/配らなかった 借りた/借りなかった 貸した/貸さなかった 出した/出さなかった 支えている/支えていない 持っている/持っていない 憎んでいる/憎んでいない 作った/作らなかった 来た/来なかった 来る/来ない 話す/話さない 話した/話さなかった 遊ぶ/遊ばない 行く/行かない 出かける/出かけない 会った/会わなかった 選んだ/選ばなかった 使った/使わなかった 見た/見なかった した/しなかった する/しない').split(' ')
 for(const x of '合格 出席 招待 参加 入場 退出 受賞 購入 提出 登録 欠席 入室 作成 確認 準備 予約 返事 優勝 発表 完成'.split(' '))pairs.push(x+'した/'+x+'しなかった')
 for(const x of '尊敬 信頼 愛 参加 出席 担当 所有 理解'.split(' '))pairs.push(x+'している/'+x+'していない')
 return pairs.flatMap(s=>s.split('/').map((v,i,a)=>[v,a[0],!i])).sort((a,b)=>b[0].length-a[0].length)
})()
function backRead(raw){
 const v=senseLex.find(([w])=>raw.endsWith(w))
 if(!v)return null
 const [form,verb,sign]=v,parts=[]
 let s=raw.slice(0,-form.length)
 // Strip a particle, then the adjacent noun, repeatedly, right to left.
 while(s&&parts.length<3){
  const mark=s.match(/(?:から|に|と|を)(?:しか|だけ|のみ|も|さえ|すら|まで|は)$|(?:だけ|のみ|さえ|すら|まで)(?:から|は|と|が|を|に)$|(?:から|が|を|と|に|は|も|しか|だけ|のみ|すら|さえ|まで)$/u)?.[0]
  if(!mark)return null
  s=s.slice(0,-mark.length).replace(/、$/,'')
  const noun=s.match(/(?:私たち|りんご|みかん|お菓子|お茶|お金|お小遣い|消しゴム|お土産|うどん|ご飯|おにぎり|[\p{Script=Han}ァ-ヶーA-Za-z]+(?:さん)?)$/u)?.[0]
  if(!noun||!senseName(noun))return null
  s=s.slice(0,-noun.length).replace(/、$/,'')
  parts.push({noun,mark,key:mark.replace(/しか|だけ|のみ|すら|さえ|まで|も/g,'').replace(/^(に|から|と|を)は$/,'$1')})
 }
 if(s||!parts.length)return null
 const a=[null,null,null],evidence=[]
 let role='',slot=-1
 for(const [idx,{mark,noun,key}]of parts.entries()){
  const i=key==='が'||key==='は'?0:key==='を'?1:key?2:idx===parts.length-1?0:1
  if(i<0||a[i]!==null)return null
  if(i===2)role=key
  if(/しか|だけ|のみ/.test(mark)){
   if(slot>=0||mark.includes('しか')===sign)return null
   slot=i
  }
  a[i]=noun;evidence.push([noun,mark,['agent','object','argument'][i]])
 }
 if(!a[0]||a[0]===a[1]||a[1]&&/^(来た|来る|参加した|合格した|入場した|受賞した|出席した|欠席した|話す|出かける)$/.test(verb))return null
 if(!a[1]&&/^(渡した|書いた|読んだ|贈った|買った|もらった|あげた|送った|提出した|招待した)$/.test(verb))return null
 return {verb,role,a,slot,sign:slot>=0||sign,evidence}
}
function senseRelation(yes,no){return yes?no?'undetermined':'entailed':no?'contradiction':'conflict'}
function readPair(p,h){
 if(!/だけ|のみ|しか|さえ|すら|まで|も|をは|には/.test(p+h))return null
 const left=backRead(p),right=backRead(h)
 if(!left||!right||left.verb!==right.verb||left.role!==right.role||!!left.a[1]!==!!right.a[1])return null
 if([left,right].some(e=>e.a[1]&&[left.a[0],right.a[0]].includes(e.a[1])))return null
 // A focused event is a conjunction of signed facts. Keep a fresh alternative.
 function literals(x,y){
  const list=[[x.a,x.sign]],k=x.slot
  if(k>=0)for(const n of new Set([y.a[k],'＊']))if(n!==x.a[k])list.push([x.a.with(k,n),false])
  return list
 }
 const given=literals(left,right),asked=literals(right,left)
 const facts=new Map(given.map(([a,b])=>[JSON.stringify(a),b]))
 const comparisons=asked.map(([a,b])=>{const v=facts.get(JSON.stringify(a));return v==null?'open':v===b?'same':'opposite'})
 const relation=comparisons.includes('opposite')?'contradiction':comparisons.includes('open')?'undetermined':'entailed'
 return {path:'reverse',left,right,given,asked,comparisons,relation}
}
// Each entry maps a surface form to one or more predicates on a finite roster.
function rosterRead(rows,h){
 const m=rows[0].match(/^(?:候補者|名簿|対象者|出場者)は(.+?)(?:だ|である|です)$/)
 const names=m?m[1].split(/[と、,]/):[]
 if(m)rows=rows.slice(1)
 const verb=h.match(/(参加|登録|入場|合格|出席|欠席|受賞|入室)(?:しなかった|した|したわけではない)$/)?.[1]
 if(!verb||!rows.length||!m&&!/または|か.+が/.test([...rows,h].join('。')))return null
 if(m&&(new Set(names).size!==names.length||!names.every(senseName)))return null
 const slot=n=>{
  if(!senseName(n))throw Error()
  if(!names.includes(n)){if(m)throw Error();names.push(n)}
  return 1<<names.indexOf(n)
 }
 const pop=i=>i.toString(2).split('1').length-1
 const parse=s=>{
  const tail=s.match(/(参加|登録|入場|合格|出席|欠席|受賞|入室)(したわけではない|しなかった|した)$/)
  if(!tail||verb!==tail[1])throw Error()
  const head=s.slice(0,-tail[0].length).replace(/が$/,'')
  const neg=tail[2]==='しなかった'
  const none=['該当者ゼロ',x=>x===0],partial=['全員ではない',x=>pop(x)<names.length]
  if(head==='全員'&&m)return neg?[none,partial]:tail[2]==='した'?[['全員',x=>pop(x)===names.length]]:[partial]
  if(tail[2]==='したわけではない')throw Error()
  if(head==='誰も'&&m&&neg)return [none]
  const k=head.match(/^(?:ちょうど)?([0-9]{1,2})人(以上|以下)?$/)
  if(m&&k&&!neg)return [[head,x=>k[2]==='以上'?pop(x)>=+k[1]:k[2]==='以下'?pop(x)<=+k[1]:pop(x)===+k[1]]]
  const b=head.match(/^(.+?)(または|と|か)(.+?)(のどちらか一方だけ|の少なくとも一方|の両方|のどちらも)?$/)
  if(b){
   const i=slot(b[1]),j=slot(b[3])
   if(i===j||neg&&b[4]!=='のどちらも')throw Error()
   const both=['両方',x=>(x&(i|j))===(neg?0:i|j)],one=['一方だけ',x=>!!(x&i)!==!!(x&j)],either=['少なくとも一方',x=>!!(x&(i|j))]
   return b[4]==='のどちらか一方だけ'?[one]:b[4]==='の少なくとも一方'?[either]:b[4]||b[2]==='と'?[both]:[either,one]
  }
  const i=slot(head.replace(/[はも]$/,''))
  return [[head,x=>!!(x&i)!==neg]]
 }
 let readings=[[]]
 try{
  for(const text of [...rows,h]){
   const options=parse(text)
   if(names.length>10||readings.length*options.length>16)return [{path:'limit',relation:'limit'}]
   readings=readings.flatMap(r=>options.map(o=>r.concat([o])))
  }
 }catch{return null}
 const sample=x=>names.filter((_,i)=>x&(1<<i))
 return readings.map(r=>{
  const prem=r.slice(0,-1),q=r.at(-1)[1]
  let yes=0,no=0,example=null,counter=null
  for(let x=0;x<2**names.length;x++){
   if(!prem.every(o=>o[1](x)))continue
   if(q(x)){yes++;example??=sample(x)}else{no++;counter??=sample(x)}
  }
  return {path:'roster',names,verb,reading:r.map(o=>o[0]),yes,no,example,counter,relation:senseRelation(yes,no)}
 })
}
function extraRead(p,h){
 if(!senseValid(p,h))return []
 const rows=senseLines(p),asks=senseLines(h)
 if(rows.length>16||asks.length!==1)return []
 const question=asks[0],sets=rosterRead(rows,question)
 if(sets)return sets
 if(rows.length!==1)return []
 const more=quantityReading(rows[0],question)??coordRead(rows[0],question);if(more)return more
 const t=readPair(rows[0],question)
 return t?[t]:[]
}
function senseJoin(p,h,front,extras=[]){
 const other=[...extraRead(p,h),...extras],readings=front?.verified?[{path:'scope',relation:front.relation},...other]:other
 const distinct=new Set(readings.map(r=>r.relation))
 const split=distinct.size>1, relation=split?'ambiguous':readings[0]?.relation??'unsupported'
 const blocked=!!senseGuard(p,h)||split||relation==='conflict'||relation==='limit'
 return {readings,relation,guard:senseGuard(p,h),blocked,agreement:readings.length>1&&!blocked,split,vote:blocked?null:relation==='contradiction'?1:relation==='entailed'?0:null,
 compatible:relation==='undetermined'?0:null}
}
function quantityReading(p,h){
 function parse(x){
  const m=x.match(/^(.{1,14}?)(?:が|は)(今朝|今日|昨日|昨夜)?、?(.{1,14}?)を([一二三四五六七八九十]|[0-9]{1,6})(切れ|杯|本|枚|個|冊|袋|粒|箱|台|着|点|匹)(だけ|しか|のみ|以上|以下|未満|超)?(食べた|食べなかった|飲んだ|飲まなかった|読んだ|読まなかった|買った|買わなかった)$/)
  if(!m||!senseName(m[1])||!senseName(m[3])||m[7].endsWith('なかった')!==(m[6]==='しか'))return null
  const n=Number(m[4])||'〇一二三四五六七八九十'.indexOf(m[4])
  if(n<1)return null
  return {event:[m[1],m[2]??'',m[3],m[5],m[7][0]],n,op:m[6]??'exact'}
 }
 const left=parse(p),right=parse(h)
 if(!left||!right||!['しか','だけ','のみ'].includes(left.op)||JSON.stringify(left.event)!==JSON.stringify(right.event))return null
 const d=left.n-right.n
 const yes=({'以上':d>=0,'以下':d<=0,'未満':d<0,'超':d>0})[right.op]??d===0
 return [{path:'counter',left,right,relation:yes?'entailed':'contradiction'}]
}
// Distinguish a joint agent from a list of objects. Only a simple, unqualified
// question about the named agent is supported.
function coordRead(p,h){
 const m=p.match(/^(.+?)(?:が|は)(.+?)と(.+?)(?:だけ|のみ)を(招待した|選んだ|見た)$/)
 if(!m||!m.slice(1,4).every(senseName)||new Set(m.slice(1,4)).size!==3)return null
 const q=backRead(h)
 if(!q||q.slot!==-1||q.role||q.verb!==m[4]||q.a[0]!==m[1]||!q.a[1]||q.a[1]===m[1])return null
 const ab=[m[2],m[3]],relevant=ab.includes(q.a[1])
 const reading=(description,targets,value)=>({path:'coordination',description,targets,relation:value===null?'undetermined':q.sign===value?'entailed':'contradiction'})
 // Both listed objects are taken to have participated. With a companion,
 // a separate invitation by the agent alone is not ruled out.
 return [reading('対象を列挙',ab,relevant),reading('同行者と対象',[m[3]],q.a[1]===m[3]?true:null)]
}
function senseGuard(p,h){
 if(!senseValid(p,h))return 'input'
 const raw=p+'\n'+h
 if([...raw].some(c=>!/[0-9０-９]/u.test(c)&&/[0-9]/u.test(c.normalize('NFKC'))))return 'notation'
 if(/位/.test(raw)&&/だった|でした|であった|になった|に入った/.test(raw))return 'rank-time'
 if(/到着した|着いた/.test(p)&&/到着した|着いた/.test(h)&&/分遅く|分早く|分後|分前/.test(raw))return 'event'
 return null
}

// A small, deliberately bounded alternative to the full units and order engines.
function pocketCalc(p,h){
 const rows=senseLines(p),ask=senseLines(h)
 if(ask.length!==1||rows.length>16)return null
 const query=ask[0]
 function measure(s){
  const r=s.match(/^([\p{Script=Han}ァ-ヶーA-Za-z0-9]{1,24})は([0-9]{1,9})([\p{Script=Han}ァ-ヶーA-Za-z]{1,12}?)(以上|以下|未満|超)?(?:だ|です|あります)?$/u)
  return r&&[r[1],BigInt(r[2]),r[3],r[4]]
 }
 const target=measure(query)
 if(target&&rows.length>1&&rows.length<=6){
  const graph=new Map()
  function edge(a,b,k,l){if(!graph.has(a))graph.set(a,[]);graph.get(a).push([b,k,l])}
  let fact
  for(const row of rows){
   const r=row.match(/^([1-9]\d{0,5})([\p{Script=Han}ァ-ヶーA-Za-z]{1,12}?)(?:は|＝|=|につき|あたり、?)([1-9]\d{0,5})([\p{Script=Han}ァ-ヶーA-Za-z]{1,12})(?:です|だ)?$/u)
   if(!r){
    if(fact)return null
    fact=measure(row)
    if(!fact||fact[3]||fact[0]!==target[0])return null
    continue
   }
   if(/^(?:kg|g|mg|km|m|cm|mm|分|時|秒|以上|以下|未満|超|位)$/.test(r[2])||/^(?:kg|g|mg|km|m|cm|mm|分|時|秒|以上|以下|未満|超|位)$/.test(r[4])||/以上|以下|未満|超/.test(row))return null
   edge(r[2],r[4],BigInt(r[3]),BigInt(r[1]));edge(r[4],r[2],BigInt(r[1]),BigInt(r[3]))
  }
  if(!fact)return null
  const rates=new Map([[fact[2],[1n,1n]]])
  for(const [u,[a,b]]of rates)for(const [v,n,d]of graph.get(u)??[]){
   if(!rates.has(v))rates.set(v,[a*n,b*d])
   else {const [x,y]=rates.get(v);if(x*b*d!==y*a*n)return 'conflict'}
  }
  if(rates.size!==graph.size||!rates.has(target[2]))return null
  const [x,y]=rates.get(target[2]),v=x*fact[1]-y*target[1]
  const ok=({'以上':v>=0n,'以下':v<=0n,'超':v>0n,'未満':v<0n})[target[3]]??v===0n
  return ok?'entailed':'contradiction'
 }
 const roster=rows[0].match(/^(?:出場者|候補者|参加者)は(.+?)だ$/)
 if(!roster||rows.length<5)return null
 const names=roster[1].split(/[、,と]/),n=names.length
 if(n>7||n<2||new Set(names).size!==n||!names.every(senseName)||rows[1]!=='順位は1位から'+n+'位まで'||!['同順位はない','同着はない'].includes(rows[2]))return null
 const q=query.match(/^(.+?)は(入場|参加|入室)でき(る|ない)$/)
 if(!q||!names.includes(q[1]))return null
 const rules=new Map(),labels=new Map(),choices=names.map(()=>Array.from({length:n},(_,i)=>i+1))
 for(const s of rows.slice(3)){
  const a=s.match(/^(.+?)は([1-7]位(?:か[1-7]位)*)だ$/),b=s.match(/^([1-7])位なら(.+?)だ$/),c=s.match(/^(.+?)なら(入場|参加|入室)でき(る|ない)$/)
  if(a&&names.includes(a[1])){
   const i=names.indexOf(a[1]),values=a[2].split('か').map(v=>+v[0])
   if(values.some(v=>v>n))return null
   choices[i]=choices[i].filter(v=>values.includes(v))
  }else if(b&&senseName(b[2])&&!labels.has(+b[1])&&+b[1]<=n)labels.set(+b[1],b[2])
  else if(c&&senseName(c[1])&&q[2]===c[2]&&!rules.has(c[1]))rules.set(c[1],c[3])
  else return null
 }
 const t=names.indexOf(q[1])
 let yes=0,no=0
 function go(i,used,rank){
  if(i===n){
   const res=rules.get(labels.get(rank))
   if(!res||res===q[3])yes++
   if(!res||res!==q[3])no++
  }else for(const v of choices[i])if(!(used&1<<v))go(i+1,used|1<<v,i===t?v:rank)
 }
 go(0,0,0)
 return senseRelation(yes,no)
}

const axesLT=[
 ['高い','低い'],['長い','短い'],['重い','軽い'],['速い','遅い'],['強い','弱い'],
 ['明るい','暗い'],['太い','細い'],['大きい','小さい'],['遠い','近い'],['良い','悪い'],
 ['面白い','つまらない'],['多い','少ない'],['広い','狭い'],['鋭い','鈍い'],
 ['深い','浅い'],['厚い','薄い'],['新しい','古い'],['硬い','柔らかい'],['難しい','易しい'],
 ...'あくどい 忙しい うるさい 偉い 幼い おとなしい 賢い 厳しい 優しい 小賢しい 怖い 騒がしい しおらしい 渋い すごい すばやい 素晴らしい ずるい つつましい 手ごわい 詳しい 図太い 頼もしい ひもじい しつこい ふてぶてしい なれなれしい めんどうくさい にくたらしい みっともない ふがいない なさけない 若い めざとい ひどい りりしい 細かい にくい よそよそしい のろい ふさわしい 温かい おいしい 冷たい 辛い 苦い 甘い うまい'.split(' ').map(w=>[w])
]
const lexLT=new Map()
for(const [index,row]of axesLT.entries())for(const [sign,word]of row.entries()){
 const value={axis:index,sign:sign?-1:1,word}
 for(const [w,key]of [[word,'adj'],[word.slice(0,-1)+'くない','neg']])lexLT.set(w,[key,value])
}

// Reachability with strict and weak edges. The zero node is the shared threshold.
function smallOrder(p,h){
 if(!/より|ほど|以上に|に比べ/.test(p))return null
 const rows=senseLines(p),query=senseLines(h)
 if(rows.length>16||query.length!==1)return null
 let axis=-1
 const edges=[]
 for(const s of [...rows,...query]){
  const m=s.match(/^([\p{Script=Han}ァ-ヶーA-Za-z]{1,12})[はが](?:([\p{Script=Han}ァ-ヶーA-Za-z]{1,12})(よりも?|以上に|ほど|に比べて|に比べると))?(.+?)(?:です)?$/u)
  if(!m||!senseName(m[1])||m[2]&&(!senseName(m[2])||m[1]===m[2]))return null
  const adj=lexLT.get(m[4])
  if(!adj||axis>=0&&adj[1].axis!==axis)return null
  axis=adj[1].axis
  const neg=adj[0]==='neg'
  if(m[2]&&neg!==(m[3]==='ほど'))return null
  let a=m[1],b=m[2]??''
  if(neg!==(adj[1].sign<0))[a,b]=[b,a]
  edges.push([a,b,m[3]==='以上に'||!m[2]&&neg?1:2])
 }
 const list=[...new Set(edges.flatMap(([a,b])=>[a,b]))]
 const get=x=>list.indexOf(x)
 const g=list.map((_,i)=>list.map((_,j)=>+(i===j)))
 const [x,y,t]=edges.pop()
 for(const [a,b,w]of edges)g[get(a)][get(b)]=Math.max(w,g[get(a)][get(b)])
 for(const k of g.keys())for(const i of g.keys())if(g[i][k])for(const j of g.keys())if(g[k][j])g[i][j]=Math.max(g[i][j],g[i][k],g[k][j])
 if(g.some((r,i)=>r[i]===2))return 'conflict'
 return g[get(x)][get(y)]>=t?'entailed':g[get(y)][get(x)]>=3-t?'contradiction':'undetermined'
}


function logicPair(p,h){
 const a=senseJoin(p,h)
 if(a.blocked)return {binary:null,blocked:true}
 const z=pocketCalc(p,h)??smallOrder(p,h)
 return {binary:z==='entailed'?0:z==='contradiction'?1:a.vote??a.compatible??(z==='undetermined'?0:null),blocked:z==='conflict'}
}
// Measure student. Parameter attribution and data sources in SOURCES.md.
// Derived parameters CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/
function features(a,b){
 const x=[],ratio=(a,b)=>a/(b||1)
 const duo=(a,b)=>x.push(a,b,Math.abs(a-b),+(a===b),ratio(a,b),ratio(b,a))
 const count=(s,r)=>s.match(r)?.length??0
 const set=(s,n)=>{const g=new Set();for(let i=n;i<=s.length;i++)g.add(s.slice(i-n,i));return g}
 const overlap=(a,b)=>{
  const l=a.size,r=b.size
  let both=0
  for(const t of a)if(b.has(t))both++
  x.push(l,r,both,l-both,r-both,ratio(both,l+r-both),ratio(both,l),ratio(both,r))
 }
 function shape(s,t){
  let prefix=0,suffix=0
  const m=s.length,n=t.length
  while(prefix<m&&prefix<n&&s[prefix]===t[prefix])prefix++
  while(suffix<m&&suffix<n&&s[m-1-suffix]===t[n-1-suffix])suffix++
  duo(m,n)
  const z=new Uint16Array(n+1)
  let longest=0
  for(let i=0;i<m;i++){
   let len=0
   for(let j=n;j;j--){
    if(s[i]===t[j-1]){z[j]=z[j-1]+1;len=Math.max(z[j],len)}
    else z[j]=0
   }
   longest=Math.max(longest,len)
  }
  x.push(prefix,suffix,longest,ratio(prefix,n),ratio(suffix,n),ratio(longest,n),ratio(longest,m),Math.max(0,m-prefix-suffix),Math.max(0,n-prefix-suffix),+s.includes(t),+t.includes(s))
  for(const n of [1,2,3,4])overlap(set(s,n),set(t,n))
 }
 const clean=s=>s.normalize('NFKC').trim().replace(/\s/g,'').replace(/[。、,.!?！？]+$/u,'')
 const left=clean(a),right=clean(b)
 shape(left,right)
 const neg=/なかった|ませんでした|ません|ない|なく|なけれ|ずに|ぬ$|禁止|不可|不可能|欠席|未満/g
 const mask=s=>s.replace(neg,'').replace(/います|いる|ました|です|ます|である|だった|した|する|して/g,'').replace(/[はのをがへにとで、。]/g,'')
 shape(mask(left),mask(right))
 const nums=/[0-9]+|[一二三四五六七八九十百千万]+/g
 const han=/[\p{Script=Han}]/gu
 for(const re of [han,/[ァ-ヶーA-Za-z]/g,/[ぁ-ん]/g,nums,neg,/。/g,/、/g,/は/g,/が/g,/と/g,/の/g,/も/g,/を/g,/[。はがとでのにへを]/g,/です|ます|ません|でした|ました/g,/いる|いない|います|いません|ある|あります/g,/た$|だった|なかった|した/g,/以上|より|以下|未満|以前|以後|ほど|比べ|同じ|くらい|少な|多く/g,/決して|いつも|すべて|全員|一部|少なくとも|あるいは/g,/しか|だけ|のみ|ばかり/g,/以前|以後|後|前|から|まで|中/g,/[年月日時分秒]/g,/ない$|ません$|なかった$/g,/[人匹頭枚冊本台個]/g,/誰|なに|何|どの|かも/g,/しながら|ながら|してい|ている/g,/犬|猫|馬|男|女|子供|少年|少女|赤ちゃん/g,/白|黒|赤|黄|青|紫|緑/g]){
  const l=left.match(re)??[],r=right.match(re)??[]
  duo(l.length,r.length)
  x.push(+!!(l.length&&r.length&&l.at(-1)===r.at(-1)),+!!(l.length&&r.length&&l[0]===r[0]))
 }
 for(const re of [nums,han,/[ァ-ヶー]+/g,/\d+[年月日時分秒]/g,/[一-龥]+/g,/[^がはをのへ、。とになで]+/g])overlap(new Set(left.match(re)),new Set(right.match(re)))
 const numbers=s=>(s.match(/\d+/g)??[]).map(d=>Math.min(1e7,+d))
 const l=numbers(left),r=numbers(right)
 for(const i of [0,-1]){
  const a=l.at(i)??-1,b=r.at(i)??-1
  x.push(a,b,a-b,Math.abs(a-b),Math.sign(a-b))
 }
 x.push(+left.replace(nums,'#').includes(right.replace(nums,'#')),count(left,neg)%2^count(right,neg)%2)
 return Float32Array.from(x)
}

const dt=new DataView(Uint8Array.from(atob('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'),c=>c.charCodeAt(0)).buffer)
function predict(p,h){
 const x=features(p,h)
 let at=7344,s=-0.7175663382563996
 while(at<dt.byteLength){
  const n=dt.getUint8(at++)
  let i=at
  at+=n*2
  for(;;){
   const v=dt.getUint16(i,true)
   if(v<32768){s+=(v-16384)/24576;break}
   const k=(v&2047)*6
   i+=x[dt.getUint16(k,true)]<=dt.getFloat32(k+2,true)?2:4*((v>>11)&15)
  }
 }
 return +(s>=0)
}


export function decide(p,h){
 const r=logicPair(p,h)
 if(r.blocked)return {binary:null,source:'hold'}
 if(r.binary!=null)return {binary:r.binary,source:'logic'}
 if(![p,h].every(x=>/[\p{Script=Han}ぁ-んァ-ヶ]/u.test(x)))return {binary:null,source:'unsupported'}
 return {binary:predict(p,h),source:'student'}
}
