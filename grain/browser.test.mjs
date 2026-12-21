import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--no-sandbox']})
try{
  for(const width of [1200,375,320]){
    const p=await browser.newPage({viewport:{width,height:900},colorScheme:width===375?'dark':'light'})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(10000)
    await p.goto('http://127.0.0.1:8080/grain/')
    const ready=async n=>{
      await p.waitForSelector('article')
      assert.equal(await p.locator('article').count(),n)
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await ready(2)
    assert.deepEqual(await p.locator('.answer').allTextContents(),['矛盾を検出せず','矛盾あり'])
    for(let i=1;i<6;i++){
      await p.selectOption('#examples',String(i))
      await ready(2)
    }
    assert.equal(await p.textContent('.meter strong'),'100%')
    for(const m of ['last','first','both']){
      await p.click('[data-mode='+m+']')
      await ready(m==='both'?2:1)
    }
    await p.click('#reset')
    await p.fill('#a','太郎は走った。')
    await p.fill('#b','太郎は走らなかった。')
    await p.click('.go')
    await ready(2)
    await p.click('#swap')
    await ready(2)
    assert.equal(await p.inputValue('#a'),'太郎は走らなかった。')
    await p.fill('#a','abc')
    await p.click('.go')
    assert.match(await p.textContent('#output'),/日本語/)
    assert.deepEqual(errors,[])
    console.log('Passed at',width)
    await p.close()
  }
}finally{await browser.close()}
