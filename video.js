// 2D video renderer. Spec + assets come from the hub (authenticated by the farm token). Frames are rendered by headless Chrome from a deterministic scene function, then encoded with ffmpeg.
const { chromium } = require('playwright-core'); const { execFileSync } = require('child_process'); const fs = require('fs'); const E = process.env;
const H = { 'x-farm-token': E.FARM_TOKEN }; const T0 = Date.now(); const log = []; const L = (m) => { log.push(m); console.log(m); };
const sh = (c, a) => execFileSync(c, a, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString();
const PAGE = `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000;overflow:hidden}#st{position:relative;overflow:hidden;font-family:'Noto Sans','Noto Sans Devanagari',Arial,sans-serif}.it{position:absolute;transform-origin:center;white-space:pre-wrap;text-align:center}#cap{position:absolute;left:6%;right:6%;bottom:6%;text-align:center;color:#fff;font-weight:700;text-shadow:0 2px 8px #000,0 0 3px #000;line-height:1.25}#cap span{background:rgba(0,0,0,.45);padding:.1em .45em;border-radius:.3em;box-decoration-break:clone;-webkit-box-decoration-break:clone}</style><div id=st></div><script>
const ease={lin:x=>x,out:x=>1-Math.pow(1-x,3),inout:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,back:x=>{const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)}};
const cl=x=>Math.max(0,Math.min(1,x)); const lerp=(a,b,p)=>a+(b-a)*p;
window.init=(S)=>{window.S=S;const st=document.getElementById('st');st.style.width=S.w+'px';st.style.height=S.h+'px';st.innerHTML='';window.sc=S.scenes.map((sc,si)=>{const d=document.createElement('div');d.style.cssText='position:absolute;inset:0;overflow:hidden;opacity:0';
 const bg=document.createElement('div');bg.style.cssText='position:absolute;inset:-6%;background-size:cover;background-position:center';
 if(sc.bgImage)bg.style.backgroundImage='url(data:image/jpeg;base64,'+sc.bgImage+')';else if(/^gradient:/.test(sc.bg||''))bg.style.background='linear-gradient(135deg,'+sc.bg.slice(9).split(',').join(',')+')';else bg.style.background=sc.bg||'#101828';
 d.appendChild(bg);if(sc.bgImage&&sc.dim){const o=document.createElement('div');o.style.cssText='position:absolute;inset:0;background:rgba(0,0,0,'+sc.dim+')';d.appendChild(o)}
 const els=(sc.items||[]).map(it=>{let e;if(it.type==='shape'){e=document.createElement('div');e.style.background=it.color||'#fff';e.style.width=(it.w||100)+'px';e.style.height=(it.h||it.w||100)+'px';if(it.shape==='circle')e.style.borderRadius='50%';else if(it.radius)e.style.borderRadius=it.radius+'px'}
  else if(it.type==='svg'){e=document.createElement('div');e.innerHTML=it.svg;const s=e.firstElementChild;if(s){s.setAttribute('width',it.w||200);s.setAttribute('height',it.h||it.w||200)}}
  else if(it.type==='image'&&it.data){e=document.createElement('img');e.src='data:image/jpeg;base64,'+it.data;e.style.width=(it.w||400)+'px';if(it.radius)e.style.borderRadius=it.radius+'px'}
  else{e=document.createElement('div');e.textContent=it.text||'';e.style.fontSize=(it.size||56)+'px';e.style.color=it.color||'#fff';e.style.fontWeight=it.weight||700;e.style.maxWidth=(it.maxw||S.w*0.8)+'px';if(it.shadow!==false)e.style.textShadow='0 3px 12px rgba(0,0,0,.5)'}
  e.className='it';d.appendChild(e);return{e,it}});
 const cap=document.createElement('div');cap.id='cap';cap.style.fontSize=Math.round(S.h*0.045)+'px';d.appendChild(cap);st.appendChild(d);return{d,bg,els,cap,sc}});};
window.draw=(si,t)=>{const S=window.S;window.sc.forEach((o,i)=>{o.d.style.opacity=i===si?1:0});const o=window.sc[si],sc=o.sc;const D=sc._dur;
 // slow ken-burns on image background
 o.bg.style.transform='translateX('+(2-4*cl(t/D))+'%) scale('+(1.04+0.14*cl(t/D))+')';
 for(const {e,it} of o.els){const f=it.from||0,to=it.to==null?D:it.to;const vis=t>=f&&t<=to;e.style.display=vis?'block':'none';if(!vis)continue;
  const p=cl((t-f)/Math.max(0.01,to-f));const m=it.move||{};const g=(k,def)=>m[k]?lerp(m[k][0],m[k][1],(ease[it.ease||'inout'])(p)):def;
  let x=g('x',it.x==null?50:it.x),y=g('y',it.y==null?50:it.y),sca=g('scale',1),rot=g('rot',0),op=1;
  if(it.wiggle)rot+=Math.sin((t-f)*it.wiggle*6.28)*8;if(it.bob)y+=Math.sin((t-f)*it.bob*6.28)*2;
  const ia=cl((t-f)/0.5),a=it.anim||'fade';const ie=ease.out(ia);
  if(a==='fade')op=ie;else if(a==='slide-up'){op=ie;y+=(1-ie)*8}else if(a==='slide-left'){op=ie;x+=(1-ie)*12}else if(a==='pop'){op=ie;sca*=ease.back(ia)}else if(a==='zoom'){op=ie;sca*=0.6+0.4*ie}
  const oa=cl((to-t)/0.3);op*=it.noexit?1:oa;
  let txt=it.text;if(a==='typewriter'&&it.type!=='shape'&&txt){const n=Math.floor(txt.length*cl((t-f)/Math.max(0.3,Math.min(2.5,(to-f)*0.6))));e.textContent=txt.slice(0,n)}
  e.style.left=(x/100*S.w)+'px';e.style.top=(y/100*S.h)+'px';e.style.opacity=op;e.style.transform='translate(-50%,-50%) scale('+sca+') rotate('+rot+'deg)'}
 // scene transition
 const tr=sc._tr||'fade',fi=cl(t/0.4),fo=cl((D-t)/0.4);let k=Math.min(fi,fo);
 if(tr==='none'){o.d.style.opacity=1;o.d.style.transform=''}else if(tr==='slide'){o.d.style.opacity=1;const sx=(1-ease.out(fi))*S.w*0.25-(1-ease.out(fo))*S.w*0.25;o.d.style.transform='translateX('+sx+'px)';o.d.style.filter='brightness('+(0.4+0.6*k)+')'}else{o.d.style.opacity=ease.out(k);o.d.style.transform=''}
 // captions: sentence chunks timed across narration
 if(S.captions&&sc._caps&&sc._caps.length){const per=(sc._ad||D)/sc._caps.length;const ci=Math.min(sc._caps.length-1,Math.floor(t/per));o.cap.innerHTML=t<= (sc._ad||D)+0.3?'<span>'+sc._caps[ci].replace(/</g,'&lt;')+'</span>':''}else o.cap.innerHTML='';};
</script>`;
(async () => {
  const g = await fetch(`${E.HUB_URL}/farm/vid/${E.TAG}`, { headers: H }); if (g.status !== 200) throw new Error('spec fetch ' + g.status);
  const job = await g.json(); const S = job.spec; fs.mkdirSync('w', { recursive: true });
  const fps = Math.min(30, Math.max(12, S.fps || 24)); S.w = Math.min(1920, S.w || 1280); S.h = Math.min(1080, S.h || 720);
  // timeline: scene length = max(requested, narration + 0.6)
  const adur = (f) => parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
  let tot = 0; const starts = [];
  S.scenes.forEach((sc, i) => { let ad = 0; if (job.audio && job.audio[i]) { fs.writeFileSync(`w/a${i}.mp3`, Buffer.from(job.audio[i], 'base64')); ad = adur(`w/a${i}.mp3`); } sc._ad = ad; sc._dur = Math.min(40, Math.max(Number(sc.dur) || 4, ad ? ad + 0.6 : 0)); sc._tr = S.transition || 'fade'; if (job.bg && job.bg[i]) sc.bgImage = job.bg[i]; (sc.items || []).forEach((it, j) => { if (job.img && job.img[i + '_' + j]) it.data = job.img[i + '_' + j]; }); sc._caps = ad && sc.narration ? String(sc.narration).split(/(?<=[.!?।])\s+/).filter(Boolean) : []; starts.push(tot); tot += sc._dur; });
  if (tot > 90) throw new Error('video longer than 90 s');
  L('timeline ' + tot.toFixed(1) + 's, scenes ' + S.scenes.length + ', fps ' + fps);
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: S.w, height: S.h } });
  await p.setContent(PAGE); await p.evaluate((s) => window.init(s), S); await p.waitForTimeout(500);
  let n = 0; const tr0 = Date.now(); fs.mkdirSync('w/f', { recursive: true });
  for (let si = 0; si < S.scenes.length; si++) { const frames = Math.round(S.scenes[si]._dur * fps); for (let k = 0; k < frames; k++) { await p.evaluate(([a, t]) => window.draw(a, t), [si, k / fps]); await p.screenshot({ path: `w/f/${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 88 }); } }
  await b.close(); L('frames ' + n + ' rendered in ' + ((Date.now() - tr0) / 1000).toFixed(1) + 's');
  // audio track: each scene's narration placed at its start time
  const inputs = []; const fl = []; let ai = 0;
  S.scenes.forEach((sc, i) => { if (sc._ad) { inputs.push('-i', `w/a${i}.mp3`); fl.push(`[${ai + 1}:a]adelay=${Math.round(starts[i] * 1000 + 150)}|${Math.round(starts[i] * 1000 + 150)}[x${ai}]`); ai++; } });
  const args = ['-y', '-framerate', String(fps), '-i', 'w/f/%05d.jpg'];
  if (ai) { args.push(...inputs, '-filter_complex', fl.join(';') + ';' + [...Array(ai).keys()].map((k) => `[x${k}]`).join('') + `amix=inputs=${ai}:normalize=0:duration=longest[aud]`, '-map', '0:v', '-map', '[aud]', '-c:a', 'aac', '-b:a', '128k'); }
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-preset', 'veryfast', '-movflags', '+faststart', '-t', String(tot), 'out.mp4');
  sh('ffmpeg', args); const mp4 = fs.readFileSync('out.mp4'); L('encoded ' + mp4.length + ' bytes, total ' + ((Date.now() - T0) / 1000).toFixed(1) + 's');
  const meta = Buffer.from(JSON.stringify({ seconds: tot, frames: n, fps, render_s: (Date.now() - tr0) / 1000, total_s: (Date.now() - T0) / 1000, log })).toString('base64');
  const r = await fetch(`${E.HUB_URL}/farm/vresult/${E.TAG}`, { method: 'PUT', headers: { ...H, 'x-meta': meta }, body: mp4 }); L('upload ' + r.status);
})().catch(async (e) => { console.log('ERR ' + e.message); await fetch(`${E.HUB_URL}/farm/vresult/${E.TAG}`, { method: 'PUT', headers: { ...H, 'x-meta': Buffer.from(JSON.stringify({ error: String(e.message).slice(0, 300), log })).toString('base64') }, body: Buffer.alloc(0) }).catch(() => {}); process.exit(0); });
