(function(){
  // ---------- databases index filter ----------
  var grid = document.getElementById('db-grid');
  if (grid) {
    var country = document.getElementById('f-country'),
        city = document.getElementById('f-city'),
        sector = document.getElementById('f-sector'),
        size = document.getElementById('f-size'),
        sort = document.getElementById('f-sort'),
        out = document.getElementById('result-count');
    function apply(){
      var cards = [].slice.call(grid.querySelectorAll('[data-city]'));
      var n = 0;
      cards.forEach(function(c){
        var ok = true;
        if (country.value && c.dataset.country !== country.value) ok = false;
        if (city.value && c.dataset.city !== city.value) ok = false;
        if (sector.value && c.dataset.sector !== sector.value) ok = false;
        var cnt = parseInt(c.dataset.count, 10);
        if (size.value === 's' && cnt > 1500) ok = false;
        if (size.value === 'm' && (cnt <= 1500 || cnt > 3500)) ok = false;
        if (size.value === 'l' && cnt <= 3500) ok = false;
        c.style.display = ok ? '' : 'none';
        if (ok) n++;
      });
      if (out) out.textContent = n;
      if (sort && sort.value === 'price') {
        cards.sort(function(a,b){ return (+a.dataset.price) - (+b.dataset.price); }).forEach(function(c){ grid.appendChild(c); });
      }
      if (sort && sort.value === 'size') {
        cards.sort(function(a,b){ return (+b.dataset.count) - (+a.dataset.count); }).forEach(function(c){ grid.appendChild(c); });
      }
    }
    [country, city, sector, size, sort].forEach(function(el){ if (el) el.addEventListener('change', apply); });
    document.querySelectorAll('.fchip[data-country]').forEach(function(ch){
      ch.addEventListener('click', function(){
        document.querySelectorAll('.fchip[data-country]').forEach(function(x){ x.classList.remove('on'); });
        ch.classList.add('on');
        country.value = ch.dataset.country;
        apply();
      });
    });
    apply();
  }

  // ---------- order page builder ----------
  var form = document.getElementById('order-form');
  if (form) {
    var sel = document.getElementById('o-db'),
        tier = document.getElementById('o-tier'),
        fmt = document.getElementById('o-format'),
        citySel = document.getElementById('o-city'),
        prev = document.getElementById('o-preview'),
        go = document.getElementById('o-send');
    function build(){
      var opt = sel.options[sel.selectedIndex];
      var name = opt.dataset.name || opt.text;
      var cnt = opt.dataset.count || '';
      var t = tier.options[tier.selectedIndex].text;
      var f = fmt.value;
      var msg = 'السلام عليكم،\nأطلب من قواعد الخليج:\n• القاعدة: ' + name + '\n• الكمية: ' + t + (cnt ? ' (القاعدة كاملة ' + cnt + ' سجل)' : '') + '\n• الصيغة: ' + f + '\nأرجو تأكيد السعر وطريقة الدفع ووقت التسليم.';
      if (prev) prev.textContent = msg;
      if (go) go.href = 'https://wa.me/201026638047?text=' + encodeURIComponent(msg);
    }
    [sel, tier, fmt].forEach(function(el){ if (el) el.addEventListener('change', build); });
    if (citySel) citySel.addEventListener('change', function(){
      var c = citySel.value;
      [].slice.call(sel.options).forEach(function(o){
        o.hidden = !!(c && o.dataset.city !== c);
      });
      var first = [].slice.call(sel.options).filter(function(o){ return !o.hidden; })[0];
      if (first) sel.value = first.value;
      build();
    });
    build();
  }
  // ---------- cart (localStorage, no server) ----------
  (function(){
    var KEY='gulfbase_cart_v1';
    var CAT=window.GULF_CATALOG||{};
    var DIG={'0':'٠','1':'١','2':'٢','3':'٣','4':'٤','5':'٥','6':'٦','7':'٧','8':'٨','9':'٩'};
    function ar(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'٬').replace(/[0-9]/g,function(d){ return DIG[d]; }); }
    function read(){ try{ var a=JSON.parse(localStorage.getItem(KEY)||'[]'); if(!Array.isArray(a)) return []; return a.filter(function(s){ return !!CAT[s]; }); }catch(e){ return []; } }
    function write(a){ try{ localStorage.setItem(KEY,JSON.stringify(a)); }catch(e){} }
    function total(a){ var t=0; a.forEach(function(s){ t += (+CAT[s].p||0); }); return t; }
    var ICON_ADD='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="width:15px;height:15px"><path d="M3 4h2.2l2.3 11.2a2 2 0 0 0 2 1.6h8.1a2 2 0 0 0 2-1.55L21 8H6"/><circle cx="9.5" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/></svg>';
    var ICON_ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="width:15px;height:15px"><path d="m4 12.5 5 5L20 6.5"/></svg>';
    var toastEl=null;
    function toast(msg){
      if(!toastEl){ toastEl=document.createElement('div'); toastEl.className='toast'; document.body.appendChild(toastEl); }
      toastEl.textContent=msg; toastEl.classList.add('on');
      clearTimeout(toastEl._t); toastEl._t=setTimeout(function(){ toastEl.classList.remove('on'); },1900);
    }
    function paintCount(){
      var el=document.getElementById('cart-count'); if(!el) return;
      var n=read().length; el.textContent=ar(n);
      el.className='cart-badge'+(n?'':' zero');
    }
    function paintButtons(){
      var a=read();
      [].slice.call(document.querySelectorAll('.js-add')).forEach(function(b){
        if(a.indexOf(b.dataset.slug)>=0){ b.classList.add('in-cart'); b.innerHTML=ICON_ON+' في السلة — إزالة'; }
        else { b.classList.remove('in-cart'); b.innerHTML=ICON_ADD+' أضف للسلة'; }
      });
    }
    function msgFor(a){
      var L=['السلام عليكم، أطلب من قواعد الخليج:'];
      a.forEach(function(s){ var d=CAT[s]; L.push('• '+d.n+' — '+ar(d.c)+' سجل — '+ar(d.p)+' '+d.u); });
      L.push('الإجمالي: '+ar(total(a))+' ر.س');
      L.push('أرجو تأكيد السعر النهائي وطريقة الدفع ووقت التسليم.');
      return L.join('\n');
    }
    function renderCart(){
      var list=document.getElementById('cart-list'); if(!list) return;
      var a=read(), empty=document.getElementById('cart-empty');
      list.innerHTML='';
      if(!a.length){ list.hidden=true; if(empty) empty.hidden=false; }
      else{
        list.hidden=false; if(empty) empty.hidden=true;
        a.forEach(function(s){
          var d=CAT[s], row=document.createElement('div'); row.className='cart-row';
          row.innerHTML='<div class="cr-main"><a href="../databases/'+s+'.html"><b>'+d.n+'</b></a>'
            +'<div class="tiny muted">'+ar(d.c)+' سجل · '+ar(d.f||8)+' حقول</div></div>'
            +'<div class="cr-price"><b>'+ar(d.p)+'</b> <small>'+d.u+'</small></div>'
            +'<a class="btn btn-ghost btn-sm" href="../samples/'+s+'.html">العينة</a>'
            +'<button class="btn btn-ghost btn-sm js-rm" data-slug="'+s+'" type="button">إزالة</button>';
          list.appendChild(row);
        });
      }
      var t=document.getElementById('cart-total'); if(t) t.textContent=ar(total(a));
      var cl=document.getElementById('cart-count-line');
      if(cl) cl.textContent=ar(a.length)+(a.length===1?' قاعدة':' قواعد');
      var wa=document.getElementById('cart-wa');
      if(wa){
        if(a.length){ wa.href='https://wa.me/201026638047?text='+encodeURIComponent(msgFor(a)); wa.classList.remove('is-off'); wa.removeAttribute('aria-disabled'); }
        else { wa.href='#'; wa.classList.add('is-off'); wa.setAttribute('aria-disabled','true'); }
      }
      var clr=document.getElementById('cart-clear'); if(clr) clr.disabled=!a.length;
    }
    function sync(){ paintCount(); paintButtons(); renderCart(); }
    document.addEventListener('click', function(e){
      var add=e.target.closest?e.target.closest('.js-add'):null;
      var rm=e.target.closest?e.target.closest('.js-rm'):null;
      var clr=e.target.closest?e.target.closest('#cart-clear'):null;
      if(add){
        e.preventDefault();
        var s=add.dataset.slug, a=read(), i=a.indexOf(s);
        if(i>=0){ a.splice(i,1); toast('اتشالت من السلة'); } else { a.push(s); toast('اتضافت للسلة'); }
        write(a); sync(); return;
      }
      if(rm){
        e.preventDefault();
        var s2=rm.dataset.slug, b=read(), j=b.indexOf(s2);
        if(j>=0){ b.splice(j,1); write(b); sync(); toast('اتشالت من السلة'); }
        return;
      }
      if(clr){ e.preventDefault(); write([]); sync(); toast('السلة اتفضّت'); return; }
    });
    window.addEventListener('storage', function(ev){ if(ev.key===KEY) sync(); });
    sync();
  })();

})();
