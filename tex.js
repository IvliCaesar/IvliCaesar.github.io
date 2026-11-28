/* Typeset \( \) and \[ \] with KaTeX, also in text written by the interactive figures. */
(function () {
  'use strict';
  var OPT = { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false, ignoredClasses: ['katex'] };
  function render(el) { if (window.renderMathInElement && el) { window.renderMathInElement(el, OPT); } }
  function hasTex(el) { var t = el.textContent || ''; return t.indexOf('\\(') >= 0 || t.indexOf('\\[') >= 0; }
  function init() {
    if (!window.renderMathInElement) { setTimeout(init, 150); return; }
    render(document.body);
    var pending = [], queued = false;
    var mo = new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        var t = m.target.nodeType === 1 ? m.target : m.target.parentNode;
        if (t && !(t.closest && t.closest('.katex')) && pending.indexOf(t) < 0) { pending.push(t); }
      });
      if (!queued) {
        queued = true;
        requestAnimationFrame(function () { queued = false; var list = pending; pending = []; list.forEach(function (el) { if (hasTex(el)) { render(el); } }); });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'complete') { init(); } else { window.addEventListener('load', init); }
})();
