
(function(){
 var btn=document.getElementById('lang');
 var root=document.documentElement;
 function apply(lang){
  var en = lang==='en';
  root.lang = en?'en':'ar';
  root.dir = en?'ltr':'rtl';
  document.querySelectorAll('[data-en]').forEach(function(el){
    if(!el.hasAttribute('data-ar')) el.setAttribute('data-ar', el.innerHTML);
    el.innerHTML = en ? el.getAttribute('data-en') : el.getAttribute('data-ar');
  });
  if(btn) btn.textContent = en ? 'العربية' : 'English';
  try{ localStorage.setItem('pf-lang', lang); }catch(e){}
 }
 if(btn) btn.addEventListener('click', function(){ apply(root.lang==='en'?'ar':'en'); });
 var q=null; try{ q=new URLSearchParams(location.search).get('lang'); }catch(e){}
 var saved=q || null; try{ if(!saved) saved=localStorage.getItem('pf-lang'); }catch(e){}
 if(saved==='en') apply('en');
})();
