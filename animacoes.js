/* ==========================================================================
   PORTFÓLIO - Richardson Salgado  |  animacoes.js (JavaScript puro)
   a) revelação suave de baixo pra cima em cada bloco
   b) cards em sequência (stagger)
   c) títulos revelando palavra por palavra
   d) parallax sutil nas manchas de luz do fundo
   e) efeito de digitação do topo ("Você merece ter mais ...")

   Como funciona: um observador (IntersectionObserver) liga a classe "fx-in" quando o bloco
   entra pela parte de baixo da tela e desliga se ele sair por baixo de novo (rolando pra cima
   desfaz suave). O movimento é feito pelo CSS (só opacity/translate), então a rolagem não trava.
   Se o aparelho está com "reduzir movimento" ligado: os blocos só dão um fade curto, sem
   deslizar, sem parallax e sem digitação nos blocos (a palavra do topo e os títulos digitados rodam mesmo assim). O visual continua o mesmo.
   ========================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('fx');

  /* ---- a) + b) blocos que sobem ao entrar na tela (seletor + atraso em sequência, em ms) ---- */
  var GROUPS = [
    { sel: '.cmp-head', stagger: 0 },
    { sel: '.serv .tag', stagger: 0 },
    { sel: '.proc-head', stagger: 0 },
    { sel: '.photo-wrap', stagger: 0 },
    { sel: '.about-text', stagger: 120 },
    { sel: '.faq-head', stagger: 0 },
    { sel: '.faq-item', stagger: 60 },
    { sel: '.rod-in', stagger: 0 }
  ];

  var TYPE_MS = 45;   // velocidade única da digitação (títulos e frases rotativas do topo). Menor = mais rápido
  var CARD_WAIT = 500;   // ms entre a frase "Um site bem desenvolvido..." aparecer e os cards começarem a surgir
  /* direção da rolagem: ao SUBIR nada anima. O que entra na tela subindo aparece já pronto (fx-now); só descendo anima */
  var goingUp = false, lastSY = window.scrollY, jumping = false;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    if (y !== lastSY) { goingUp = !jumping && y < lastSY; lastSY = y; }
  }, { passive: true });
  /* seção empilhada já coberta pela próxima (ex.: página aberta no meio/fim): não digita escondida, já fica pronta */
  var STACK_SEL = ['.cmp', '.serv', '.proc', '.sobre', '.cta'];
  function coveredNow(sec) {
    if (!sec) return false;
    var i = STACK_SEL.filter(function (q) { return document.querySelector(q) === sec; }).length ? STACK_SEL.indexOf('.' + sec.className.split(' ')[0]) : -1;
    if (i < 0) return false;
    var n = document.querySelector(STACK_SEL[i + 1] || '.faq'); if (!n) return false;
    var r = sec.getBoundingClientRect(), nt = n.getBoundingClientRect().top;
    return (r.bottom - nt) / Math.min(window.innerHeight, r.height) > 0.5;
  }
  function now(el, on) { el.classList.toggle('fx-now', !!on); }
  var isMobile = function () { return window.matchMedia('(max-width: 700px)').matches; };   // celular: comportamento anterior (reanima)
  var watched = [];
  GROUPS.forEach(function (g) {
    document.querySelectorAll(g.sel).forEach(function (n, i) {
      if (!g.noMove) n.classList.add('fx-up');
      var pos = (g.sel === '.faq-item' ? Math.min(i, 3) : i);
      if (g.stagger && pos) n.style.transitionDelay = (pos * g.stagger) + 'ms';
      watched.push(n);
    });
  });

  /* ---- interruptor: entrou na tela liga "fx-in"; saiu por baixo desliga ---- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { now(en.target, goingUp); en.target.classList.add('fx-in'); }
        else if (en.boundingClientRect.top > 0 && isMobile()) { en.target.classList.remove('fx-in'); now(en.target, false); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    watched.forEach(function (n) { io.observe(n); });
    /* desktop: só desfaz quando o bloco está TODO abaixo da tela (fora da vista). Descer e subir não apaga nada;
       subir até ele sumir por baixo e descer de novo refaz. Dúvidas fica de fora (uma vez só). */
    var ioReset = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting && en.boundingClientRect.top > 0 && !isMobile() && !en.target.closest('.faq')) { en.target.classList.remove('fx-in'); now(en.target, false); }
      });
    }, { threshold: 0 });
    watched.forEach(function (n) { ioReset.observe(n); });
  } else {
    watched.forEach(function (n) { n.classList.add('fx-in'); });
  }

  /* ---- d) parallax sutil (desligado com "reduzir movimento") ---- */
  if (!reduce) {
    var blobs = [];
    [['.cmp', '', 0.10], ['.serv', 'alt', 0.12], ['.sobre', '', 0.10], ['.faq', 'alt', 0.12]].forEach(function (c) {
      var sec = document.querySelector(c[0]);
      if (!sec) return;
      var b = document.createElement('div');
      b.className = 'fx-blob ' + c[1];
      b.setAttribute('aria-hidden', 'true');
      sec.insertBefore(b, sec.firstChild);
      blobs.push({ sec: sec, el: b, speed: c[2] });
    });
    var ticking = false;
    var parallax = function () {
      ticking = false;
      var vh = window.innerHeight;
      blobs.forEach(function (o) {
        var r = o.sec.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var center = r.top + r.height / 2 - vh / 2;
        o.el.style.transform = 'translate3d(0,' + (center * -o.speed).toFixed(1) + 'px,0)';
      });
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
    }, { passive: true });
    window.addEventListener('resize', parallax);
    window.addEventListener('load', parallax);
    parallax();
  }

  /* ---- f) títulos digitados + cards em sequência + linha do tempo presa à rolagem ----
     Digita letra por letra quando o título entra na tela. Toca uma vez e para.
     Só recomeça se a seção sair totalmente da tela e voltar (ou recarregar a página).
     Depois de digitado: cards surgem em sequência (comparativo e serviços) / linha do tempo
     do processo avança ao descer e recua ao subir. Funciona também com "reduzir movimento"
     (é troca de texto e fade; sem deslizes). */
  function splitChars(h) {
    var label = h.textContent.replace(/\s+/g, ' ').trim();
    h.setAttribute('aria-label', label);
    var chars = [];
    var frag = document.createDocumentFragment();
    function walk(node, parent, grad) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { parent.appendChild(document.createTextNode(' ')); return; }
          var w = document.createElement('span'); w.className = 'tw' + (grad ? ' grad-text' : ''); w.setAttribute('aria-hidden', 'true');
          part.split('').forEach(function (ch) { var c = document.createElement('span'); c.className = 'tc'; c.textContent = ch; w.appendChild(c); chars.push(c); });
          parent.appendChild(w);
        });
      } else if (node.nodeType === 1) {
        var g = grad || node.classList.contains('grad-text');
        Array.prototype.slice.call(node.childNodes).forEach(function (c) { walk(c, parent, g); });
      }
    }
    Array.prototype.slice.call(h.childNodes).forEach(function (k) { walk(k, frag, false); });
    h.textContent = ''; h.appendChild(frag);
    return chars;
  }
  function showChars(chars, n) {
    chars.forEach(function (c, i) { c.classList.toggle('on', i < n); c.classList.toggle('cur', i === n - 1 && n < chars.length); });
  }
  function typeUnit(secSel, cardSel, gap, eager) {
    var sec = document.querySelector(secSel); if (!sec) return null;
    var h = sec.querySelector('.h2'); if (!h) return null;
    var cards = cardSel ? Array.prototype.slice.call(sec.querySelectorAll(cardSel)) : [];
    cards.forEach(function (c) { c.classList.add('fx-up'); });
    var lead = sec.querySelector('.lead'); if (lead) lead.classList.add('fx-up');
    var chars = splitChars(h);
    var u = { state: 'idle', timer: null, sec: sec, cards: cards, onDone: null, onReset: null, ready: false };
    var seen = cards.map(function () { return false; }), shown = cards.map(function () { return false; });
    function show(n) { showChars(chars, n); }
    /* cada card só entra quando está TODO na tela e o título já foi digitado; em sequência (gap ms) */
    function reveal() {
      if (!u.ready) return;
      var k = 0;
      cards.forEach(function (c, i) {
        if (seen[i] && !shown[i]) { shown[i] = true; now(c, goingUp); c.style.setProperty('--dl', goingUp ? '0ms' : (k * gap) + 'ms'); c.classList.add('fx-in'); k++; }
      });
    }
    u.finishNow = function () {   // entrou subindo: aparece pronto, sem animar
      clearTimeout(u.timer); u.state = 'done'; u.ready = true; show(chars.length);
      if (lead) { now(lead, true); lead.classList.add('fx-in'); }
      cards.forEach(function (c, i) { shown[i] = true; now(c, true); c.style.setProperty('--dl', '0ms'); c.classList.add('fx-in'); });
      if (u.onDone) u.onDone(true);
    };
    u.start = function () {
      if (u.state !== 'idle') return;
      if (goingUp || coveredNow(sec)) return u.finishNow();
      u.state = 'typing'; var n = 0;
      (function step() {
        n++; show(n);
        if (n >= chars.length) {
          u.state = 'done'; if (lead) { now(lead, false); lead.classList.add('fx-in'); }
          /* com frase de apoio (lead): os cards esperam um pouquinho depois que ela surge */
          if (lead && cards.length) { u.timer = setTimeout(function () { u.ready = true; reveal(); }, CARD_WAIT); }
          else { u.ready = true; reveal(); }
          if (u.onDone) u.onDone();
          return;
        }
        u.timer = setTimeout(step, TYPE_MS);
      })();
    };
    u.reset = function () {
      if (u.state === 'idle') return;
      clearTimeout(u.timer); u.state = 'idle'; u.ready = false; show(0);
      cards.forEach(function (c, i) { c.classList.remove('fx-in'); now(c, false); shown[i] = false; });
      if (lead) { lead.classList.remove('fx-in'); now(lead, false); }
      if (u.onReset) u.onReset();
    };
    show(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) u.start(); }); },
        { rootMargin: '0px 0px -12% 0px', threshold: 0 }).observe(h);
      /* desktop: refaz só quando a seção sai por baixo e volta; celular: como antes */
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && (isMobile() || e.boundingClientRect.top > 0)) u.reset(); }); },
        { threshold: 0 }).observe(sec);
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen[cards.indexOf(e.target)] = e.isIntersecting && (eager || e.intersectionRatio >= 0.94); });
        reveal();
      }, { threshold: [0, 0.95, 1] });
      cards.forEach(function (c) { cio.observe(c); });
    } else { chars.forEach(function (c) { c.classList.add('on'); }); cards.forEach(function (c) { c.classList.add('fx-in'); }); u.state = 'done'; }
    return u;
  }
  var units = [];
  units.push(typeUnit('.cmp', '.cmp-card', 550, true));
  units.push(typeUnit('.serv', '.svc', 550));
  var proc = typeUnit('.proc', null, 0);
  units.push(proc);

  /* ---- títulos digitados avulsos: Sobre, CTA, Perguntas frequentes (só o título, uma vez) e logo do rodapé ----
     "after": blocos que só entram depois do título digitado. once: nunca refaz (Dúvidas). */
  function typeEl(h, box, opts) {
    if (!h) return null;
    opts = opts || {};
    var ctl = { done: false, cbs: [] };
    var chars = splitChars(h), st = 'idle', timer = null, want = false;
    var after = (opts.after || []).filter(function (a) { return a.el; }).map(function (a) { a.el.classList.add('fx-up'); a.el.style.transitionDelay = (a.d || 0) + 'ms'; a.el.style.setProperty('--dl', (a.d || 0) + 'ms'); return a; });
    function show(n) { showChars(chars, n); }
    function start() {
      if (st !== 'idle') return;
      if (goingUp || coveredNow(box)) { st = 'done'; ctl.done = true; show(chars.length); after.forEach(function (a) { now(a.el, true); a.el.classList.add('fx-in'); }); ctl.cbs.forEach(function (f) { f(); }); return; }
      st = 'typing'; var n = 0;
      (function step() {
        n++; show(n);
        if (n >= chars.length) { st = 'done'; ctl.done = true; after.forEach(function (a) { now(a.el, false); a.el.classList.add('fx-in'); }); ctl.cbs.forEach(function (f) { f(); }); return; }
        timer = setTimeout(step, TYPE_MS);
      })();
    }
    function go() { if (want && (!opts.gate || opts.gate.done)) start(); }
    function reset() {
      want = false;
      if (st === 'idle' || opts.once) return;
      clearTimeout(timer); st = 'idle'; ctl.done = false; show(0);
      after.forEach(function (a) { a.el.classList.remove('fx-in'); now(a.el, false); });
    }
    if (opts.gate) opts.gate.cbs.push(go);
    show(0);
    if (!('IntersectionObserver' in window)) { chars.forEach(function (c) { c.classList.add('on'); }); after.forEach(function (a) { a.el.classList.add('fx-in'); }); ctl.done = true; return ctl; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { want = true; go(); } }); },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 }).observe(h);
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && (isMobile() || e.boundingClientRect.top > 0)) reset(); }); },
      { threshold: 0 }).observe(box || h);
    return ctl;
  }
  typeEl(document.querySelector('.sobre .h2'), document.querySelector('.sobre'),
    { after: [{ el: document.querySelector('.about-text > p:nth-of-type(1)'), d: 0 }, { el: document.querySelector('.about-text > p:nth-of-type(2)'), d: 120 }, { el: document.querySelector('.about-btns .btn'), d: 1100 }] });
  typeEl(document.querySelector('.cta .cta-big'), document.querySelector('.cta'),
    { after: [{ el: document.querySelector('.cta-in p'), d: 0 }, { el: document.querySelector('.cta-in .btn'), d: 900 }] });
  typeEl(document.querySelector('.faq .h2'), null, { once: true });
  typeEl(document.querySelector('.rod-logo'), document.querySelector('.rod'), { after: [{ el: document.querySelector('.rod-brand p'), d: 200 }] });

  /* linha do tempo do processo: depois do título digitado ela se anima sozinha (devagar, passo a passo,
     como pinos que surgem ao longo da linha). Ao subir, recua junto com a rolagem; ao descer de novo, retoma. */
  // (jumping declarado no topo)   // true durante o corte do menu (ignora o salto como se fosse rolagem)
  var stepsEl = document.querySelector('.steps');
  if (stepsEl && proc) {
    var stepEls = Array.prototype.slice.call(stepsEl.querySelectorAll('.step'));
    var TL_MS = 3000;
    var t = 0, armed = false, raf = 0, lastTs = 0, lastY = window.scrollY, playedOnce = false;
    var geometry = function () {
      var r = stepsEl.getBoundingClientRect(), last = stepEls[stepEls.length - 1];
      var vertical = window.matchMedia('(max-width: 1000px)').matches;
      var le = vertical ? r.height - (last.offsetTop + 32) : r.width - (last.offsetLeft + 32);
      stepsEl.style.setProperty('--le', Math.max(0, le).toFixed(1) + 'px');
    };
    var apply = function () {
      stepsEl.style.setProperty('--p', t.toFixed(4));
      var n = stepEls.length, shown = armed || t > 0;
      stepEls.forEach(function (s, i) { s.classList.toggle('on', shown && t >= i / (n - 1) - 0.0005); });
    };
    var loop = function (ts) {
      raf = 0;
      if (armed && proc.state === 'done' && t < 1) {
        t = Math.min(1, t + Math.min(50, ts - lastTs) / TL_MS); apply();
      }
      lastTs = ts;
      if (armed && t < 1) raf = requestAnimationFrame(loop);
    };
    var kick = function () { if (!raf) { lastTs = performance.now(); raf = requestAnimationFrame(loop); } };
    proc.onDone = function (instant) {
      geometry();
      if (instant) { armed = false; t = 1; stepsEl.classList.add('fx-now'); apply(); return; }
      stepsEl.classList.remove('fx-now');
      playedOnce = true; armed = true; t = 0; apply(); kick();
    };
    proc.onReset = function () { armed = false; t = 0; stepsEl.classList.remove('fx-now'); apply(); };
    window.addEventListener('scroll', function () {
      var dy = window.scrollY - lastY; lastY = window.scrollY;
      if (!isMobile() || jumping) return;               // só o celular mantém o recuo preso à rolagem
      if (proc.state !== 'done' || !dy) return;
      var r = stepsEl.getBoundingClientRect();
      if (r.top > window.innerHeight || r.bottom < 0) return;
      if (dy < 0) { armed = false; t = Math.max(0, t + dy / 700); apply(); }
      else if (!armed && t < 1) { armed = true; kick(); }
    }, { passive: true });
    window.addEventListener('resize', geometry);
    window.addEventListener('load', geometry);
    geometry(); apply();
  }

  /* ---- g) transição de "cena": seções empilham (a próxima cobre a anterior, que escurece e recua um pouco),
     e os links do menu fazem um corte suave (fade) em vez de descer a página. Só opacity/transform. ---- */
  (function scenes() {
    var qs = function (s) { return document.querySelector(s); };
    var stack = ['.cmp', '.serv', '.proc', '.sobre', '.cta'].map(qs).filter(Boolean);
    var cab = qs('.cab');
    var mobile = function () { return window.matchMedia('(max-width: 700px)').matches; };
    stack.forEach(function (s) { s.classList.add('stk'); });
    var unitOf = {};
    units.forEach(function (u) { if (u) unitOf[u.sec.className.split(' ')[0]] = u; });
    var covered = {};
    function layout() {
      var vh = window.innerHeight, ch = (cab && !cab.classList.contains('cab-hide')) ? cab.offsetHeight : 0;
      stack.forEach(function (s) { s.style.top = Math.min(ch, vh - s.offsetHeight) + 'px'; });
    }
    var tick = false;
    function scene() {
      tick = false;
      stack.forEach(function (s, i) {
        var n = stack[i + 1] || qs('.faq');
        var r = s.getBoundingClientRect();
        var nt = n.getBoundingClientRect().top;
        var p = Math.max(0, Math.min(1, (r.bottom - nt) / Math.min(window.innerHeight, r.height)));
        if (r.top > window.innerHeight) p = 0;
        s.style.setProperty('--d', (p * 0.8).toFixed(3));
        s.style.transform = (p > 0 && !mobile()) ? 'translate3d(0,' + (-36 * p).toFixed(1) + 'px,0) scale(' + (1 - 0.07 * p).toFixed(4) + ')' : '';
        var key = s.className.split(' ')[0], u = unitOf[key];
        if (u && isMobile()) {
          if (p >= 0.999 && !covered[key]) { covered[key] = true; u.reset(); }
          else if (covered[key] && p < 0.85) { covered[key] = false; u.start(); }
        }
      });
    }
    var req = function () { if (!tick) { tick = true; requestAnimationFrame(scene); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', function () { layout(); req(); });
    window.addEventListener('load', function () { layout(); req(); });
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(function () { layout(); req(); }); stack.forEach(function (s) { ro.observe(s); }); }
    layout(); scene();

    /* menu superior: recolhe ao rolar pra baixo e depois de 2,5 s parado; volta ao rolar pra cima,
       com o mouse no topo (60 px), no topo da página, com Tab ou clicando num link do menu */
    if (cab) {
      var shown = true, idle = 0, cy = window.scrollY, mouseY = 9999;
      var setCab = function (v) { if (v === shown) return; shown = v; cab.classList.toggle('cab-hide', !v); layout(); req(); };
      var arm = function () {
        clearTimeout(idle);
        idle = setTimeout(function () { if (window.scrollY > 80 && mouseY > cab.offsetHeight && !cab.contains(document.activeElement)) setCab(false); }, 2500);
      };
      window.addEventListener('scroll', function () {
        var y = window.scrollY, dy = y - cy; cy = y;
        if (!jumping) { if (y <= 10 || dy < -2) setCab(true); else if (dy > 2 && y > 80) setCab(false); }
        arm();
      }, { passive: true });
      window.addEventListener('mousemove', function (e) { mouseY = e.clientY; if (e.clientY <= 60) { setCab(true); arm(); } }, { passive: true });
      cab.addEventListener('focusin', function () { setCab(true); clearTimeout(idle); });
      cab.addEventListener('focusout', arm);
      document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.cab a')) { setCab(true); arm(); } });
      arm();
    }

    /* links do menu: corte suave com fade (sem rolagem visível) */
    var veil = document.createElement('div'); veil.className = 'scene-veil'; veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);
    var busy = false;
    function naturalTop(sec) {
      var hero = qs('.hero'), y = hero.getBoundingClientRect().top + window.scrollY, n = hero;
      while (n && n !== sec) { y += n.offsetHeight; n = n.nextElementSibling; }
      return y;
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      var tgt = id === 'top' || id === '' ? null : document.getElementById(id);
      if (id !== 'top' && id !== '' && !tgt) return;
      e.preventDefault();
      if (busy) return; busy = true; jumping = true;
      var y = tgt ? Math.max(0, naturalTop(tgt) - (cab ? cab.offsetHeight : 0)) : 0;
      veil.classList.add('on');
      setTimeout(function () {
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, y);
        scene();
        if (history.replaceState) history.replaceState(null, '', '#' + id);
        if (tgt && !reduce) { tgt.classList.remove('scene-in'); void tgt.offsetWidth; tgt.classList.add('scene-in'); }
        lastY = window.scrollY; veil.classList.remove('on');
        setTimeout(function () { busy = false; jumping = false; if (tgt) tgt.classList.remove('scene-in'); }, 700);
      }, reduce ? 160 : 300);
    });
  })();

  /* ---- i) brilho que segue o mouse (só com mouse; fora das Dúvidas) ---- */
  (function glow() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var els = Array.prototype.slice.call(document.querySelectorAll('.cmp-card, .svc, .step-ic, .photo'));
    els.forEach(function (e) { e.classList.add('glow'); });
    var mx = -9999, my = -9999, tick = false, active = false;
    function frame() {
      tick = false;
      els.forEach(function (e) {
        var r = e.getBoundingClientRect();
        var near = active && mx > r.left - 140 && mx < r.right + 140 && my > r.top - 140 && my < r.bottom + 140 && r.bottom > 0 && r.top < window.innerHeight;
        e.style.setProperty('--go', near ? '1' : '0');
        if (near) { e.style.setProperty('--mx', (mx - r.left).toFixed(0) + 'px'); e.style.setProperty('--my', (my - r.top).toFixed(0) + 'px'); }
      });
    }
    var req = function () { if (!tick) { tick = true; requestAnimationFrame(frame); } };
    window.addEventListener('mousemove', function (ev) { mx = ev.clientX; my = ev.clientY; active = true; req(); }, { passive: true });
    window.addEventListener('scroll', req, { passive: true });
    document.addEventListener('mouseleave', function () { active = false; req(); });
  })();

  /* ---- j) rolagem suave com inércia (desktop com mouse; desligada com "reduzir movimento") ---- */
  (function smooth() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var target = window.scrollY, cur = window.scrollY, raf = 0, own = false;
    var max = function () { return document.documentElement.scrollHeight - window.innerHeight; };
    function step() {
      raf = 0;
      var d = target - cur;
      if (Math.abs(d) < 0.4) { cur = target; own = true; window.scrollTo(0, cur); return; }
      cur += d * 0.11; own = true; window.scrollTo(0, cur);
      raf = requestAnimationFrame(step);
    }
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented) return;
      var el = e.target; while (el && el !== document.body) { if (el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el !== document.documentElement) return; el = el.parentElement; }
      e.preventDefault();
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      target = Math.max(0, Math.min(max(), target + dy));
      if (!raf) { cur = window.scrollY; raf = requestAnimationFrame(step); }
    }, { passive: false });
    window.addEventListener('scroll', function () {
      if (own) { own = false; return; }        // veio do nosso próprio scrollTo
      target = cur = window.scrollY;           // teclado, menu, barra: sincroniza
    }, { passive: true });
  })();

  /* ---- e) topo: etiqueta varrida da direita pra esquerda pela bolinha, título digitado e frases em loop ---- */
  var badge = document.querySelector('.hero .badge'), h1 = document.querySelector('.hero .h1');
  var dot = badge && badge.querySelector('i');
  var bt = null;
  if (badge && dot) {
    bt = document.createElement('span'); bt.className = 'bd-t';
    while (dot.nextSibling) bt.appendChild(dot.nextSibling);
    badge.appendChild(bt);
    var W = bt.getBoundingClientRect().width + 9;
    bt.style.clipPath = 'inset(0 0 0 100%)'; dot.style.translate = W + 'px 0';
  }
  var h1chars = h1 ? splitChars(h1) : [];
  showChars(h1chars, 0);
  function sweepBadge(done) {
    if (!bt) return done();
    var t0 = null, dur = 1100;
    var W2 = bt.getBoundingClientRect().width + 9;
    (function f(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3), L = W2 * (1 - e);
      dot.style.translate = L.toFixed(1) + 'px 0';
      bt.style.clipPath = 'inset(0 0 0 ' + Math.max(0, L - 9).toFixed(1) + 'px)';
      if (k < 1) requestAnimationFrame(f); else { bt.style.clipPath = ''; dot.style.translate = ''; done(); }
    })(performance.now());
  }
  function typeH1(done) {
    if (!h1chars.length) return done();
    var n = 0;
    (function step() { n++; showChars(h1chars, n); if (n >= h1chars.length) return done(); setTimeout(step, TYPE_MS); })();
  }
  var el = document.getElementById('type-words');
  if (el) el.textContent = '';
  var tline = document.querySelector('.type-line'), tcaret = tline && tline.querySelector('.type-caret'), pre = null, prechars = [];
  if (tline && tline.firstChild && tline.firstChild.nodeType === 3) {
    pre = document.createElement('span'); tline.insertBefore(pre, tline.firstChild.nextSibling);
    pre.appendChild(tline.firstChild); prechars = splitChars(pre); showChars(prechars, 0);
    if (tcaret) tcaret.style.visibility = 'hidden';
  }
  function typePre(done) {
    if (!prechars.length) return done();
    var n = 0;
    (function step() { n++; showChars(prechars, n); if (n >= prechars.length) return done(); setTimeout(step, TYPE_MS); })();
  }
  function startRotate() {
    if (!el) return;
    var words = (el.getAttribute('data-words') || '').split('|').map(function (w) { return w.trim(); }).filter(Boolean).map(function (w) { return w + '.'; });
    if (!words.length) return;
    var wi = 0, ci = 0, deleting = false;
    var tk = function () {
      var w = words[wi];
      if (!deleting) {
        ci++;
        el.textContent = w.slice(0, ci);
        if (ci >= w.length) { if (words.length < 2) return; deleting = true; return setTimeout(tk, 1700); }
        return setTimeout(tk, TYPE_MS);
      }
      ci--;
      el.textContent = w.slice(0, ci);
      if (ci <= 0) { deleting = false; wi = (wi + 1) % words.length; return setTimeout(tk, 350); }
      setTimeout(tk, 38);
    };
    tk();
  }
  /* sequência do topo (só computador): depois da digitação do texto de cima, surge a frase "Crio sites...",
     depois os botões e depois os 3 itens com ✓. Tempos em ms (HERO_GAP1 = até a frase; HERO_GAP2 = até os botões; HERO_GAP3 = até os itens) */
  var HERO_GAP1 = 700, HERO_GAP2 = 700, HERO_GAP3 = 600;
  var heroSeq = [document.querySelector('.hero .hero-text'), document.querySelector('.hero .hero-btns'), document.querySelector('.hero .hero-checks')].filter(Boolean);
  var heroOn = heroSeq.length === 3 && !isMobile();
  if (heroOn) heroSeq.forEach(function (n) { n.classList.add('hs'); });
  function heroReveal() {
    if (!heroOn) return;
    var gaps = [HERO_GAP1, HERO_GAP2, HERO_GAP3], t = 0;
    heroSeq.forEach(function (n, i) { t += gaps[i]; setTimeout(function () { n.classList.add('hs-in'); }, t); });
  }
  /* roda também com "reduzir movimento" (é troca de texto) */
  setTimeout(function () { sweepBadge(function () { typeH1(function () { typePre(function () { if (tcaret) tcaret.style.visibility = ''; startRotate(); heroReveal(); }); }); }); }, 250);
})();
