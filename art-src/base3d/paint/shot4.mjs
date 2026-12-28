import {createRequire} from 'module'; const {chromium}=createRequire('/home/user/kuznia-ryftiv/')('playwright');
import http from 'http'; import fs from 'fs';
const D=process.argv[2], mt={html:'text/html',js:'text/javascript',json:'application/json',webp:'image/webp'};
const srv=http.createServer((q,r)=>{const f=D+(q.url==='/'?'/index.html':q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[f.split('.').pop()]});r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const [w,h,dpr,tag]=process.argv.slice(3), views=JSON.parse(process.argv[7]);
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+dpr,reducedMotion:'reduce'});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,900)));
await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction(()=>document.body.dataset.ready,null,{timeout:80000});
for(const [n,v] of Object.entries(views)){await p.evaluate(v=>window.corner.set(v),v);await p.waitForTimeout(1500);await p.screenshot({path:`/tmp/w/v-${tag}-${n}.png`,timeout:60000})}
await b.close();srv.close();
