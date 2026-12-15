/* Small touches shared by both versions. The page reads fine without any of it. */
(function () {
  var doc = document.documentElement, body = document.body;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var make = function (tag, cls, text) { var e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; body.appendChild(e); return e; };

  // Sections rise in as they scroll into view.
  if (!still && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $('[data-reveal] > *, main section .wrap > *').forEach(function (el) {
      if (el.closest('[data-reveal]') && el.parentElement.getAttribute('data-reveal') === null && !el.matches('.wrap > *')) return;
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return; // already on screen: show it at once
      var sibs = Array.prototype.indexOf.call(el.parentElement.children, el);
      el.style.setProperty('--delay', Math.min(sibs, 6) * 70 + 'ms');
      el.classList.add('rv');
      io.observe(el);
    });
  }

  // Grid lines draw themselves the first time they are seen.
  if (!still && 'IntersectionObserver' in window) {
    var draw = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('on'); draw.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -15% 0px' });
    $('.gridlines').forEach(function (g) { g.classList.add('draw'); draw.observe(g); });
  }

  // Scroll progress line, shrinking header and back-to-top button.
  var bar = make('div', 'progress');
  var up = make('button', 'totop', '↑');
  up.type = 'button'; up.setAttribute('aria-label', 'Back to top');
  up.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); });
  function onScroll() {
    var y = window.scrollY, max = doc.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    body.classList.toggle('scrolled', y > 60);
    up.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Menu: opens, closes on Escape or a tap outside.
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  function setMenu(open) { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target) && !btn.contains(e.target)) setMenu(false); });

  // Copy phone or email, and share an article.
  var toast = make('div', 'toast'); toast.setAttribute('role', 'status'); var timer;
  function say(msg) { toast.textContent = msg; toast.classList.add('show'); clearTimeout(timer); timer = setTimeout(function () { toast.classList.remove('show'); }, 2200); }
  function copy(text, msg) { if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say(msg); }, function () { say(text); }); else say(text); }
  $('[data-copy]').forEach(function (b) { b.addEventListener('click', function () { copy(b.getAttribute('data-copy'), 'Copied'); }); });
  $('[data-share]').forEach(function (b) { b.addEventListener('click', function () {
    if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () {});
    else copy(location.href, 'Link copied');
  }); });

  // Blog: search and topic filter.
  var q = document.getElementById('q'), posts = $('[data-topic-item]');
  if (q) {
    var topic = 'All';
    var run = function () {
      var term = q.value.trim().toLowerCase(), shown = 0;
      posts.forEach(function (p) {
        var ok = (topic === 'All' || p.getAttribute('data-topic-item') === topic) && p.textContent.toLowerCase().indexOf(term) > -1;
        p.hidden = !ok; if (ok) { shown++; p.classList.add('in'); }
      });
      document.getElementById('none').hidden = shown > 0;
    };
    q.addEventListener('input', run);
    $('[data-topic]').forEach(function (c) { c.addEventListener('click', function () {
      topic = c.getAttribute('data-topic');
      $('[data-topic]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
      run();
    }); });
  }

  // Map: the state under the pointer comes forward and is named below.
  $('.usmap').forEach(function (fig) {
    var cap = fig.querySelector('figcaption');
    $('.m-state', fig).forEach(function (a) {
      var enter = function (move) {
        if (move && a.parentNode.lastElementChild !== a) a.parentNode.appendChild(a);
        requestAnimationFrame(function () { a.classList.add('lift'); });
        cap.textContent = a.getAttribute('data-name') + ': view state page';
      };
      var leave = function () { a.classList.remove('lift'); cap.textContent = cap.getAttribute('data-default'); };
      a.addEventListener('pointerenter', function () { enter(true); });
      a.addEventListener('pointerleave', leave);
      a.addEventListener('focus', function () { enter(false); });
      a.addEventListener('blur', leave);
    });
  });

  // Dropdown menus (Services, Resources): the small arrow opens them, for touch and keyboard.
  var dds = $('.dd');
  dds.forEach(function (d) {
    var b = d.querySelector('.dd-b');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !d.classList.contains('open');
      dds.forEach(function (o) { o.classList.remove('open'); o.querySelector('.dd-b').setAttribute('aria-expanded', 'false'); });
      d.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', function (e) { dds.forEach(function (d) { if (!d.contains(e.target)) { d.classList.remove('open'); d.querySelector('.dd-b').setAttribute('aria-expanded', 'false'); } }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dds.forEach(function (d) { d.classList.remove('open'); d.querySelector('.dd-b').setAttribute('aria-expanded', 'false'); }); });

  // Insurance page: choose a state to see only its plans (all states show without this).
  var ins = document.querySelector('[data-ins]');
  if (ins) {
    var rows = $('[data-state]'), pick = function (name) {
      $('[data-st]', ins).forEach(function (o) { o.setAttribute('aria-pressed', String(o.getAttribute('data-st') === name)); });
      rows.forEach(function (r) { r.hidden = name !== 'All' && r.getAttribute('data-state') !== name; });
    };
    $('[data-st]', ins).forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-st')); }); });
    var want = decodeURIComponent((location.hash.match(/^#state-(.+)$/) || [])[1] || ''); if (want) pick(want); else if (ins.getAttribute('data-default')) pick(ins.getAttribute('data-default'));
    $('.plans tbody tr').length;
  }

  // Tabs (conditions on version 5).
  $('[data-tabs]').forEach(function (t) {
    var tabs = $('[data-tab]', t), panels = $('.tabpanel', t);
    tabs.forEach(function (b) { b.addEventListener('click', function () {
      tabs.forEach(function (o) { o.setAttribute('aria-selected', String(o === b)); });
      panels.forEach(function (pn) { pn.hidden = pn.id !== b.getAttribute('data-tab'); });
    }); });
  });
})();
