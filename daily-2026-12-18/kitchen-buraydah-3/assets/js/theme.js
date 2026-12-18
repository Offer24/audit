var DEMO_MSG = 'نسخة تجريبية: الطلب والتواصل معطّلان في هذه المعاينة العامة. Demo preview: ordering and contact are disabled.';
var WA = '';
/* DEMO_GUARD */(function(){var _o=window.open;window.open=function(u){if(u&&String(u).indexOf('https://wa.me')===0){alert(DEMO_MSG);return null;}return _o.apply(window,arguments);};})();
(function(){
var K="cart14";
function rd(){try{return JSON.parse(localStorage.getItem(K)||"[]")}catch(e){return[]}}
function wr(a){localStorage.setItem(K,JSON.stringify(a));paint()}
function paint(){var a=rd(),n=a.reduce(function(s,x){return s+(x.q||1)},0);
 var b=document.getElementById("cart-count"); if(b)b.textContent=n;
 var l=document.getElementById("cart-list");
 if(l){l.innerHTML=a.length?a.map(function(x){return "<li><span>"+x.n+"</span><button class=\\"ci-qty\\" data-rm=\\""+x.n+"\\">حذف</button></li>"}).join(""):"<li>القائمة فاضية</li>"}}
document.addEventListener("click",function(e){
 var t=e.target;
 var addc=["add","r4-add","r5-add","r6-add","r7-add","r8-add"];
 for(var i=0;i<addc.length;i++){ if(t.classList.contains(addc[i])){ e.preventDefault();
  var el=t.closest("[data-name]"); var n=el?el.getAttribute("data-name"):"بند";
  var a=rd(); var f=a.filter(function(x){return x.n===n})[0];
  if(f)f.q=(f.q||1)+1; else a.push({n:n,q:1}); wr(a); return; } }
 if(t.getAttribute&&t.getAttribute("data-rm")){ wr(rd().filter(function(x){return x.n!==t.getAttribute("data-rm")})); return; }
 var bg=document.getElementById("burger"); if(bg&&(t===bg||bg.contains(t))){ document.body.classList.toggle("nav-open"); }
 var ct=document.getElementById("cart-toggle"); if(ct&&(t===ct||ct.contains(t))){ var p=document.getElementById("cart-panel"); if(p)p.hidden=!p.hidden; }
 var sd=document.getElementById("cart-send"); if(sd&&(t===sd||sd.contains(t))){
  var a3=rd(); if(!a3.length){ alert("أضف بند أول"); return; }
  var msg="مرحبا، عايز أستفسر عن: "+a3.map(function(x){return x.n+(x.q>1?" ×"+x.q:"")}).join("، ");
  window.open("https://wa.me/966557878404?text="+encodeURIComponent(msg),"blank"); }
});
document.addEventListener("DOMContentLoaded",paint);
})();