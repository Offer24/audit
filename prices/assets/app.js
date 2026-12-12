
(function(){
  var q=document.getElementById('q'), tabs=[].slice.call(document.querySelectorAll('.tab')),
      chips=[].slice.call(document.querySelectorAll('.chip')), cards=[].slice.call(document.querySelectorAll('.card')),
      market='EG', cat='all', count=document.getElementById('count'), perf=document.getElementById('perf'),
      empty=document.getElementById('empty'), near=document.getElementById('near');
  var SYN={'ايفون':['iphone','ايفون','ابل'],'iphone':['iphone','ايفون','ابل'],'آيفون':['iphone','ايفون','ابل'],
    'سامسونج':['samsung','سامسونج'],'samsung':['samsung','سامسونج'],'جالاكسي':['galaxy','جالاكسي'],'galaxy':['galaxy','جالاكسي'],
    'ماك':['macbook','ماك'],'بوك':['macbook','بوك'],'macbook':['macbook','ماك'],'ايربودز':['airpods','ايربودز','سماعه'],
    'airpods':['airpods','ايربودز'],'بلايستيشن':['playstation','بلايستيشن'],'playstation':['playstation','بلايستيشن'],
    'اكس':['xbox','اكس'],'بوكس':['xbox','بوكس'],'xbox':['xbox','اكس'],'شاومي':['xiaomi','شاومي'],'xiaomi':['xiaomi','شاومي'],
    'هونر':['honor','هونر'],'honor':['honor','هونر'],'ريلمي':['realme','ريلمي'],'realme':['realme','ريلمي'],
    'هواوي':['huawei','هواوي'],'huawei':['huawei','هواوي'],'لاب':['laptop','لاب','لابتوب'],'لابتوب':['laptop','لابتوب','لاب'],
    'laptop':['laptop','لابتوب','لاب'],'سماعه':['headphones','earbuds','سماعه'],'سماعة':['headphones','earbuds','سماعه'],
    'headphones':['headphones','سماعه'],'ساعه':['watch','ساعه'],'ساعة':['watch','ساعه'],'watch':['watch','ساعه'],
    'غساله':['washing','غساله'],'غسالة':['washing','غساله'],'مكواه':['iron','مكواه'],'مكواة':['iron','مكواه'],
    'مكنسه':['vacuum','مكنسه'],'مكنسة':['vacuum','مكنسه'],'ثلاجه':['refrigerator','ثلاجه'],'تلاجة':['refrigerator','ثلاجه'],
    'تكييف':['air conditioner','تكييف'],'خلاط':['blender','خلاط'],'قلايه':['air fryer','قلايه'],'كاميرا':['camera','كاميرا'],
    'camera':['camera','كاميرا'],'ماوس':['mouse','ماوس'],'mouse':['mouse','ماوس'],'شاحن':['charger','شاحن'],'باوربانك':['power bank','باوربانك']};
  function norm(t){ return (t||'').toLowerCase()
      .replace(/[ً-ْٰـ]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
      .replace(/[^0-9a-zء-ي]+/g,' ').trim(); }
  var PRE=[['تي في','tv'],['تلفزيون','tv'],['تليفزيون','tv'],['لاب توب','laptop'],['ماك بوك','macbook'],
           ['اكس بوكس','xbox'],['بلاي ستيشن','playstation'],['هيد فون','headphones'],['اير بودز','airpods'],
           ['ساوند بار','soundbar'],['باور بانك','power bank'],['مكنسة كهربائية','vacuum']];
  function expand(term){
    PRE.forEach(function(p){ term=term.replace(new RegExp(p[0],'g'),p[1]); });
    var toks=norm(term).split(' ').filter(function(t){return t.length>=2;}), out=[];
    toks.forEach(function(t){
      var g=SYN[t];
      if(g){ g.forEach(function(x){ x=norm(x); if(out.indexOf(x)<0) out.push(x); }); }
      else if(out.indexOf(t)<0) out.push(t);
    });
    return out;
  }
  function score(c,toks){
    var nn=c.dataset.nn||'', na=c.dataset.na||'', nb=c.dataset.nb||'', all=c.dataset.search||'', s=0;
    for(var i=0;i<toks.length;i++){
      var t=toks[i], hit=false;
      if(nn.indexOf(t)>-1){ s+=6; hit=true; }
      else if(na.indexOf(t)>-1){ s+=6; hit=true; }
      else if(nb.indexOf(t)>-1){ s+=4; hit=true; }
      else if(all.indexOf(t)>-1){ s+=2; hit=true; }
      if(!hit) return 0;
    }
    return s;
  }
  var STORE={EG:[['أمازون مصر','https://www.amazon.eg/s?k='],['نون مصر','https://www.noon.com/egypt-ar/search/?q='],['جوميا مصر','https://www.jumia.com.eg/catalog/?q=']],
    SA:[['أمازون السعودية','https://www.amazon.sa/s?k='],['نون السعودية','https://www.noon.com/saudi-ar/search/?q=']],
    AE:[['أمازون الإمارات','https://www.amazon.ae/s?k='],['نون الإمارات','https://www.noon.com/uae-ar/search/?q=']]};
  function fillStores(term){
    var box=document.getElementById('stores'); if(!box) return;
    var list=STORE[market]||STORE.EG, enc=encodeURIComponent(term||'');
    box.innerHTML=list.map(function(s,i){
      return '<a class="'+(i?'alt':'')+'" href="'+s[1]+enc+'" target="_blank" rel="noopener">ابحث على '+s[0]+' ↗</a>';
    }).join('');
  }
  function apply(){
    var t0=performance.now(), term=(q.value||'').trim(), toks=expand(term), shown=0, close=[];
    cards.forEach(function(c){
      var okM=c.dataset.market===market, okC=(cat==='all'||c.dataset.cat===cat), sc=0;
      if(okM&&okC){ sc=toks.length?score(c,toks):1; }
      var vis=okM&&okC&&(!toks.length||sc>0);
      c.style.display=vis?'':'none';
      c.style.order=vis?-sc:0;
      if(vis) shown++;
      if(okM&&okC&&toks.length&&sc===0){
        var partial=toks.filter(function(t){ return (c.dataset.search||'').indexOf(t)>-1; }).length;
        if(partial>0) close.push([c,partial]);
      }
    });
    close.sort(function(a,b){return b[1]-a[1];});
    if(count) count.textContent=shown;
    if(perf) perf.textContent=(performance.now()-t0).toFixed(1);
    if(empty) empty.style.display=(shown===0&&toks.length)?'':'none';
    if(empty && shown===0 && toks.length){ fillStores(term); }
    if(near){
      near.innerHTML='';
      var lead=toks[0]||'', latin=/^[a-z0-9]/.test(lead), pickCat=close.length?close[0][0].dataset.cat:'', good=close.filter(function(x){
        var c=x[0];
        var leadHit=(c.dataset.nn||'').indexOf(lead)>-1 || (c.dataset.na||'').indexOf(lead)>-1 || (c.dataset.nb||'').indexOf(lead)>-1;
        var okBrand=leadHit || (!latin && x[1]>=2);
        var okCat=!pickCat || c.dataset.cat===pickCat;
        return okBrand && okCat;
      });
      good.slice(0,4).forEach(function(x){ var cl=x[0].cloneNode(true); cl.style.display=''; cl.style.order=0; near.appendChild(cl); });
      var lbl=document.getElementById('nearlbl');
      if(lbl) lbl.style.display=good.length?'':'none';
      if(!good.length) near.innerHTML='<p style="font-size:13px;color:#4a5a52;margin:0">مفيش بدائل قريبة فعلًا في الفهرس للبحث ده.</p>';
    }
  }
  tabs.forEach(function(b){ b.addEventListener('click',function(){ tabs.forEach(function(x){x.classList.remove('on')}); b.classList.add('on'); market=b.dataset.market; apply(); }); });
  chips.forEach(function(b){ b.addEventListener('click',function(){ chips.forEach(function(x){x.classList.remove('on')}); b.classList.add('on'); cat=b.dataset.cat; apply(); }); });
  if(q){ q.addEventListener('input',apply); }
  apply();
})();
