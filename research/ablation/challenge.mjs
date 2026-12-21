// Fixed pattern tests with labels determined from the input parameters.
export const rows=[]
const names='朔 碧斗 美冬 泰輔 陽菜 恵介 美波 誠司 麻衣 亮介 恵奈 泰斗 美穂子 純平 日向 琴音'.split(' ')
const E='entailed',U='undetermined',C='contradiction',A='ambiguous',add=(g,p,h,r)=>rows.push([g,p,h,r])
for(let i=0;i<names.length;i++){
 const take=j=>names[(i+j)%names.length]
 const [a,b,c]=[0,1,2].map(take)
 for(const v of ['参加','登録','合格','入室']){
  const head='候補者は'+[a,b,c].join('、')+'です。'
  const p=head+'全員が'+v+'しなかった。'
  add('neg-split',p,a+'が'+v+'した。',A)
  add('neg-stable',p,'全員が'+v+'した。',C)
  add('neg-stable',p,'全員が'+v+'したわけではない。',E)
  const d=head+a+'または'+b+'が'+v+'した。'
  add('or-split',d,a+'と'+b+'の両方が'+v+'した。',A)
  add('or-stable',d,a+'と'+b+'の少なくとも一方が'+v+'した。',E)
  add('or-stable',d,c+'が'+v+'した。',U)
  add('or-explicit',d.replace('または','と').replace('が'+v,'のどちらか一方だけが'+v),a+'と'+b+'の両方が'+v+'した。',C)
  add('hyp-split',head+a+'と'+b+'の両方が'+v+'した。',a+'または'+b+'が'+v+'した。',A)
 }
 for(const v of ['招待した','選んだ']){
  const p=a+'は'+b+'と'+c+'だけを'+v+'。'
  add('coord-split',p,a+'は'+b+'を'+v+'。',A)
  add('coord-stable',p,a+'は'+c+'を'+v+'。',E)
 }
 for(const mark of ['さえ','すら','も']){
  const p=a+'は'+b+'に'+mark+'写真を送った。'
  add('additive',p,a+'は'+b+'に写真を送らなかった。',C)
  add('additive',p,b+'は'+a+'に写真を送らなかった。',U)
  add('additive',p,a+'は写真を'+b+'に送った。',E)
 }
 for(const u of ['個','袋','箱']){
  const n=i+2,p=a+'は昨日、菓子を'+n+u+'しか買わなかった。'
  add('counter',p,a+'は昨日、菓子を'+n+u+'以下買った。',E)
  add('counter',p,a+'は昨日、菓子を'+(n+1)+u+'以上買った。',C)
 }
 for(const [lo,hi]of [['軽い','重い'],['弱い','強い'],['短い','長い']]){
  const p=a+'は'+b+'より'+lo+'。'+c+'は'+b+'より'+hi+'。'
  add('degree',p,a+'は'+c+'より'+hi+'。',C)
  add('degree',p,c+'は'+a+'より'+hi+'。',E)
  add('degree',p,b+'は'+hi+'。',U)
 }
 for(let n=4;n<=7;n++){
  const set=Array.from({length:n},(_,i)=>take(i)),top=(i%n)+1
  const others=set.slice(0,-1),last=set.at(-1)
  const slots=set.map((_,i)=>i+1).filter(x=>x!==top).map(x=>x+'位').join('か')
  const p='出場者は'+set.join('、')+'だ。順位は1位から'+n+'位まで。同順位はない。'+others.map(t=>t+'は'+slots+'だ。').join('')+top+'位なら代表だ。代表なら入室でき'+(i%2?'る':'ない')+'。'
  for(const pos of [true,false])add('rank'+n,p,last+'は入室でき'+(pos?'る':'ない')+'。',pos===!!(i%2)?E:C)
 }
 const n=i+3,m=i+2,f=i+4
 const p='1包は'+f+'粒。試料'+i+'は'+n+'束。1束は'+m+'包。'
 for(const d of [-1,0,1])add('multihop',p,'試料'+i+'は'+(n*m*f+d)+'粒。',d?C:E)
}
