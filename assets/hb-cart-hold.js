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
  /* the free liner only stays while the cart still holds 4+ bands: otherwise it is removed automatically */
  var cleaning = false;
  function cleanGift() {
    if (cleaning) return;
    cleaning = true;
    var of2 = window.__hbOrigFetch || window.fetch;
    of2('/cart.js', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (cart) {
      var bands = 0, gifts = [];
      cart.items.forEach(function (it) {
        var t = (it.product_title || '').toLowerCase();
        if (it.final_line_price === 0 && t.indexOf('liner') > -1) gifts.push(it);
        else if (t.indexOf('nobounce') > -1) bands += it.quantity;
      });
      if (!gifts.length || bands >= 4) return;
      var updates = {};
      gifts.forEach(function (g) { updates[g.key] = 0; });
      return of2('/cart/update.js', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ updates: updates }) })
        .then(function () { if (window.refreshCartDrawer) return window.refreshCartDrawer(); });
    }).catch(function () {}).then(function () { cleaning = false; });
  }
  /* every successful add to cart restarts the countdown */
  if (window.fetch && !window.__hbHoldFetch) {
    window.__hbHoldFetch = true;
    var of = window.fetch; window.__hbOrigFetch = of;
    window.fetch = function (input) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var p = of.apply(this, arguments);
      if (/\/cart\/(change|update|clear)(\.js)?(\?|$)/.test(url)) p.then(function (r) { if (r && r.ok) setTimeout(cleanGift, 150); }).catch(function () {});
      if (/\/cart\/add(\.js)?(\?|$)/.test(url)) p.then(function (r) { if (r && r.ok) { try { sessionStorage.removeItem(KEY); } catch (e) {} start(); } }).catch(function () {});
      return p;
    };
  }
  document.addEventListener('cart-drawer:render', start);
  document.addEventListener('cart-drawer:open', start);
  document.addEventListener('cart-drawer:update', start);
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
