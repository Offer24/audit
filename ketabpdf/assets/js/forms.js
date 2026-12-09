(function(){
  var root=document.getElementById('form');if(!root)return;
  var cfg=JSON.parse(document.getElementById('formcfg').textContent),base=root.getAttribute('data-base')||'';
  var prev=document.getElementById('prev'),st=root.querySelector('.status'),btn=document.getElementById('mk');
  function val(k){var e=document.getElementById('f_'+k);return e?e.value.trim():''}
  function sub(t,blank){return t.replace(/\{(\w+)\}/g,function(_,k){var v=val(k);return v||(blank?'…………':'…………')})}
  function esc(s){return s.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
  function itemsHtml(cur){
    var raw=val('items'),rows=[],tot=0;
    raw.split('\n').forEach(function(l){l=l.trim();if(!l)return;var p=l.split('|').map(function(s){return s.trim()});var q=parseFloat(KTool.toLatinDigits(p[1]||'1').replace(/[^\d.\-]/g,''))||0,pr=parseFloat(KTool.toLatinDigits(p[2]||'0').replace(/[^\d.\-]/g,''))||0;rows.push([p[0],q,pr,q*pr]);tot+=q*pr});
    var f=function(n){return n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})};
    var h='<table class="items-t"><tr><th>الوصف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>';
    if(!rows.length)h+='<tr><td colspan="4" class="blank">أضف بنودًا بصيغة: الوصف | الكمية | السعر</td></tr>';
    rows.forEach(function(r){h+='<tr><td>'+esc(r[0])+'</td><td>'+r[1]+'</td><td>'+f(r[2])+'</td><td>'+f(r[3])+'</td></tr>'});
    return h+'</table><p><b>المجموع: '+f(tot)+' '+esc(cur)+'</b></p>';
  }
  function render(){
    var h='';cfg.body.forEach(function(b){var t=b[1];
      if(b[0]==='h')h+='<h2>'+esc(sub(t))+'</h2>';
      else if(b[0]==='h2')h+='<h3>'+esc(sub(t))+'</h3>';
      else if(b[0]==='items')h+=itemsHtml(val('currency'));
      else if(b[0]==='sig'){var p=t.split('|');h+='<p style="display:flex;justify-content:space-around;margin-top:40px"><span>'+p[0]+'<br>………………</span><span>'+p[1]+'<br>………………</span></p>'}
      else h+='<p>'+esc(sub(t)).replace(/\n/g,'<br>')+'</p>';});
    prev.innerHTML=h;
  }
  root.addEventListener('input',render);render();
  btn.addEventListener('click',async function(){
    st.className='status info';st.textContent='جارٍ إنشاء الملف…';
    try{
      var blocks=cfg.body.map(function(b){
        if(b[0]==='items')return{t:'items',currency:val('currency'),raw:val('items')};
        return{t:b[0],text:sub(b[1])};
      });
      var bytes=await KPDF.build({base:base,title:cfg.title,blocks:blocks,footerText:'كتاب PDF — نموذج استرشادي'});
      var u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=u;a.download=cfg.slug+'.pdf';document.body.appendChild(a);a.click();a.remove();
      st.className='status ok';st.textContent='تم إنشاء الملف. إن لم يبدأ التنزيل فاضغط على الزر مرة أخرى.';
    }catch(e){st.className='status err';st.textContent='تعذّر إنشاء الملف: '+(e&&e.message||e)}
  });
})();
