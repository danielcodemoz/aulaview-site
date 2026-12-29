import { chromium } from '@playwright/test'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const live = process.env.LIVE === 'true'
const server = live ? null : await preview({ build:{outDir:'.'}, preview:{ host:'127.0.0.1',port:4173,strictPort:true } })
const base = live ? 'https://aulaview.danielpro.dev/' : 'http://127.0.0.1:4173/'
const browser = await chromium.launch({channel:'msedge'})
const page = await browser.newPage({ viewport:{width:1440,height:900}, locale:'pt-PT' })
page.setDefaultTimeout(14000)
const film = page.locator('#aulaview-film')
const centre = () => page.locator('#demonstracao').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
const wait = fn => page.waitForFunction(fn)
const errors = []
page.on('pageerror',e=>errors.push(e.name))
page.on('response',r=>{if(r.request().resourceType()==='media')console.log('media',new URL(r.url()).hostname,r.status(),r.headers()['content-type'])})
page.on('requestfailed', r=>{if(r.resourceType()==='media')console.log('request',new URL(r.url()).hostname,r.failure()?.errorText)})
page.on('console',m=>{if(m.text().includes('Content Security Policy')) console.log('CSP',m.text().split('?')[0].slice(0,190))})
async function shot(name){
  const jpeg=await page.screenshot({path:'preview-'+name+'.jpg',type:'jpeg',quality:82})
  if(!live&&name!=='intro'){
    console.log('SHOT '+name)
    for(const part of jpeg.toString('base64').match(/.{1,6000}/g))console.log('FRAME '+part)
  }
}
try {
  if(live) {
    for(let i=0;i<32;i++){
      const r=await page.request.get(base,{timeout:15000}).catch(()=>null)
      if(r?.ok() && (await r.text()).includes('/aulaview-tour.js')) { console.log('Published HTML OK',r.status()); break }
      await new Promise(done=>setTimeout(done,9000))
    }
  }
  await page.goto(base,{waitUntil:'domcontentloaded'})
  async function checkLinks(){
    const data=await (await page.request.get(base+'downloads.json')).json()
    assert.deepEqual(data.files.map(f=>f.id).sort(),['agent','console'])
    for(const file of data.files){
      assert(file.url.startsWith('/downloads/') && file.url.endsWith('.exe'))
      if(live){
        const response=await page.request.head(new URL(file.url,base).href)
        assert.equal(response.status(),200)
        assert.equal(Number(response.headers()['content-length']),file.size)
        await page.locator('[data-downloads] a[href="'+file.url+'"]').waitFor({state:'attached'})
      }
    }
    console.log('Downloads OK',data.version)
  }
  await checkLinks()
  await page.evaluate(()=>document.fonts.ready)
  await shot('intro')
  assert.equal(await page.locator('.tour-chapters button').count(),5)
  await centre()
  await wait(()=>{const v=document.querySelector('#aulaview-film');return !v.paused && v.currentTime>.2 && v.videoWidth===1280})
  assert(await film.evaluate(v=>v.loop&&v.muted&&v.playsInline&&v.currentSrc.endsWith('aulaview-pt.mp4')&&v.duration>29.9&&v.duration<31))
  await page.locator('.tour-play').click()
  await wait(()=>document.querySelector('#aulaview-film').paused)
  await page.locator('.tour-controls input').evaluate(el=>{el.value='515';el.dispatchEvent(new Event('input'))})
  await wait(()=>{const v=document.querySelector('#aulaview-film');return v.paused&&v.currentTime>4.4&&!v.seeking})
  await centre()
  await shot('desktop')
  await page.locator('.tour-full').click()
  await wait(()=>!!document.fullscreenElement)
  await page.locator('.tour-full').click()
  await wait(()=>!document.fullscreenElement)
  for(const step of await page.locator('.tour-chapters button').all()){
    await step.click()
    await wait(()=>{const v=document.querySelector('#aulaview-film');return !v.paused&&!v.seeking})
    assert.equal(await step.getAttribute('aria-current'),'true')
  }
  await film.evaluate(v=>v.playbackRate=5)
  await wait(()=>document.querySelector('#aulaview-film').currentTime>24)
  await wait(()=>document.querySelector('#aulaview-film').currentTime<2)
  await film.evaluate(v=>v.playbackRate=1)
  console.log('PT autoplay, pause, seek, fullscreen, chapters and real loop OK')
  await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'instant'}))
  await wait(()=>document.querySelector('#aulaview-film').paused)
  await page.locator('[data-lang=en]:visible').first().click()
  await page.locator('[data-theme-toggle]:visible').first().click()
  await centre()
  await wait(()=>{const v=document.querySelector('#aulaview-film');return !v.paused&&v.currentTime>.1&&v.currentSrc.endsWith('aulaview-en.mp4')&&v.videoWidth>0})
  for(const width of [1366,1024,961,768,320,390]){
    await page.setViewportSize({width,height:844})
    await centre()
    const ok=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.tour-player,.tour-controls,.tour-chapters button')].every(el=>el.getBoundingClientRect().right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1))
    assert(ok,'overflow at width '+width)
  }
  await page.locator('.tour-chapters button').nth(2).click()
  await page.waitForTimeout(2000)
  await centre()
  await shot('mobile')
  await page.locator('.tour-full').click()
  await wait(()=>!!document.fullscreenElement)
  await page.locator('.tour-full').click()
  await wait(()=>!document.fullscreenElement)
  console.log('Mobile fullscreen OK')
  console.log('EN video, visibility and responsive layout OK')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload({waitUntil:'domcontentloaded'})
  await centre()
  await page.waitForTimeout(500)
  assert(await film.evaluate(v=>v.paused&&!v.hasAttribute('src')))
  await page.locator('.tour-play').click()
  await wait(()=>document.querySelector('#aulaview-film').currentTime>.2)
  await page.goto(base+'#demonstracao',{waitUntil:'domcontentloaded'})
  await page.reload({waitUntil:'domcontentloaded'})
  await wait(()=>document.querySelector('#aulaview-film').getBoundingClientRect().top<innerHeight)
  await checkLinks()
  assert.equal(await page.locator('[data-slide]').count(),10)
  await page.locator('[data-dot="3"]').click()
  assert.equal(await page.locator('[data-dot="3"]').getAttribute('aria-selected'),'true')
  await page.locator('[data-slide-next]').click()
  assert.equal(await page.locator('[data-dot="4"]').getAttribute('aria-selected'),'true')
  console.log('Ten original slides and navigation OK')
  assert.deepEqual(errors,[])
  console.log('Reduced motion and manual playback OK')
} catch(e) {
  console.log('Video state',await film.evaluate(v=>[v.error?.code,v.readyState,v.paused,v.currentTime,v.videoWidth,v.closest('section').hidden]).catch(()=>null),errors)
  await shot('failed')
  throw e
} finally { await browser.close();await server?.close() }
