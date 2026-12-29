// Illustrative classroom only. All desks, documents and transfers are synthetic.
// Uses the website's original icon set and the layout of its 1.4.0 walkthrough screens.
import {readFileSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import graphics from './studio/node_modules/@napi-rs/canvas/index.js'
const {createCanvas,loadImage}=graphics
const lang=process.argv[2],name='aulaview-'+lang,L=(pt,en)=>lang==='pt'?pt:en
const canvas=createCanvas(1280,800),c=canvas.getContext('2d')
const strip=createCanvas(1296,1080),grid=strip.getContext('2d')
const logo=await loadImage('assets/brand/icon.svg')
const icons={}
for(const [,id,body] of readFileSync('index.html','utf8').matchAll(/<symbol id="i-([\w-]+)"[^>]*>([\s\S]*?)<\/symbol>/g)){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#e1eef6" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8">'+body+'</svg>'
  icons[id]=await loadImage(Buffer.from(svg))
}
const bg='#0a0f1b',panel='#111929',slate='#1b2436',line='#303d52',mint='#2dd4bf',lime='#b2ef58',ink='#f4f8ff',sub='#b1c1d7'
const smooth=v=>(1-Math.cos(Math.PI*Math.min(1,Math.max(0,v))))/2
function box(x,y,w,h,r,color,edge){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
}
function txt(s,x,y,size=22,col=ink,weight=600,align='left'){
  assert(size<60)
  c.font=(weight>=700?'bold':weight>=600?'600':'normal')+' '+size+'px "Segoe UI"';c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;c.fillText(String(s),x,y)
}
function icon(id,x,y,n=23){c.drawImage(icons[id],x,y-n/2,n,n)}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
const title=L('Sala de Informática','Computer lab'),tabs=[
 ['monitor',L('Ver ecrã','View screen')],['message',L('Mensagem','Message')],['present',L('Apresentar','Present')],['folder',L('Ficheiros','Files')],['inbox',L('Entregas','Submissions')]
]
const captions=[
 [0,L('Seleccione os computadores','Select the computers')],
 [5,L('Envie uma mensagem','Send a message')],
 [11,L('Apresente o PDF à turma','Present a PDF to the class')],
 [18,L('Distribua a ficha','Share the worksheet')],
 [24,L('Recolha os trabalhos','Collect the work')]
]
const taps=[[1.65,582,237],[3.1,929,237],[5.71,512,99],[8.85,918,542],[11.67,719,99],[14.4,1030,604],[18.69,937,99],[20.56,899,535],[24.63,1139,99],[26.08,926,590]]
const track=[[0,424,300],...taps.flatMap(([t,x,y])=>[[t,x,y],[t+.42,x,y]]),[29.6,424,300],[30,424,300]]
const camera=[[0,1,0,0],[1.4,1.16,169,95],[3.3,1.16,169,95],[4.7,1,0,0],[5.85,1,0,0],[6.47,1.24,124,88],[9.14,1.24,124,88],[9.8,1,0,0],[18.7,1,0,0],[19.5,1.27,133,90],[22.95,1.27,133,90],[23.8,1,0,0],[24.8,1,0,0],[25.5,1.13,74,68],[28.35,1.13,74,68],[29.35,1,0,0]]
function at(seq,t){
  const i=seq.findLastIndex(p=>p[0]<=t),a=seq[i],b=seq[i+1]||a
  return a.slice(1).map((p,j)=>p+(b[j+1]-p)*(a===b?0:smooth((t-a[0])/(b[0]-a[0]))))
}
function screen(x,y,i,t){
  const color=[mint,'#8cd74c','#54bafa','#f2b751','#b899f7','#40dbc1'][i]
  box(x,y,276,104,6,i===4?'#1b2436':'#eff5fb')
  box(x,y,276,12,4,color)
  if(i===1){
    for(let j=0;j<9;j++){const h=20+Math.sin(j*5)*10+j*4;box(x+16+j*28,y+92-h,17,h,2,j<4?'#0c8476':'#92c960')}
  }else if(i===2){
    dot(x+59,y+58,34,'#8ccbe9');dot(x+59,y+58,18,'#eff5fb')
    for(let j=0;j<3;j++)box(x+114,y+34+j*19,130-j*17,8,4,j===1?'#44bab5':'#abbfd3')
  }else{
    for(let j=0;j<5;j++)box(x+15+(i===4&&j>0?18:0),y+24+j*15,(j===4?91:235-j*24),7,3,i===4?[mint,'#88bbf9',ink,'#b993e7',lime][j]:j?'#c9d5e2':color)
  }
  if(t>9.12&&t<11.5&&i<3){
    box(x+11,y+24,254,63,9,panel,mint);icon('message',x+25,y+55,24)
    txt(L('Vamos começar!','Let’s begin!'),x+59,y+54,19)
  }
}
function room(t){
  const chosen=t>=29?1:t<1.65?1:t<3.1?2:3
  box(0,0,1280,800,0,bg);box(0,0,1280,64,0,panel);c.drawImage(logo,19,9,46,46)
  txt('AulaView',78,31,29);txt(title,246,32,21,sub)
  dot(863,32,6,lime);txt('18 online',881,32,20)
  box(1018,11,240,42,9,mint);txt(L('Começar aula','Start class'),1138,31,21,bg,700,'center')
  box(0,64,1280,70,0,slate)
  txt(chosen+' '+L(chosen===1?'PC seleccionado':'PCs seleccionados',chosen===1?'PC selected':'PCs selected'),21,99,19,mint)
  tabs.forEach(([id,s],i)=>{
    const x=213+210*i
    if(i===captions.findLastIndex(a=>a[0]<=t)&&t<29)box(x,75,196,48,9,'#164644')
    icon(id,x+13,99);txt(s,x+46,99,20)
  })
  box(0,134,191,630,0,panel)
  ;[['grid',L('Sala','Room')],['inbox',tabs[4][1]],['folder',tabs[3][1]],['clock',L('Relatórios','Reports')]].forEach(([id,s],i)=>{
    const y=179+56*i
    if(!i)box(8,y-24,174,48,9,'#163333')
    icon(id,21,y);txt(s,55,y,20,i?sub:mint)
  })
  txt(L('Visão da sala','Class overview'),219,167,31)
  txt(L('18 de 22 online','18 of 22 online'),1240,168,19,sub,500,'right')
  for(let i=0;i<6;i++){
    const x=219+i%3*347,y=205+Math.floor(i/3)*223,on=i<chosen
    box(x,y,328,204,14,panel,on?mint:line)
    box(x+19,y+20,23,23,5,on?mint:line)
    if(on)txt('✓',x+31,y+31,20,bg,700,'center')
    dot(x+64,y+31,5,lime);txt('LAB-0'+(i+1),x+79,y+31,22)
    screen(x+26,y+56,i,t)
    txt([L('Documento','Document'),L('Folha de cálculo','Spreadsheet'),L('Navegador','Browser'),L('Apontamentos','Notes'),L('Código','Code'),L('Documento','Document')][i],x+24,y+180,19,sub)
  }
  box(0,764,1280,36,0,panel)
  txt(L('Servidor local   ·   Aula em curso','Local server   ·   Class in progress'),22,781,17,sub)
  txt(L('AulaView    /    Simulação','AulaView    /    Simulation'),1259,781,17,sub,500,'right')
}
function button(x,y,w,s){
  box(x,y,w,53,10,mint);txt(s,x+w/2,y+26,23,bg,700,'center')
}
function modal(t,start,end,y,h,fn){
  if(t<start||t>end)return
  const a=smooth((t-start)/.26)*smooth((end-t)/.24)
  c.save();c.globalAlpha=a;box(0,133,1280,631,0,'#02050cc2');c.translate(0,(1-a)*23)
  box(231,y,818,h,20,panel,line);fn();c.restore()
}
function scenes(t){
  modal(t,5.74,9.4,222,380,()=>{
    txt(L('Enviar aos seleccionados','Message selected computers'),272,278,34)
    txt('LAB-01    ·    LAB-02    ·    LAB-03',272,331,21,mint)
    box(272,368,735,104,11,bg,line)
    const msg=L('Vamos começar!','Let’s begin!')
    const s=msg.slice(0,Math.floor(Math.max(0,t-6.24)*12))
    txt(s,294,415,30);box(299+c.measureText(s).width,398,3,36,1,mint)
    button(828,515,179,L('Enviar','Send'))
  })
  if(t>=11.7&&t<17.87){
    c.save();c.globalAlpha=smooth((t-11.7)/.28)*smooth((17.87-t)/.32)
    box(0,135,1280,525,0,bg);box(177,160,926,484,16,'#f4f8fb')
    txt(L('INFORMÁTICA     /     SISTEMA BINÁRIO','COMPUTING     /     BINARY NUMBERS'),237,214,20,'#06786f',700)
    txt(L('Como escrever 13 em binário?','How do we write 13 in binary?'),237,281,43,bg,700)
    const next=t>=14.42
    ;[8,4,2,1].forEach((n,i)=>{
      const x=242+i*205,a=smooth((t-14.45-i*.28)/.3),on=i!==2
      box(x,344,182,141,15,a>.45?(on?'#0f766e':'#526079'):'#dce8f2')
      txt(n,x+91,385,32,a>.45?ink:'#30465e',600,'center')
      txt(a>.45?Number(on):'?',x+91,440,52,a>.45?ink:'#0d5261',700,'center')
    })
    if(t>15.62)txt('8 + 4 + 1 = 13',640,537,34,'#096d65',700,'center')
    txt(L('Sincronizado · 3 PCs','In sync · 3 PCs'),239,604,21,'#07645d')
    txt((next?'2':'1')+' / 2',924,604,21,bg)
    box(995,582,66,44,9,panel);icon('next',1016,604)
    c.restore()
  }
  modal(t,18.72,23.57,223,370,()=>{
    const sent=t>=20.56,p=smooth((t-20.56)/1.65)
    txt(L('Enviar ficheiro','Send file'),275,281,34)
    box(274,334,729,98,10,bg,line);icon('folder',301,382,37)
    txt(L('Ficha 1 — Binário.pdf','Worksheet 1 — Binary.pdf'),361,381,29)
    box(278,465,722,9,4,line)
    if(p>0)box(278,465,722*p,9,4,mint)
    txt(p===1?L('Entregue em 3 PCs','Delivered to 3 PCs'):sent?Math.floor(p*100)+'%':'LAB-01   ·   LAB-02   ·   LAB-03',279,536,23,p===1?lime:sub)
    if(!sent)button(757,508,244,L('Enviar ficheiro','Send file'))
  })
  modal(t,24.65,28.96,173,482,()=>{
    txt(L('Recolher trabalhos','Collect assignments'),274,230,34)
    for(let i=0;i<3;i++){
      const y=319+i*80,done=t>26.45+i*.52
      box(276,y-32,729,65,10,slate);icon('folder',296,y)
      txt('LAB-0'+(i+1),341,y,23)
      txt(done?(L('Ficha','Worksheet')+'-0'+(i+1)+'.pdf'):L('A aguardar','Waiting'),963,y,22,done?lime:sub,600,'right')
    }
    if(t<26.08)button(812,563,190,L('Recolher','Collect'))
    else txt(t>27.5?L('3 trabalhos recebidos','3 assignments received'):L('A recolher…','Collecting…'),276,592,27,mint)
  })
}
const ff=spawn('./studio/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe',[
  '-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1280x800','-r','30','-i','pipe:0',
  '-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',name+'.mp4'
],{stdio:['pipe','inherit','inherit']})
const done=once(ff,'close')
let k=0
for(let f=0;f<900;f++){
  const t=f/30,[z,l,h]=at(camera,t),[x,y]=at(track,t)
  c.save();c.scale(z,z);c.translate(-l,-h)
  room(t);scenes(t)
  for(const [time,m,n] of taps){
    const p=(t-time)/.48
    if(p<0||p>1)continue
    c.beginPath();c.arc(m,n,13+p*28,0,2*Math.PI);c.strokeStyle='rgba(163,230,53,'+(1-p)+')';c.lineWidth=4;c.stroke()
  }
  c.translate(x,y);c.scale(1/z,1/z)
  dot(0,0,22,'#2dd4bf52')
  c.beginPath();c.moveTo(-7,-11);c.lineTo(15,5);c.lineTo(4,6);c.lineTo(0,15);c.closePath()
  c.fillStyle=ink;c.fill();c.lineWidth=2.5;c.strokeStyle=bg;c.stroke();c.restore()
  const j=captions.findLastIndex(a=>a[0]<=t)
  const label=captions[j][1]
  const alpha=smooth((t-captions[j][0])/.26)*smooth(((captions[j+1]?.[0]??29.54)-t)/.24)
  if(alpha>0){
    c.save();c.globalAlpha=alpha;c.font='bold 34px "Segoe UI"'
    const w=c.measureText(label).width+122
    c.translate((1280-w)/2,673+12*(1-alpha))
    box(0,0,w,73,37,'#123230','#287d73');box(10,10,53,53,27,mint)
    txt('0'+(j+1),36,35,23,bg,700,'center');txt(label,82,35,34,ink,700)
    c.restore()
  }
  if(f===0)writeFileSync(name+'.webp',canvas.toBuffer('image/webp',92))
  if([0,76,123,223,300,374,485,607,658,749,833,877].includes(f)){
    grid.drawImage(canvas,k%3*432,Math.floor(k/3)*270,432,270);k++
  }
  if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain')
}
ff.stdin.end()
assert.equal((await done)[0],0)
writeFileSync('tour-review.jpg',strip.toBuffer('image/jpeg',88))
console.log('Recorded 30 s',readFileSync(name+'.mp4').length,'bytes')
