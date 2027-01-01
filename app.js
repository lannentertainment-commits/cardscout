const API='https://api.tcgdex.net/v2/en';
const $=s=>document.querySelector(s), out=$('#out'), msg=t=>$('#msg').textContent=t;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=()=>{try{return JSON.parse(localStorage.mine)||[]}catch{return[]}};
const save=v=>{try{localStorage.mine=JSON.stringify(v)}catch{msg('Could not save on this phone.')}};
async function get(p){const r=await fetch(API+p);if(!r.ok)throw Error(r.status);return r.json()}
const img=(c,s)=>c.image?`<img class="${s==='high'?'card':''}" src="${esc(c.image)}/${s}.webp" alt="${esc(c.name)}">`:'';

function list(cards,title){
  out.innerHTML=''; msg(cards.length?title:'No cards found. Check the spelling.');
  const g=document.createElement('div');g.className='grid';
  cards.slice(0,150).forEach(c=>{const b=document.createElement('button');b.className='tile';
    b.innerHTML=img(c,'low')+`<div>${esc(c.name)}<br>${esc(c.id)}</div>`;b.onclick=()=>show(c.id);g.append(b)});
  out.append(g);
}
async function search(name){
  msg('Searching…');
  try{const r=await get('/cards?name='+encodeURIComponent(name.trim()));list(r,'Tap the card that matches yours.'+(r.length>150?' Showing the first 150.':''))}
  catch{msg('Could not look that up. Check the internet connection.')}
}
const rows=a=>'<table>'+a.filter(r=>r[1]!=null&&r[1]!=='').map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')+'</table>';
const money=(n,s='$')=>typeof n==='number'?s+n.toFixed(2):null;

async function show(id){
  msg('Loading…');
  let c;try{c=await get('/cards/'+encodeURIComponent(id))}catch{return msg('Could not load that card. Check the internet.')}
  let set={};try{set=await get('/sets/'+encodeURIComponent(c.set.id))}catch{}
  msg('');
  const tp=c.pricing?.tcgplayer||{}, cm=c.pricing?.cardmarket;
  const kinds=Object.entries(tp).filter(([,v])=>v&&typeof v==='object');
  const label=k=>({normal:'Regular (not shiny)',holofoil:'Holo (shiny picture)',holo:'Holo (shiny picture)','reverse-holofoil':'Reverse holo (shiny border, plain picture)',reverse:'Reverse holo (shiny border, plain picture)'}[k]||k.replace(/-/g,' '));
  const prices=kinds.length?(kinds.length>1?'<p><b>Which one is yours?</b></p>':'')+kinds.map(([k],i)=>
    `<label class="chk"><input type="radio" name="kind" value="${i}" ${kinds.length===1?'checked':''}> ${esc(label(k))}</label>`).join('')+'<div id="price"></div>':'';
  const official=set.cardCount?.official??c.set.cardCount?.official;
  const v=c.variants||{};
  const q=`${c.name} ${c.localId}${official?'/'+official:''} ${c.set.name} pokemon`;
  const eb='https://www.ebay.com/sch/i.html?_nkw='+encodeURIComponent(q);
  out.innerHTML=img(c,'high')+
  `<div class="box"><h2>${esc(c.name)}</h2>${prices||'No US price for this card yet. Check sold listings below.'}
   ${tp.updated?`<small>TCGplayer, updated ${esc(String(tp.updated).slice(0,10))}. Prices are for raw (ungraded) cards.</small>`:''}
   ${cm?`<p><small>Europe (Cardmarket) trend: ${money(cm.trend,'€')||'—'}</small></p>`:''}</div>
  <div class="box"><h3>Collector facts</h3>`+rows([['Set',c.set.name],['Number',c.localId+(official?' / '+official:'')],
   ['Secret rare?',official&&Number(c.localId)>official?'Yes! Numbered past the set size':null],
   ['Released',set.releaseDate],['Rarity',c.rarity],['Artist',c.illustrator],['HP',c.hp],['Type',c.types?.join(', ')],['Regulation mark',c.regulationMark],
   ['Printings that exist',[v.normal&&'Normal',v.holo&&'Holo',v.reverse&&'Reverse holo',v.firstEdition&&'1st Edition',v.wPromo&&'W promo'].filter(Boolean).join(', ')]])+`</div>
  <div class="box"><h3>Worth grading?</h3><p>Check each box only if it's true:</p>
   ${['Borders look even on all sides','No white spots on corners or edges','No scratches, front or back','No creases or bends'].map(t=>`<label class="chk"><input type="checkbox"> ${t}</label>`).join('')}
   <p id="verdict" role="status"></p><small>A guess, not a promise. PSA's Value level was $39.99 per card plus shipping in December 2026, for cards worth up to $500.</small></div>
  <div class="box"><h3>Real or fake?</h3><p>This app can't tell for sure. Compare your card with the picture above:</p>
   <ul><li>Same HP, attacks and number?</li><li>Any spelling mistakes or odd lettering?</li><li>Are the colors washed out or too dark?</li><li>Is the back the same blue as a card you know is real?</li><li>Does it feel thin, glossy or slippery?</li></ul>
   <p><b>Anything odd? Ask a grown-up or a card shop. Don't bend or tear it to test it.</b></p></div>
  <div class="box"><h3>Grown-up links</h3>
   <button data-u="${esc(eb+'&LH_Sold=1&LH_Complete=1')}">eBay: sold prices</button>
   <button data-u="${esc(eb)}">eBay: listed now</button>
   <button data-u="https://www.psacard.com/pop">PSA graded population report</button></div>
  <button id="add">⭐ Save to My Cards</button>`;
  out.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{
    const x=6+Math.floor(Math.random()*6),y=12+Math.floor(Math.random()*8);
    if(Number(prompt(`Grown-ups only: what is ${x} × ${y}?`))===x*y)location.href=b.dataset.u;});
  let raw=null, picked=kinds.length===1; const boxes=[...out.querySelectorAll('.chk input')];
  const judge=()=>{const clean=boxes.every(b=>b.checked);
    $('#verdict').innerHTML='<b>'+(kinds.length&&!picked?'👆 First pick which kind you have, up top.':raw===null?'❓ No price found. Ask a grown-up to check sold listings.':
      raw>500?'🌟 Big card! Show a grown-up. It needs a higher priced grading level.':
      !clean?(raw>=40?'🤔 Show a grown-up first. Flaws lower the grade a lot.':'❌ Probably not. Keep it safe in a sleeve.'):
      raw>=40?'✅ Maybe yes! Show a grown-up.':
      raw>=20?'🤔 Only if a perfect one sells for much more. Check sold listings.':
      '❌ Probably not. Grading would likely cost more than it adds.')+'</b>'};
  boxes.forEach(b=>b.onchange=judge);
  const pick=i=>{const p=kinds[i][1];picked=true;raw=typeof p.marketPrice==='number'?p.marketPrice:null;
    $('#price').innerHTML=`<div class="big">${money(p.marketPrice)||'—'}</div>`+rows([['Low',money(p.lowPrice)],['Middle',money(p.midPrice)],['High',money(p.highPrice)]]);judge()};
  out.querySelectorAll('[name=kind]').forEach(r=>r.onchange=()=>pick(+r.value));
  if(picked)pick(0);else judge();
  $('#add').onclick=()=>{const m=load().filter(x=>x.id!==c.id);m.push({id:c.id,name:c.name,image:c.image});save(m);msg('Saved!');$('#add').textContent='Saved ⭐'};
  scrollTo(0,0);
}

// ---- scanner ----
let stream, catalog;
function tesseract(){return window.Tesseract?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s)})}
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null;$('#cam').hidden=true}
async function openCamera(){
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1920}}});
    $('#cam').hidden=false;$('#video').srcObject=stream;await $('#video').play()}
  catch{stop();$('#photo').click()}
}
// copy what is inside the on-screen frame
function snap(){
  const v=$('#video'),a=v.getBoundingClientRect(),f=$('#frame').getBoundingClientRect();
  const s=Math.max(a.width/v.videoWidth,a.height/v.videoHeight);
  const x=(v.videoWidth-a.width/s)/2+(f.left-a.left)/s,y=(v.videoHeight-a.height/s)/2+(f.top-a.top)/s;
  const k=document.createElement('canvas');k.width=f.width/s;k.height=f.height/s;
  k.getContext('2d').drawImage(v,x,y,k.width,k.height,0,0,k.width,k.height);return k;
}
function trim(src){
  const W=300,H=Math.round(300*src.height/src.width),k=document.createElement('canvas');k.width=W;k.height=H;
  const x=k.getContext('2d');x.drawImage(src,0,0,W,H);const d=x.getImageData(0,0,W,H).data;
  const at=(i,j)=>{const p=(j*W+i)*4;return[d[p],d[p+1],d[p+2]]};
  const bg=[0,1,2].map(c=>[at(1,1),at(W-2,1),at(1,H-2),at(W-2,H-2)].map(p=>p[c]).sort((a,b)=>a-b)[1]);
  const off=p=>Math.abs(p[0]-bg[0])+Math.abs(p[1]-bg[1])+Math.abs(p[2]-bg[2])>60;
  const cols=[],rws=[];
  for(let i=0;i<W;i++){let n=0;for(let j=0;j<H;j++)n+=off(at(i,j));if(n>H*.5)cols.push(i)}
  for(let j=0;j<H;j++){let n=0;for(let i=0;i<W;i++)n+=off(at(i,j));if(n>W*.5)rws.push(j)}
  if(!cols.length||!rws.length)return src;
  const l=cols[0],t=rws[0],w=cols.at(-1)-l+1,h=rws.at(-1)-t+1;
  if(w<W*.5||Math.abs(w/h-63/88)>.07)return src;
  const s=src.width/W,o=document.createElement('canvas');o.width=w*s;o.height=h*s;
  o.getContext('2d').drawImage(src,l*s,t*s,w*s,h*s,0,0,o.width,o.height);return o;
}
function crop(src,l,t,w,h){
  const k=document.createElement('canvas');k.width=1200;k.height=Math.round(1200*(src.height*h)/(src.width*w));
  const x=k.getContext('2d');x.filter='grayscale(1) contrast(1.6)';
  x.drawImage(src,src.width*l,src.height*t,src.width*w,src.height*h,0,0,k.width,k.height);return k;
}
// share of letter pairs two words have in common, so small reading mistakes still match
function alike(a,b){
  const g=s=>{s=s.toLowerCase().replace(/[^a-z]/g,'');const r=[];for(let i=0;i<s.length-1;i++)r.push(s.slice(i,i+2));return r};
  const x=g(a),y=g(b),n=x.length+y.length;let hit=0;
  for(const p of x){const i=y.indexOf(p);if(i>=0){hit++;y.splice(i,1)}}
  return n?2*hit/n:0;
}
async function scan(photo){
  const src=trim(photo);
  out.innerHTML='';msg('Reading your card… first time takes longer.');
  try{
    await tesseract();const w=await Tesseract.createWorker('eng');await w.setParameters({tessedit_pageseg_mode:'11'});
    const read=async(...r)=>(await w.recognize(crop(src,...r))).data.text;
    const top=await read(0,0,.8,.17), corner=await read(.55,0,.45,.14), low=await read(0,.83,.5,.17)+' '+await read(.5,.83,.5,.17);
    await w.terminate();
    const n=low.match(/(\d{1,3})\s*\/\s*(\d{2,3})/);
    const words=(top.match(/[A-Za-z'.-]{3,}/g)||[]).filter(x=>!/^(basic|stage|evolves|from|trainer|item|energy|supporter)$/i.test(x));
    catalog??=await get('/cards');
    const sets=n?new Set((await get('/sets')).filter(s=>s.cardCount?.official===Number(n[2])).map(s=>s.id)):new Set();
    const found=catalog.map(c=>{
      const name=Math.max(0,...words.map(x=>alike(x,c.name.split(' ')[0])));
      const num=n&&Number(c.localId)===Number(n[1]), set=num&&sets.has(c.id.slice(0,c.id.lastIndexOf('-')));
      return {c,score:(name>=.55?name*2:0)+(set?2.5:num&&name>=.55?1:0)};
    }).filter(x=>x.score>=1.1).sort((a,b)=>b.score-a.score);
    const hp=Number((corner.match(/HP\s*(\d{2,3})/i)||corner.match(/(\d{2,3})\s*HP/i)||corner.match(/\b([1-3]?\d0)\b/))?.[1]);
    if(found.length){
      let best=found.slice(0,30);
      if(hp){await Promise.all(best.map(async x=>{try{if((await get('/cards/'+encodeURIComponent(x.c.id))).hp===hp)x.score+=1.5}catch{}}));best.sort((a,b)=>b.score-a.score)}
      return list(best.map(x=>x.c),'Closest matches first. Tap yours, then pick holo or not.');
    }
    msg("I couldn't read it. Fill the frame, avoid glare, or type the name.");
  }catch{msg('Scanning did not work. Check the internet, or type the name.')}
}
$('#scan').onclick=openCamera;$('#cancel').onclick=stop;
$('#shoot').onclick=()=>{const k=snap();stop();scan(k)};
$('#photo').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  const b=await createImageBitmap(f),k=document.createElement('canvas');k.width=b.width;k.height=b.height;k.getContext('2d').drawImage(b,0,0);scan(k)};
$('#f').onsubmit=e=>{e.preventDefault();if($('#q').value.trim()){$('#q').blur();search($('#q').value)}};
$('#mine').onclick=()=>{const m=load();list(m,'Your saved cards');if(!m.length)msg('No saved cards yet.')};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
