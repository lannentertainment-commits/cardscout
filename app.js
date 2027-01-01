const API='https://api.tcgdex.net/v2/en';
// McDonald's 2026 (M26): not in the price database yet
const M26='Decidueye,Chandelure,Palafin,Pikachu,Mimikyu,Lucario,Hawlucha,Tyranitar,Absol,Zoroark,Metagross,Jirachi,Eevee,Snorlax,Wooloo'
  .split(',').map((name,i)=>({id:'m26-'+(i+1),localId:String(i+1).padStart(3,'0'),name,hp:name==='Lucario'?130:null}));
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
  try{const r=await get('/cards?name='+encodeURIComponent(name.trim()));list([...M26.filter(c=>c.name.toLowerCase().includes(name.trim().toLowerCase())),...r],'Tap the card that matches yours.'+(r.length>150?' Showing the first 150.':''))}
  catch{msg('Could not look that up. Check the internet connection.')}
}
const rows=a=>'<table>'+a.filter(r=>r[1]!=null&&r[1]!=='').map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')+'</table>';
const money=(n,s='$')=>typeof n==='number'?s+n.toFixed(2):null;

async function show(id){
  const extra=M26.find(c=>c.id===id);if(extra)return showExtra(extra);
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
  grownUps();
  $('#add').onclick=()=>{const m=load().filter(x=>x.id!==c.id);m.push({id:c.id,name:c.name,image:c.image});save(m);msg('Saved!');$('#add').textContent='Saved ⭐'};
  scrollTo(0,0);
}

function showExtra(c){
  msg('');
  const holo=[2,3,4,5,6,8,12].includes(Number(c.localId));
  const eb='https://www.ebay.com/sch/i.html?_nkw='+encodeURIComponent(`${c.name} ${c.localId}/015 McDonald's 2026 pokemon`);
  out.innerHTML=`<div class="box"><h2>${esc(c.name)}</h2>`+rows([['Set',"McDonald's 2026 (M26)"],['Number',c.localId+' / 015'],['HP',c.hp],['Type of card',holo?'Confetti holo (sparkly)':'Regular (not shiny)']])+
   `<p>This set is too new for the app's price list. A grown-up can check what it really sold for.</p></div>
   <div class="box"><h3>Grown-up links</h3><button data-u="${esc(eb+'&LH_Sold=1&LH_Complete=1')}">eBay: sold prices</button><button data-u="${esc(eb)}">eBay: listed now</button></div>`;
  grownUps();scrollTo(0,0);
}
function grownUps(){out.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{
  const x=6+Math.floor(Math.random()*6),y=12+Math.floor(Math.random()*8);
  if(Number(prompt(`Grown-ups only: what is ${x} × ${y}?`))===x*y)location.href=b.dataset.u;});}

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
  // background = typical colour all the way around the edge of the photo
  const edge=[];for(let i=2;i<W-2;i+=3)edge.push(at(i,3),at(i,H-4));for(let j=2;j<H-2;j+=3)edge.push(at(3,j),at(W-4,j));
  const bg=[0,1,2].map(c=>edge.map(p=>p[c]).sort((a,b)=>a-b)[edge.length>>1]);
  const off=(i,j)=>{const p=at(i,j);return Math.abs(p[0]-bg[0])+Math.abs(p[1]-bg[1])+Math.abs(p[2]-bg[2])>75};
  // longest unbroken run of lines that are mostly not background
  const run=(n,m,f)=>{let best=[0,0],s=-1;for(let i=0;i<=n;i++){let c=0;if(i<n)for(let j=0;j<m;j++)c+=f(i,j);
    if(c>m*.35){if(s<0)s=i}else{if(s>=0&&i-s>best[1])best=[s,i-s];s=-1}}return best};
  const [l,w]=run(W,H,off),[t,h]=run(H,W,(j,i)=>off(i,j));
  if(w<W*.35||w>W*.9||!h||Math.abs(w/h-63/88)>.08)return src;
  const s=src.width/W,o=document.createElement('canvas');o.width=w*s;o.height=h*s;
  o.getContext('2d').drawImage(src,l*s,t*s,w*s,h*s,0,0,o.width,o.height);return o;
}
// cut out one area and stretch its brightness so dim photos still read
function crop(src,l,t,w,h,width=1000){
  const k=document.createElement('canvas');k.width=width;k.height=Math.round(width*(src.height*h)/(src.width*w));
  const x=k.getContext('2d');x.drawImage(src,src.width*l,src.height*t,src.width*w,src.height*h,0,0,k.width,k.height);
  const img=x.getImageData(0,0,k.width,k.height),d=img.data,hist=new Array(256).fill(0),g=new Uint8Array(d.length/4);
  for(let i=0;i<g.length;i++){g[i]=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];hist[g[i]]++}
  let lo=0,hi=255,n=0;while((n+=hist[lo])<g.length*.02)lo++;n=0;while((n+=hist[hi])<g.length*.02)hi--;
  for(let i=0;i<g.length;i++)d[i*4]=d[i*4+1]=d[i*4+2]=Math.max(0,Math.min(255,(g[i]-lo)*255/Math.max(1,hi-lo)));
  x.putImageData(img,0,0);return k;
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
    await tesseract();const w=await Tesseract.createWorker('eng');
    const read=async(mode,...r)=>{await w.setParameters({tessedit_pageseg_mode:mode});return(await w.recognize(crop(src,...r))).data.text};
    const top=await read('7',0,0,.85,.12)+' '+await read('11',.12,.02,.6,.09), corner=await read('11',.68,.02,.22,.085);
    const low=await read('6',.08,.93,.25,.05)+' '+await read('11',.55,.92,.45,.055);
    await w.terminate();
    const n=low.match(/(\d{1,3})\s*\/\s*(\d{2,3})/);
    const words=(top.match(/[A-Za-z'.-]{3,}/g)||[]).filter(x=>!/^(basic|stage|evolves|from|trainer|item|energy|supporter)$/i.test(x));
    catalog??=await get('/cards');
    const sets=n?new Set((await get('/sets')).filter(s=>s.cardCount?.official===Number(n[2])).map(s=>s.id)):new Set();
    const found=[...M26,...catalog].map(c=>{
      const name=Math.max(0,...words.map(x=>alike(x,c.name.split(' ')[0])));
      const num=n&&Number(c.localId)===Number(n[1]), set=num&&(c.id.startsWith('m26-')?Number(n[2])===15:sets.has(c.id.slice(0,c.id.lastIndexOf('-'))));
      return {c,score:(name>=.55?name*2:0)+(set?2.5:num&&name>=.55?1:0)};
    }).filter(x=>x.score>=1.1).sort((a,b)=>b.score-a.score);
    const hp=Number((corner.match(/HP\s*(\d{2,3})/i)||corner.match(/(\d{2,3})\s*HP/i)||corner.match(/\b([1-3]?\d0)\b/))?.[1]);
    if(found.length){
      let best=found.slice(0,90);
      if(hp){await Promise.all(best.map(async x=>{try{const d=x.c.id.startsWith('m26-')?x.c:await get('/cards/'+encodeURIComponent(x.c.id));if(d.hp===hp)x.score+=1.5}catch{}}));best.sort((a,b)=>b.score-a.score)}
      return list(best.slice(0,30).map(x=>x.c),'Closest matches first. Tap yours, then pick holo or not.');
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
