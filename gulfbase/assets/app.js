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
})();
