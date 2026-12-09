(function(){
  var root=document.getElementById('create');if(!root)return;
  var base=root.getAttribute('data-base')||'';
  var t=document.getElementById('ttl'),kind=document.getElementById('kind'),nch=document.getElementById('nch'),by=document.getElementById('by'),
      prev=document.getElementById('prev'),st=root.querySelector('.status'),mk=document.getElementById('mk'),gen=document.getElementById('gen');
  var QP=new URLSearchParams(location.search);if(QP.get('title'))t.value=QP.get('title');if(QP.get('kind'))kind.value=QP.get('kind');
  var KINDS={
    guide:{label:'دليل عملي',sub:'دليل عملي مرتب في فصول',ch:['ما المقصود بـ«{T}»؟','لماذا يهمّنا «{T}»؟','الأساسيات التي تحتاج معرفتها','خطوات البدء العملية','أخطاء شائعة وكيف نتجنبها','خطة تطبيق قابلة للتنفيذ','مراجع وقراءات إضافية','أسئلة متكررة'],
      q:['ما أهم ما تريد معرفته عن «{T}»؟','ما الذي تعرفه فعلًا الآن، وما الذي تحتاج إلى التحقق منه؟','ما المصادر الموثوقة التي ستعتمد عليها في هذا الفصل؟']},
    study:{label:'دفتر دراسة',sub:'دفتر دراسة ومراجعة',ch:['الأهداف التعليمية لـ«{T}»','المفاهيم الأساسية','التعريفات والمصطلحات','أمثلة وتطبيقات','أسئلة للمراجعة','ملخص ما تعلمته','خطة المراجعة'],
      q:['ما الفكرة الرئيسية لهذا الجزء من «{T}»؟','ما الذي لم يتضح لك بعد؟','كيف تشرح هذا الجزء بكلماتك لزميل؟']},
    reading:{label:'دفتر قراءة',sub:'دفتر ملاحظات القراءة',ch:['لماذا اخترت قراءة «{T}»؟','توقعاتي قبل القراءة','الأفكار الرئيسية','اقتباسات أود حفظها','ما اتفقت معه وما خالفته','ما سأطبقه عمليًا','حكمي النهائي'],
      q:['ما الفكرة التي استوقفتك في «{T}»؟','ما رقم الصفحة، وما الاقتباس؟','كيف يغيّر هذا سلوكك أو رأيك؟']},
    project:{label:'خطة مشروع',sub:'قالب لتخطيط مشروع',ch:['وصف المشروع «{T}»','الأهداف والنتائج المرجوة','الجمهور أو العميل المستهدف','الخطوات والجدول الزمني','الموارد والميزانية','المخاطر وخطط بديلة','مؤشرات النجاح'],
      q:['ما المطلوب تحديدًا في هذا البند من «{T}»؟','من المسؤول وما الموعد؟','ما الذي قد يعيق التنفيذ؟']}
  };
  function model(){
    var T=(t.value||'').trim()||'عنوان الكتاب',K=KINDS[kind.value]||KINDS.guide,n=Math.max(3,Math.min(8,parseInt(nch.value,10)||5));
    var chs=K.ch.slice(0,n).map(function(c){return c.replace(/\{T\}/g,T)});
    return{T:T,K:K,chs:chs,qs:K.q.map(function(q){return q.replace(/\{T\}/g,T)}),by:(by.value||'').trim()};
  }
  function esc(s){return s.replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
  var INTRO='هذه مسودة منظّمة أُعدّت تلقائيًا من العنوان الذي أدخلته. تحتوي على هيكل الكتاب وفصوله وأسئلة توجيهية ومساحات للكتابة. لا تتضمن معلومات متخصصة عن الموضوع، فهي إطار تملؤه بمحتواك أو بما تجمعه من مصادر موثوقة.';
  function render(){
    var m=model(),h='<h2>'+esc(m.T)+'</h2><p class="badge auto">أُعدّ تلقائيًا · مسودة منظّمة</p><p>'+INTRO+'</p><h3>الفهرس</h3><ol>';
    m.chs.forEach(function(c){h+='<li>'+esc(c)+'</li>'});h+='</ol>';
    m.chs.forEach(function(c,i){h+='<h3>الفصل '+KPDF.ar(i+1)+': '+esc(c)+'</h3><ul>';m.qs.forEach(function(q){h+='<li>'+esc(q)+'</li>'});h+='</ul>'});
    prev.innerHTML=h;
  }
  [t,kind,nch,by].forEach(function(e){e.addEventListener('input',render)});render();
  mk.addEventListener('click',async function(){
    var m=model();st.className='status info';st.textContent='جارٍ إنشاء الكتاب…';
    try{
      var blocks=[{t:'h',text:'الفهرس'}];
      m.chs.forEach(function(c,i){blocks.push({t:'li',text:'الفصل '+KPDF.ar(i+1)+': '+c})});
      blocks.push({t:'pb'},{t:'h',text:'تمهيد'},{t:'p',text:INTRO},{t:'p',text:'طريقة الاستخدام: اقرأ الأسئلة في كل فصل، ثم دوّن إجاباتك في المساحة المخصصة. يمكنك طباعة الملف والكتابة عليه، أو استعماله دليلًا لهيكل مستندك الرقمي.'});
      m.chs.forEach(function(c,i){
        blocks.push({t:'pb'},{t:'h',text:'الفصل '+KPDF.ar(i+1)+': '+c},{t:'h2',text:'أسئلة توجيهية'});
        m.qs.forEach(function(q){blocks.push({t:'li',text:q})});
        blocks.push({t:'h2',text:'ملاحظاتك'},{t:'ruled',n:12});
      });
      var bytes=await KPDF.build({base:base,title:m.T,footerText:'كتاب PDF — أُعدّ تلقائيًا',
        cover:{title:m.T,sub:m.K.sub,note:'مسودة منظّمة أُعدّت تلقائيًا ولا تمثل عملًا لمؤلف'+(m.by?' · إعداد: '+m.by:''),brand:'كتاب PDF'},blocks:blocks});
      var u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=u;a.download='book.pdf';document.body.appendChild(a);a.click();a.remove();
      st.className='status ok';st.textContent='تم إنشاء الكتاب ('+Math.round(bytes.length/1024)+' ك.ب). إن لم يبدأ التنزيل فاضغط الزر مرة أخرى.';
    }catch(e){st.className='status err';st.textContent='تعذّر إنشاء الملف: '+(e&&e.message||e)}
  });
})();
