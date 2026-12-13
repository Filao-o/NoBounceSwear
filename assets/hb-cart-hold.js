/* HB cart drawer: "size is saved" countdown. The end time lives in sessionStorage so it keeps running between openings. */
(function () {
  var KEY = 'hb-hold-end', timer = null;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var els = document.querySelectorAll('[data-hb-hold]');
    if (!els.length) { clearInterval(timer); timer = null; return; }
    els.forEach(function (el) {
      var mins = parseFloat(el.getAttribute('data-minutes')) || 5, end = parseInt(sessionStorage.getItem(KEY), 10);
      if (!end) { end = Date.now() + mins * 60000; sessionStorage.setItem(KEY, String(end)); }
      var left = Math.max(0, Math.round((end - Date.now()) / 1000));
      el.querySelector('[data-hb-hold-time]').textContent = pad(Math.floor(left / 60)) + ':' + pad(left % 60);
      el.setAttribute('data-state', left > 0 ? 'on' : 'off');
    });
  }
  function start() { tick(); if (!timer) timer = setInterval(tick, 1000); }
  document.addEventListener('cart-drawer:render', start);
  document.addEventListener('cart-drawer:open', start);
  document.addEventListener('cart-drawer:update', start);
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
