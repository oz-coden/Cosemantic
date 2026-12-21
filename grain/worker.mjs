let later
self.onmessage=async ({data:{a,b,mode}})=>{
  const results=[]
  if(mode!=='last'){
    const {decide}=await import('./Prism/Cosemantic-Grain.mjs')
    const {binary,source}=decide(a,b)
    results.push({name:'Grain',size:'47.8',value:binary,source})
  }
  if(mode!=='first'){
    later??=(await import('./Strata/Cosemantic-GrainStrata.mjs')).createStrata()
    const {reference,decision,source}=later.analyze(a,b)
    results.push({name:'GrainStrata',size:'628.9',value:reference,decision,source})
  }
  postMessage(results)
}
