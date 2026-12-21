const $=s=>document.querySelector(s), a=$('#a'), b=$('#b'), out=$('#output'), ex=$('#examples')
const presets=[
 ['否定の反転','太郎は来た。','太郎は来なかった。'],
 ['比較の逆転','太郎は花子より高い。','花子は太郎より高い。'],
 ['比較の言い換え','太郎は花子より背が高い。','花子は太郎より背が高い。'],
 ['文脈と指示語','楓は文庫本を購入した。それからそれを読んだ。','楓は本を読んだ。'],
 ['間接的な所在','鞄に鍵を入れた。鞄を棚に置いた。','鍵は棚にある。'],
 ['同じ文章','昨日、兄は駅に着いた。','昨日、兄は駅に着いた。']
]
presets.forEach(([name],i)=>ex.add(new Option(name,i)))
ex.add(new Option('自由入力','custom'))
for(let i=0;i<24;i++){
 const path=document.createElementNS('http://www.w3.org/2000/svg','path')
 path.setAttribute('d','M0 '+(84-i*1.5)+' C 90 '+(85+i*3)+' 98 '+(-42+i*6)+' 176 '+(58+i*2)+' S 265 '+(15-i*1.4)+' 340 '+(48+i*1.6))
 $('#wave').append(path)
}
let mode='both', worker, timer
function stop(){
 worker?.terminate();clearTimeout(timer)
}
function counts(){
 $('#ac').textContent=a.value.length+' / 512'
 $('#bc').textContent=b.value.length+' / 512'
}
function edit(){
 stop();counts();ex.value='custom'
 out.textContent='二文を入力して「判定する」を押してください。'
}
function dice(x,y){
 const u=[...x.replace(/\s/g,'')],v=[...y.replace(/\s/g,'')],bag=new Map()
 for(const c of u)bag.set(c,(bag.get(c)||0)+1)
 let k=0
 for(const c of v)if(bag.get(c)>0){bag.set(c,bag.get(c)-1);k++}
 return Math.round(2000*k/(u.length+v.length))/10
}
const route={student:'蒸留分類器',logic:'論理規則',episode:'出来事の照合',form:'条件変換',schema:'関係の照合',strata:'文脈の解釈',passage:'文章の照合',unsupported:'対象外',hold:'保留'}
const label=x=>x===1?'矛盾あり':x===0?'矛盾を検出せず':'保留'
function line(parent,tag,txt,cls=''){
 const el=document.createElement(tag);el.textContent=txt;el.className=cls;parent.append(el);return el
}
function render(rows,x,y){
 out.replaceChildren()
 const title=line(out,'div','','heading')
 line(title,'h2','判定結果')
 if(rows.length===2){
   const v=rows.map(r=>r.value)
   line(title,'span',v.some(t=>t==null)?'保留を含む':v[0]===v[1]?'参考判定が一致':'参考判定が分かれました')
 }
 const cards=line(out,'div','','cards')
 for(const r of rows){
  const card=line(cards,'article','')
  const name=line(card,'strong',r.name)
  line(name,'small',r.size+' KB')
  line(card,'div',label(r.value),'answer '+(r.value===1?'warn':r.value===0?'ok':'hold'))
  line(card,'p',(r.name==='Grain'?'二択':'参考二択')+' · '+(route[r.source]||r.source||'判定経路なし'))
  if(r.name==='GrainStrata')line(card,'p','自動確定　'+label(r.decision))
 }
 const score=dice(x,y)
 const meter=line(out,'div','','meter')
 line(meter,'b','文字の重なり')
 const rail=line(meter,'div','','rail')
 line(rail,'div','').style.width=score+'%'
 line(meter,'strong',score+'%')
 line(out,'p','文字の出現数を比較した値です。判定の確信度や意味の一致率は示しません。','hint')
}
function run(){
 stop();counts()
 const x=a.value.trim(),y=b.value.trim()
 if(!x||!y){out.textContent='前提文と確認文を両方入力してください。';return}
 if(![x,y].every(t=>/[\p{Script=Han}ぁ-んァ-ヶ]/u.test(t))){out.textContent='両方の欄に日本語を含む文を入力してください。';return}
 out.textContent='端末内で判定中…'
 const job=worker=new Worker('./worker.mjs',{type:'module'})
 job.onmessage=({data})=>{if(job===worker){stop();render(data,x,y)}}
 job.onerror=()=>{if(job===worker){stop();out.textContent='判定に失敗しました。再読み込みするか、短い文で試してください。'}}
 timer=setTimeout(()=>{stop();out.textContent='時間内に判定できませんでした。短い文で試してください。'},8000)
 job.postMessage({a:x,b:y,mode})
}
function preset(){
 if(ex.value==='custom'){a.value=b.value='';edit();a.focus();return}
 const [,p,h]=presets[ex.value];a.value=p;b.value=h;run()
}
ex.onchange=preset
a.oninput=b.oninput=edit
$('#reset').onclick=()=>{a.value=b.value='';edit();a.focus()}
$('#swap').onclick=()=>{[a.value,b.value]=[b.value,a.value];edit();run()}
$('form').onsubmit=e=>{e.preventDefault();run()}
document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
 mode=btn.dataset.mode
 document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el===btn))
 run()
})
preset()
