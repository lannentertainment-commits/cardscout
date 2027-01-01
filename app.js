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
  const prices=Object.entries(tp).filter(([,v])=>v&&typeof v==='object').map(([k,v])=>
    `<b>${esc(k.replace(/-/g,' '))}</b><div class="big">${money(v.marketPrice)||'—'}</div>`+rows([['Low',money(v.lowPrice)],['Middle',money(v.midPrice)],['High',money(v.highPrice)]])).join('');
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
  <div class="box"><h3>Grown-up links</h3>
   <button data-u="${esc(eb+'&LH_Sold=1&LH_Complete=1')}">eBay: sold prices</button>
   <button data-u="${esc(eb)}">eBay: listed now</button>
   <button data-u="https://www.psacard.com/pop">PSA graded population report</button></div>
  <button id="add">⭐ Save to My Cards</button>`;
  out.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{
    const x=6+Math.floor(Math.random()*6),y=12+Math.floor(Math.random()*8);
    if(Number(prompt(`Grown-ups only: what is ${x} × ${y}?`))===x*y)location.href=b.dataset.u;});
  const amounts=Object.values(tp).map(p=>p?.marketPrice).filter(n=>typeof n==='number');
  const raw=amounts.length?Math.max(...amounts):null, boxes=[...out.querySelectorAll('.chk input')];
  const judge=()=>{const clean=boxes.every(b=>b.checked);
    $('#verdict').innerHTML='<b>'+(raw===null?'❓ No price found. Ask a grown-up to check sold listings.':
      raw>500?'🌟 Big card! Show a grown-up. It needs a higher priced grading level.':
      !clean?(raw>=40?'🤔 Show a grown-up first. Flaws lower the grade a lot.':'❌ Probably not. Keep it safe in a sleeve.'):
      raw>=40?'✅ Maybe yes! Show a grown-up.':
      raw>=20?'🤔 Only if a perfect one sells for much more. Check sold listings.':
      '❌ Probably not. Grading would likely cost more than it adds.')+'</b>'};
  boxes.forEach(b=>b.onchange=judge);judge();
  $('#add').onclick=()=>{const m=load().filter(x=>x.id!==c.id);m.push({id:c.id,name:c.name,image:c.image});save(m);msg('Saved!');$('#add').textContent='Saved ⭐'};
  scrollTo(0,0);
}

// ---- photo reading ----
function crop(bmp,top,height){
  const s=Math.min(1600/bmp.width,2),k=document.createElement('canvas');
  k.width=bmp.width*s;k.height=bmp.height*height*s;const x=k.getContext('2d');x.filter='grayscale(1) contrast(1.4)';
  x.drawImage(bmp,0,bmp.height*top,bmp.width,bmp.height*height,0,0,k.width,k.height);return k;
}
function tesseract(){return window.Tesseract?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s)})}
async function scan(file){
  out.innerHTML='';msg('Reading your card… first time takes longer.');
  try{
    await tesseract();const bmp=await createImageBitmap(file),w=await Tesseract.createWorker('eng');
    const low=(await w.recognize(crop(bmp,.75,.25))).data.text, top=(await w.recognize(crop(bmp,0,.25))).data.text;
    await w.terminate();
    const n=low.match(/(\d{1,3})\s*\/\s*(\d{2,3})/);
    if(n){
      const sets=(await get('/sets')).filter(s=>s.cardCount?.official===Number(n[2]));
      const found=(await Promise.all(sets.map(async s=>{for(const id of new Set([n[1],String(Number(n[1])),n[1].padStart(3,'0')])){
        try{return await get(`/cards/${s.id}-${id}`)}catch{}}}))).filter(Boolean);
      const hit=found.filter(c=>top.toLowerCase().includes(c.name.split(' ')[0].toLowerCase()));
      if(hit.length===1)return show(hit[0].id);
      if(found.length)return list(hit.length?hit:found,'Which one is yours?');
    }
    const words=(top.match(/[A-Za-z]{4,}/g)||[]).filter(x=>!/^(basic|stage|evolves|from|trainer|item|energy)$/i.test(x));
    for(const word of words){const r=await get('/cards?name='+encodeURIComponent(word));if(r.length)return list(r,`I think it says "${word}". Tap your card.`)}
    msg("I couldn't read it. Lay it flat, fill the screen, avoid glare, or type the name.");
  }catch{msg('Scanning did not work. Check the internet, or type the name.')}
}
$('#f').onsubmit=e=>{e.preventDefault();if($('#q').value.trim()){$('#q').blur();search($('#q').value)}};
$('#photo').onchange=e=>{const f=e.target.files[0];if(f)scan(f);e.target.value=''};
$('#mine').onclick=()=>{const m=load();list(m,'Your saved cards');if(!m.length)msg('No saved cards yet.')};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
