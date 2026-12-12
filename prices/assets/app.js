
(function(){
  var q=document.getElementById('q'), tabs=[].slice.call(document.querySelectorAll('.tab')),
      chips=[].slice.call(document.querySelectorAll('.chip')), cards=[].slice.call(document.querySelectorAll('.card')),
      market='EG', cat='all', count=document.getElementById('count'), perf=document.getElementById('perf'),
      empty=document.getElementById('empty'), near=document.getElementById('near');
  function apply(){
    var t0=performance.now(), term=(q.value||'').trim().toLowerCase(), shown=0, close=[];
    cards.forEach(function(c){
      var okM=c.dataset.market===market, okC=(cat==='all'||c.dataset.cat===cat);
      var txt=c.dataset.search||'', okT=!term||term.split(/\s+/).every(function(w){return txt.indexOf(w)>-1});
      var vis=okM&&okC&&okT;
      c.style.display=vis?'':'none';
      if(vis) shown++;
      if(okM&&okC&&term&&!okT&&close.length<4){
        var hit=term.split(/\s+/).filter(function(w){return txt.indexOf(w)>-1}).length;
        if(hit>0) close.push(c);
      }
    });
    if(count) count.textContent=shown;
    if(perf) perf.textContent=(performance.now()-t0).toFixed(1)+' ms';
    if(empty) empty.style.display=(shown===0&&term)?'':'none';
    if(near&&close.length){ near.innerHTML=''; close.forEach(function(c){ near.appendChild(c.cloneNode(true)); }); }
  }
  tabs.forEach(function(b){ b.addEventListener('click',function(){ tabs.forEach(function(x){x.classList.remove('on')}); b.classList.add('on'); market=b.dataset.market; apply(); }); });
  chips.forEach(function(b){ b.addEventListener('click',function(){ chips.forEach(function(x){x.classList.remove('on')}); b.classList.add('on'); cat=b.dataset.cat; apply(); }); });
  if(q){ q.addEventListener('input',apply); }
  apply();
})();
