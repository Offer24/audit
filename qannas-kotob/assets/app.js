
const NORM = s => (s||'').toString().toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
  .replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
let DATA=[], state={q:'',cat:'',lang:'',sort:'pop'};
const BASE=(window.DATA_URL||'').replace(/data\/books\.json.*$/,'');
const BUILD='20261217c';
const AR=n=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const $=s=>document.querySelector(s);
function card(b){
  const cover = b.cover
    ? `<img src="${BASE+b.cover}" alt="غلاف ${b.title}" loading="lazy" decoding="async" width="300" height="400">`
    : `<b>${b.title}</b><small>${b.author||''}</small>`;
  return `<a class="card" href="${b.url}">
    <span class="cover ${b.cover?'':'gen'}">${cover}</span>
    <span class="cbody">
      <h3>${b.title}</h3>
      <span class="au">${b.author||'غير معروف'}${b.year?' · '+b.year:''}</span>
      <span class="tags"><span class="tag g">${b.cat_label}</span><span class="tag">${b.lang_label}</span></span>
    </span></a>`;
}
function render(){
  const q=NORM(state.q);
  let list=DATA.filter(b=>{
    if(state.cat && b.category!==state.cat) return false;
    if(state.lang && b.lang!==state.lang) return false;
    if(q){ const hay=NORM(b.title+' '+(b.author||'')+' '+b.cat_label+' '+(b.edition||'')); if(!hay.includes(q)) return false; }
    return true;
  });
  if(state.sort==='pop') list.sort((a,b)=>b.downloads-a.downloads);
  else if(state.sort==='new') list.sort((a,b)=>(b.added||'').localeCompare(a.added||'')||b.downloads-a.downloads);
  else list.sort((a,b)=>a.title.localeCompare(b.title,'ar'));
  $('#count').textContent = list.length? `${AR(list.length)} عنوانًا` : '';
  $('#grid').innerHTML = list.map(card).join('');
  $('#empty').hidden = list.length>0;
  document.querySelectorAll('.chip[data-cat]').forEach(c=>c.setAttribute('aria-pressed', String(c.dataset.cat===state.cat)));
}
function sync(){
  const p=new URLSearchParams();
  if(state.q)p.set('q',state.q); if(state.cat)p.set('cat',state.cat);
  if(state.lang)p.set('lang',state.lang); if(state.sort!=='pop')p.set('sort',state.sort);
  const s=p.toString(); history.replaceState(null,'',location.pathname+(s?'?'+s:''));
}
async function boot(){
  DATA = await (await fetch(window.DATA_URL+'?v='+BUILD)).json();
  const p=new URLSearchParams(location.search);
  state.q=p.get('q')||''; state.cat=p.get('cat')||''; state.lang=p.get('lang')||''; state.sort=p.get('sort')||'pop';
  $('#q').value=state.q;
  $('#q').addEventListener('input',e=>{state.q=e.target.value;render();sync()});
  document.querySelectorAll('.chip[data-cat]').forEach(c=>c.addEventListener('click',()=>{
    state.cat = state.cat===c.dataset.cat?'':c.dataset.cat; render(); sync();
  }));
  $('#lang').addEventListener('change',e=>{state.lang=e.target.value;render();sync()});
  $('#sort').addEventListener('change',e=>{state.sort=e.target.value;render();sync()});
  const bg=$('.burger'); if(bg) bg.addEventListener('click',()=>{const n=$('#nav');n.classList.toggle('open');bg.setAttribute('aria-expanded',n.classList.contains('open'))});
  render();
}
boot();
