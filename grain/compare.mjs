import {decide} from './Prism/Cosemantic-Grain.mjs'
import {createStrata} from './Strata/Cosemantic-GrainStrata.mjs'
const last = createStrata()
const cases = [
 ['太郎は来た。','太郎は来なかった。'],
 ['楓は文庫本を購入した。それからそれを読んだ。','楓は本を読んだ。'],
 ['太郎は花子より高い。','花子は太郎より高い。'],
 ['太郎は花子より背が高い。','花子は太郎より背が高い。'],
 ['鞄に鍵を入れた。鞄を棚に置いた。','鍵は棚にある。']
]
for(const [p,h] of cases){
 const {binary,source}=decide(p,h)
 const r=last.analyze(p,h)
 console.log(JSON.stringify({p,h,Grain:{binary,source},GrainStrata:{reference:r.reference,decision:r.decision,source:r.source}}))
}
