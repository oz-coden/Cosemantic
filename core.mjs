// Controlled Japanese and English. Every recognized pattern consumes the whole input.
const policies = new Map([
  ['申請は任意です', 'optional'], ['申請は任意', 'optional'],
  ['申請するかどうかは自由です', 'optional'], ['applying is optional', 'optional'],
  ['submission of an application is optional', 'optional'],
  ['申請は必須です', 'required'], ['申請は必須', 'required'],
  ['applying is mandatory', 'required'], ['you must apply', 'required'],
  ['申請は禁止です', 'forbidden'], ['you must not apply', 'forbidden'],
  ['applying is prohibited', 'forbidden']
])
const operators = {
  '以内':'le', '以上':'ge', '以下':'le', '未満':'lt', '超':'gt',
  'at least':'ge', 'at most':'le', 'no more than':'le',
  'less than':'lt', 'fewer than':'lt', 'more than':'gt'
}
const units = new Map([
  ['', ['scalar',1]], ['人',['people',1]], ['people',['people',1]],
  ['person',['people',1]], ['秒',['seconds',1]], ['分',['seconds',60]],
  ['second',['seconds',1]], ['seconds',['seconds',1]],
  ['minute',['seconds',60]], ['minutes',['seconds',60]]
])

function parse(input) {
  const s = input.trim().normalize('NFC').toLowerCase().replace(/[.。]$/u,'')
  if (policies.has(s)) return {type:'application', value:policies.get(s)}
  let op, digits, unit
  const ja = s.match(/^([0-9]{1,9})(人|秒|分)?(以上|以下|未満|以内|超)$/u)
  const en = s.match(/^(at least|at most|no more than|less than|fewer than|more than) ([0-9]{1,9})(?: (people|person|seconds?|minutes?))?$/)
  if (ja) [,digits,unit='',op] = ja
  else if (en) [,op,digits,unit=''] = en
  else return null
  const [type,factor] = units.get(unit)
  return {type, op:operators[op], value:Number(digits)*factor}
}

const accepts = (r,n) => ({
  le:n<=r.value, lt:n<r.value, ge:n>=r.value, gt:n>r.value
})[r.op]

function witness(a,b,integer) {
  // Truth is constant on each open interval between consecutive boundaries.
  const lo = Math.min(a.value,b.value), hi = Math.max(a.value,b.value)
  const candidates = [lo,hi,lo-1,hi+1,integer ? lo+1 : (lo+hi)/2]
  return candidates.find(n => (a.type==='scalar'||n>=0) && accepts(a,n)!==accepts(b,n))
}

export function compare(before,after,{domain='auto'}={}) {
  if (!['auto','integer','real'].includes(domain)) throw new RangeError('Invalid domain')
  const a=parse(before), b=parse(after)
  const result=(verdict,reason,extra={})=>({verdict,reason,before:a,after:b,...extra})
  if (!before.trim() || !after.trim()) return result('unknown','empty')
  if (before===after) return result('equivalent','identical')
  if (!a || !b) return result('unknown','unsupported')
  if (a.type!==b.type) return result('unknown','different_scope')
  if (a.type==='application') return a.value===b.value
    ? result('equivalent','same_policy') : result('changed','different_policy')
  const d=a.type==='people'?'integer':a.type==='seconds'?'real':domain
  const i=witness(a,b,true), r=witness(a,b,false)
  if (d==='auto' && i===undefined && r!==undefined)
    return result('unknown','domain_required',{domain:d,realWitness:r})
  const n=d==='integer'?i:r
  return n===undefined ? result('equivalent','same_range',{domain:d})
    : result('changed','different_range',{domain:d,witness:n,
        beforeAccepts:accepts(a,n),afterAccepts:accepts(b,n)})
}
