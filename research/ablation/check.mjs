// Node.js 24. No external package or network access required.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {decide} from '../../grain/Prism/Cosemantic-Grain.mjs'
import {rows} from './challenge.mjs'

const hash = value => createHash('sha256').update(value).digest('hex')
const original = readFileSync(new URL('../../grain/Prism/Cosemantic-Grain.mjs', import.meta.url), 'utf8')
assert.equal(hash(original),'4fc4c522645a66557d827bd25731e973b08588adb3b395a2bfe811d24ecda4ea')
// Isolate the original features and classifier without re-fitting the trees.
// Only the pinned local model is imported. No dataset content is executable.
const reduced = original.slice(original.indexOf('// Measure student.'),original.indexOf('export function decide'))+'export {predict}\n'
const {predict} = await import('data:text/javascript;base64,'+Buffer.from(reduced).toString('base64'))
console.log('Source bytes (original, reduced)',Buffer.byteLength(original),Buffer.byteLength(reduced))

function score(group, items) {
  const s={n:0, original:0, reduced:0, same:0, student:0, logic:0, hold:0}
  for(const [a,b,gold] of items){
    const {binary,source}=decide(a,b)
    const tree=predict(a,b)
    assert(['student','logic','hold'].includes(source))
    s.n++
    s.original+=Number(binary===gold)
    s.reduced+=Number(tree===gold)
    s.same+=Number(binary===tree)
    s[source]++
  }
  console.log(group,JSON.stringify(s))
  return s
}
const test = rows.map(([,a,b,label])=>[a,b,label==='ambiguous'?null:Number(label==='contradiction')])
assert.equal(new Set(test.map(([a,b])=>JSON.stringify([a,b]))).size,test.length)
const binary=score('Binary',test.filter(r=>r[2]!==null))
const holds=score('Abstention',test.filter(r=>r[2]===null))
assert.deepEqual([binary.n,binary.original,binary.reduced,binary.logic],[912,912,463,912])
assert.deepEqual([holds.n,holds.hold,holds.reduced],[224,224,0])

// Reverse the two participants. Reversing the adjective too preserves the relation.
const names=['琴葉 朝陽','絢音 結城','由梨 日向','莉子 圭介','美緒 俊介','雄介 直美','美香 真琴','遥香 拓海']
for(const axis of [['高い','低い'],['背が高い','背が低い'],['身長が高い','身長が低い'],['速い','遅い'],['足が速い','足が遅い']]){
  const probes=[]
  for(const pair of names)for(const i of [0,1]){
    const people=pair.split(' ')
    const a=people[i],b=people[1-i]
    for(const x of axis)for(const y of axis){
      probes.push([a+'は'+b+'より'+x+'。',b+'は'+a+'より'+y+'。',Number(x===y)])
    }
  }
  const s=score(axis[0],probes)
  if(axis[0]==='高い')assert.equal(s.original,64)
  if(axis[0]==='背が高い')assert.equal(s.original,0)
}

if(process.argv[2]){
  const input=readFileSync(process.argv[2])
  assert.equal(hash(input),'39a41d5a112cc6c5baafa7d2464e579843e904a4b7206a4e905517a257f6459c','Expected JNLI v1.1 validation JSON Lines')
  const pairs=input.toString().trim().split('\n').map(line=>{
    const {sentence1,sentence2,label}=JSON.parse(line)
    return [sentence1,sentence2,Number(label==='contradiction')]
  })
  const s=score('JNLI',pairs)
  assert.deepEqual([s.n,s.original,s.same,s.student],[2434,2243,2434,2434])
}
