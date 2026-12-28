// the whole first land by taps alone, without motion: gate, clearing, two buildings: node win.mjs 390 844 1 w
import {createRequire} from 'module'; const {chromium}=createRequire('/home/user/kuznia-ryftiv/')('playwright');
import http from 'http'; import fs from 'fs';
const D='/home/user/corner-page4', mt={html:'text/html',js:'text/javascript',json:'application/json',webp:'image/webp',glb:'model/gltf-binary'};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=D+(u==='/'?'/index.html':u);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[f.split('.').pop()]});r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const [w,h,dpr,tag]=process.argv.slice(2);
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+dpr,reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,700)));
await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction(()=>document.body.dataset.ready,null,{timeout:180000});
const s=async(n,v)=>{if(v)await p.evaluate(v=>window.corner.set({...v,zoom:v.zoom*window.corner.zoom()}),v);await p.waitForTimeout(2500);await p.screenshot({path:`/tmp/w/v6/f-${tag}-${n}.jpg`,quality:88,type:'jpeg',timeout:120000})};
const st=()=>p.evaluate(()=>{const c=window.corner;return c.lands.map(d=>d.state+d.left).join()+' '+c.lots.filter(l=>l.on).length+' | '+document.querySelector('#say, .b p, #bar p')?.textContent});
const tap=async q=>{await p.evaluate(q=>document.querySelector('#signs '+q)?.click(),q);await p.waitForTimeout(700)};
console.log(await st());await tap('.clear');for(let i=0;i<3;i++)await tap('.hit');console.log(await st());for(let i=0;i<8;i++)await tap('.hit');await p.waitForTimeout(1500);console.log(await st());await tap('.new');await tap('.new');await p.waitForTimeout(1500);console.log(await st(),await p.evaluate(()=>[...document.querySelectorAll('#signs button:not([hidden])')].map(b=>b.className+':'+b.textContent).join(' ')));await s('won');await b.close();srv.close();
