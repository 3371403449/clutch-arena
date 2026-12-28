// npm install --no-save playwright && npx playwright install chromium
// node test-browser.mjs [solo|versus|rotate]   (default: all)
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {readFileSync,mkdirSync,appendFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require('playwright')
const dir=process.env.OUT||'browser-results'
mkdirSync(dir,{recursive:true})
const log=(event,data={})=>{
  const line=JSON.stringify({utc:new Date().toISOString(),event,...data})
  console.log(line)
  appendFileSync(dir+'/events.jsonl',line+'\n')
}
const html=readFileSync(new URL('index.html',import.meta.url),'utf8')
// Expose a snapshot in the served copy only. No clock, RNG, input or drawing overrides.
const probe=`
window.snapshot=()=>({state,mode,w,h,elapsed,left,phase,players,results,board,daily,
  route:scenario?.points[scenario.best],layout:clutchLayout(),muted,
  rect:C.getBoundingClientRect().toJSON(),pixels:[C.width,C.height],
  images:[arenaImg.naturalWidth,mapImg.naturalWidth]})
`
assert(html.includes('})();'))
const source=html.replace('})();',probe+'})();')
const server=createServer((req,res)=>{
  if(req.url==='/favicon.ico')return res.writeHead(204).end()
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(source)
})
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url='http://127.0.0.1:'+server.address().port+'/'
log('environment',{chromium:browser.version(),playwright:require('playwright/package.json').version,
  sha256:createHash('sha256').update(html).digest('hex'),touch:'emulated',clock:'real'})
const read=p=>p.evaluate(()=>snapshot())
const shot=async(p,name)=>{
  await p.screenshot({path:dir+'/'+name+'.png'})
  log('screenshot',{name})
}
async function run(name){
  const duo=name!=='solo', rotate=name==='rotate'
  const viewport=duo?{width:1100,height:650}:{width:390,height:844}
  const ctx=await browser.newContext({viewport,hasTouch:true,deviceScaleFactor:duo?1:2})
  const errors=[]
  try{
    const p=await ctx.newPage()
    const watch=page=>{
      page.on('pageerror',e=>errors.push(String(e)))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      page.on('requestfailed',r=>errors.push(r.url()))
    }
    watch(p)
    await p.addInitScript(()=>document.addEventListener('pointerdown',e=>{
      window.lastInput=[e.pointerType,e.isTrusted,e.clientX,e.clientY]
    },true))
    await p.goto(url)
    await p.waitForFunction(()=>snapshot().images.every(n=>n>0))
    const tap=(x,y)=>p.touchscreen.tap(x,y)
    const {width:W,height:H}=viewport
    await shot(p,name+'-attract')
    await tap(W/2,H*.69)
    assert.equal((await read(p)).state,'mode')
    await shot(p,name+'-mode')
    await tap(W*(duo?.73:.27),H*.49)
    const start=await read(p)
    assert.equal(start.state,'countdown')
    assert.equal(start.mode,duo?'versus':'solo')
    log('start',{name,viewport,rect:start.rect,pixels:start.pixels,images:start.images})
    await p.waitForFunction(()=>snapshot().state==='playing')
    const t0=performance.now()
    if(rotate){
      await p.waitForFunction(()=>snapshot().players.every(a=>a.targets.length))
      await p.setViewportSize({width:390,height:844})
      await p.waitForFunction(()=>snapshot().w===390)
      const s=await read(p)
      await shot(p,'rotate-after')
      log('rotate',{width:s.w,players:s.players})
      s.players.forEach(({cross},i)=>assert(cross.x>=i*s.w/2&&cross.x<=(i+1)*s.w/2,'cross outside player half'))
      for(const [i,a] of s.players.entries()){
        const t=a.targets[0]
        assert(t.x>=195*i&&t.x<=195*(i+1)&&t.y>=0&&t.y<=844)
      }
      await p.keyboard.press('ArrowRight')
      const moved=await read(p)
      assert.equal(moved.players[1].cross.x,s.players[1].cross.x+24)
      assert.deepEqual(moved.players[0].cross,s.players[0].cross)
      await p.setViewportSize({width:844,height:390})
      await p.waitForFunction(()=>snapshot().w===844&&snapshot().h===480)
      await p.waitForTimeout(2000)
      await p.waitForFunction(()=>snapshot().players[1].targets.some(t=>t.life>1.4&&t.type!=='bomb'))
      const wide=await read(p)
      const t=wide.players[1].targets.find(t=>t.life>1.4&&t.type!=='bomb')
      await tap(t.x,t.y*390/480)
      const hit=await read(p)
      log('scaledTouch',{target:t,rect:wide.rect,logicalHeight:wide.h,input:await p.evaluate(()=>lastInput),score:hit.players[1].score,hits:hit.players[1].hits})
      assert(hit.players[1].score>0)
      assert.equal(hit.players[1].hits,1)
      assert.equal(hit.players[0].hits,0)
      await shot(p,'rotate-wide')
      return
    }
    const seen=new Set()
    let second
    while(performance.now()-t0<240000){
      const s=await read(p)
      if(s.state==='results')break
      assert.equal(s.state,'playing')
      const k=s.phase
      if(!seen.has(k)){
        seen.add(k)
        log('phase',{name,k,elapsed:s.elapsed})
      }
      if(s.elapsed>30*k+2&&!seen.has('shot'+k)){
        await shot(p,name+'-'+['flick','reaction','clutch'][k])
        seen.add('shot'+k)
      }
      if(!second&&s.elapsed>83){
        second=await ctx.newPage()
        watch(second)
        await second.goto(url+'?leaderboard')
        await second.evaluate(()=>{
          window.changes=[]
          addEventListener('storage',e=>changes.push(e.key))
        })
        assert.equal((await read(second)).board.length,0)
      }
      // Avoid sending a queued touch to the results screen at the buzzer.
      if(s.elapsed>=88.5){await p.waitForTimeout(150);continue}
      const half=s.w/s.players.length
      for(const [i,a] of s.players.entries()){
        const target=k===0?a.targets.find(t=>t.type!=='bomb'&&t.life>1):
          k===1?(a.react&&!a.react.fake?a.react:null):
          a.choice<0?{x:(i+s.route.x)*half,y:s.layout.my+s.layout.mh*s.route.y}:a.targets[0]
        if(!target)continue
        if(k===2&&a.choice>=0&&!seen.has('follow')&&s.elapsed>63){
          await shot(p,name+'-follow')
          seen.add('follow')
        }
        const x=target.x*s.rect.width/s.w, y=target.y*s.rect.height/s.h
        const mouse=duo&&i===0
        if(mouse)await p.mouse.click(x,y)
        else await tap(x,y)
        const input=await p.evaluate(()=>lastInput)
        assert.deepEqual(input.slice(0,2),[mouse?'mouse':'touch',true])
        const b=(await read(p)).players[i]
        log('input',{name,i,k,elapsed:s.elapsed,x,y,input,score:b.score,delta:b.score-a.score})
      }
      await p.waitForTimeout(260)
    }
    const end=await read(p)
    log('finish',{name,wallSeconds:(performance.now()-t0)/1000,elapsed:end.elapsed,results:end.results})
    assert.equal(end.state,'results')
    assert(end.elapsed>=90&&end.elapsed<90.06&&end.left===0)
    assert.deepEqual([...seen].filter(Number.isInteger),[0,1,2])
    await p.waitForTimeout(850)
    await shot(p,name+'-results')
    await p.keyboard.press('Enter')
    assert.equal((await read(p)).state,'initials')
    await shot(p,name+'-initials')
    for(const initials of duo?['FOX','OWL']:['ACE']){
      await p.keyboard.type(initials)
      await p.keyboard.press('Enter')
    }
    const saved=await read(p)
    assert.equal(saved.state,'attract')
    assert.equal(saved.daily.ops.saved,1)
    assert.deepEqual(saved.daily.rows.map(r=>r.name),duo?['FOX','OWL']:['ACE'])
    assert.equal(new Set(saved.daily.rows.map(r=>r.runId)).size,1)
    await second.waitForFunction(n=>snapshot().board.length===n,end.players.length,{timeout:6000})
    const synced=await read(second)
    const changes=await second.evaluate(()=>changes)
    log('sync',{name,changes,board:synced.board,ops:synced.daily.ops})
    assert(changes.includes('clutch-arena-v3'))
    assert.deepEqual(synced.board,saved.board)
    assert.deepEqual(synced.daily,saved.daily)
    await shot(second,name+'-board')
    await second.reload()
    assert.deepEqual((await read(second)).board,saved.board)
    // Same-window storage writes cause no storage event on that window.
    // Clear just this ephemeral context's board after verifying persistence.
    const pollStart=performance.now()
    await second.evaluate(()=>localStorage.setItem('clutch-arena-v3','[]'))
    await second.waitForFunction(()=>snapshot().board.length===0,null,{timeout:6500})
    log('poll',{name,ms:performance.now()-pollStart})
    end.results.forEach(({score,phases},i)=>{
      assert(Object.values(phases).every(v=>v>0))
      assert.equal(score,Object.values(phases).reduce((a,b)=>a+b,0))
      assert.equal(score,saved.daily.rows[i].score)
    })
  }finally{
    log('errors',{name,errors})
    await ctx.close()
    assert.deepEqual(errors,[])
  }
}
try{
  const cases=process.argv.slice(2)
  for(const name of cases.length?cases:['rotate','solo','versus']){
    try{await run(name);log('PASS',{name})}
    catch(e){log('FAIL',{name,error:e.stack});process.exitCode=1}
  }
}finally{await browser.close();server.close()}
