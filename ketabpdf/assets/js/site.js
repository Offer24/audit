(function(){
  var b=document.querySelector('.burger'),n=document.querySelector('.nav');
  if(b&&n){b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)})}
  // library filter
  var L=document.getElementById('lib');
  if(L){
    var q=document.getElementById('q'),cards=[].slice.call(L.querySelectorAll('[data-t]')),cnt=document.getElementById('cnt'),empty=document.getElementById('empty');
    var st={cat:'',type:''};
    function norm(s){return s.replace(/[\u064B-\u0652\u0640]/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase()}
    function run(){
      var t=norm(q.value.trim()),n=0;
      cards.forEach(function(c){
        var ok=(!t||norm(c.getAttribute('data-t')).indexOf(t)>-1)&&(!st.cat||c.getAttribute('data-c')===st.cat)&&(!st.type||c.getAttribute('data-k')===st.type);
        c.classList.toggle('hide',!ok);if(ok)n++;
      });
      cnt.textContent=n;empty.classList.toggle('hide',n>0);
    }
    document.querySelectorAll('[data-f]').forEach(function(ch){ch.addEventListener('click',function(){
      var k=ch.getAttribute('data-f'),v=ch.getAttribute('data-v');st[k]=v;
      document.querySelectorAll('[data-f="'+k+'"]').forEach(function(o){o.setAttribute('aria-pressed',o.getAttribute('data-v')===v?'true':'false')});
      run();
    })});
    q.addEventListener('input',run);
    var p=new URLSearchParams(location.search).get('q');if(p){q.value=p}
    run();
  }
  var fq=document.getElementById('formq');
  if(fq){var items=[].slice.call(document.querySelectorAll('[data-t]'));fq.addEventListener('input',function(){var t=fq.value.trim();items.forEach(function(c){c.classList.toggle('hide',!!t&&c.getAttribute('data-t').indexOf(t)<0)})})}
})();
