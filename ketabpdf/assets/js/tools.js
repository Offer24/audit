(function(){
  var root=document.getElementById('tool');if(!root)return;
  var kind=root.getAttribute('data-tool'),base=root.getAttribute('data-base')||'';
  var K=window.KTool;
  var files=[],st=root.querySelector('.status'),out=root.querySelector('.dl'),list=root.querySelector('.filelist'),inp=root.querySelector('input[type=file]'),drop=root.querySelector('.drop');
  function say(t,c){st.className='status '+c;st.textContent=t}
  function size(n){return n>1048576?(n/1048576).toFixed(1)+' م.ب':Math.max(1,Math.round(n/1024))+' ك.ب'}
  function dl(bytes,name,label){
    var a=document.createElement('a');a.className='btn dark';a.textContent=label||('تنزيل '+name);
    var u=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));a.href=u;a.download=name;out.appendChild(a);
  }
  function read(f){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(new Uint8Array(r.result))};r.onerror=function(){rej(new Error('تعذّر قراءة الملف'))};r.readAsArrayBuffer(f)})}
  var multi=(kind==='merge'||kind==='images');
  function addFiles(fl){
    var arr=[].slice.call(fl);
    arr=arr.filter(function(f){return kind==='images'?/\.(jpe?g|png)$/i.test(f.name):/\.pdf$/i.test(f.name)||f.type==='application/pdf'});
    if(!arr.length){say(kind==='images'?'اختر صور JPG أو PNG فقط.':'اختر ملف PDF فقط.','err');return}
    if(multi)files=files.concat(arr);else files=[arr[0]];
    out.innerHTML='';st.className='status';renderList();
    if(!multi&&kind!=='read'){read(files[0]).then(K.pageCount).then(function(n){var el=document.getElementById('pc');if(el)el.textContent='عدد صفحات الملف: '+n+'.'}).catch(function(e){say(msg(e),'err')})}
    if(kind==='read')openReader(files[0]);
  }
  function renderList(){
    if(!list)return;list.innerHTML='';
    files.forEach(function(f,i){
      var li=document.createElement('li');li.innerHTML='<span class="nm"></span><small></small>';
      li.querySelector('.nm').textContent=f.name;li.querySelector('small').textContent=size(f.size);
      if(multi){[['↑',-1],['↓',1]].forEach(function(d){var b=document.createElement('button');b.type='button';b.className='mini';b.textContent=d[0];b.setAttribute('aria-label',d[1]<0?'نقل لأعلى':'نقل لأسفل');b.onclick=function(){var j=i+d[1];if(j<0||j>=files.length)return;var t=files[i];files[i]=files[j];files[j]=t;renderList()};li.appendChild(b)})}
      var x=document.createElement('button');x.type='button';x.className='mini';x.textContent='حذف';x.onclick=function(){files.splice(i,1);renderList();out.innerHTML=''};li.appendChild(x);list.appendChild(li);
    });
  }
  function msg(e){var m=String(e&&e.message||e);if(/encrypt/i.test(m))return 'الملف محمي بكلمة مرور. أزل الحماية ثم أعد المحاولة.';if(/Failed to parse|No PDF header|Invalid|parse/i.test(m))return 'تعذّر فتح الملف. تأكد أنه ملف PDF سليم.';return m}
  if(drop){
    drop.addEventListener('click',function(){inp.click()});
    ['dragover','dragenter'].forEach(function(ev){drop.addEventListener(ev,function(e){e.preventDefault();drop.classList.add('over')})});
    ['dragleave','drop'].forEach(function(ev){drop.addEventListener(ev,function(e){e.preventDefault();drop.classList.remove('over')})});
    drop.addEventListener('drop',function(e){addFiles(e.dataTransfer.files)});
    inp.addEventListener('change',function(){addFiles(inp.files);inp.value=''});
  }
  function base0(){return files[0]?files[0].name.replace(/\.[^.]+$/,''):'ملف'}
  async function go(fn){
    if(!files.length){say('اختر ملفًا أولًا.','err');return}
    out.innerHTML='';say('جارٍ المعالجة داخل متصفحك…','info');
    try{await fn();}catch(e){say(msg(e),'err')}
  }
  var btn=root.querySelector('[data-run]');
  if(btn)btn.addEventListener('click',function(){
    var v=function(id){var e=document.getElementById(id);return e?e.value:''};
    if(kind==='merge')go(async function(){
      if(files.length<2)throw new Error('اختر ملفين على الأقل.');
      var bufs=[];for(var i=0;i<files.length;i++)bufs.push(await read(files[i]));
      var r=await K.merge(bufs);dl(r,'merged.pdf','تنزيل الملف المدموج');say('تم دمج '+files.length+' ملفات بنجاح.','ok')});
    if(kind==='split')go(async function(){
      var b=await read(files[0]),each=document.getElementById('each').checked;
      var res=await K.split(b,v('ranges'),each);
      res.forEach(function(x,i){var lab=x.pages.length>1?x.pages[0]+'-'+x.pages[x.pages.length-1]:''+x.pages[0];dl(x.bytes,base0()+'-'+lab+'.pdf','تنزيل صفحات '+lab)});
      say('تم إنشاء '+res.length+' ملفات.','ok')});
    if(kind==='extract')go(async function(){var r=await K.extract(await read(files[0]),v('ranges'));dl(r,base0()+'-extract.pdf','تنزيل الصفحات المستخرجة');say('تم استخراج الصفحات.','ok')});
    if(kind==='delete')go(async function(){var r=await K.removePages(await read(files[0]),v('ranges'));dl(r,base0()+'-edited.pdf','تنزيل الملف بعد الحذف');say('تم حذف الصفحات.','ok')});
    if(kind==='rotate')go(async function(){var r=await K.rotate(await read(files[0]),parseInt(v('angle'),10),v('ranges'));dl(r,base0()+'-rotated.pdf','تنزيل الملف بعد التدوير');say('تم تدوير الصفحات.','ok')});
    if(kind==='images')go(async function(){
      var items=[];for(var i=0;i<files.length;i++){items.push({bytes:await read(files[i]),type:/png$/i.test(files[i].name)?'png':'jpg'})}
      var r=await K.imagesToPdf(items);dl(r,'images.pdf','تنزيل ملف PDF');say('تم إنشاء ملف من '+files.length+' صور.','ok')});
  });
  // reader (pdf.js)
  async function openReader(f){
    var host=document.getElementById('pdfview');host.innerHTML='';say('جارٍ فتح الملف…','info');
    try{
      pdfjsLib.GlobalWorkerOptions.workerSrc=base+'assets/vendor/pdf.worker.min.js';
      var data=await read(f),pdf=await pdfjsLib.getDocument({data:data}).promise;
      say('عدد الصفحات: '+pdf.numPages+'. اسحب للأسفل للقراءة.','ok');
      var scale=Math.min(1.6,(host.clientWidth-30)/600*1.2)||1.2;
      for(var p=1;p<=pdf.numPages;p++){
        var pg=await pdf.getPage(p),vp=pg.getViewport({scale:Math.max(scale,1)}),c=document.createElement('canvas');
        c.width=vp.width;c.height=vp.height;host.appendChild(c);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
        if(p===1)host.scrollIntoView({behavior:'smooth',block:'start'});
      }
    }catch(e){say(/Password/i.test(String(e&&e.name))?'الملف محمي بكلمة مرور.':'تعذّر فتح الملف. تأكد أنه PDF سليم.','err')}
  }
  var rd=root.getAttribute('data-src');if(rd){fetch(rd).then(function(r){return r.blob()}).then(function(b){files=[new File([b],'book.pdf')];openReader(files[0])})}
})();
