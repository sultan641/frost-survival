/* Frost Survival redesign motion layer — visual only, no feature changes.
   Fails safe: if this file does not load, all content stays visible. */
(function(){
  "use strict";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) return;
  var sel = ".game,.extra-hub-card,.ai-feature,.tool-card,.card,.panel,.feature,.step,.steps li," +
            ".premium-card,.plan-card,.promo-card,.builder-card,.tenant-hub-card,.tenant-game,.frost-pack,.section-heading";
  var els = Array.prototype.slice.call(document.querySelectorAll(sel));
  if (!els.length) return;
  els.forEach(function(el,i){ el.classList.add("cw-reveal"); el.style.transitionDelay = (Math.min(i%4,3)*70)+"ms"; });
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("cw-in"); io.unobserve(e.target); } });
  },{threshold:.08, rootMargin:"0px 0px -4% 0px"});
  els.forEach(function(el){ io.observe(el); });
  /* safety: never leave anything hidden */
  setTimeout(function(){ els.forEach(function(el){ el.classList.add("cw-in"); }); }, 4000);
})();

document.querySelectorAll('.game-tab').forEach(function(tab){tab.addEventListener('click',function(){document.querySelectorAll('.game-tab').forEach(function(t){t.classList.remove('active')});tab.classList.add('active');var f=tab.dataset.filter;document.querySelectorAll('.game[data-cat]').forEach(function(card){card.classList.toggle('hide',f!=='all'&&card.dataset.cat.indexOf(f)===-1)});});});
