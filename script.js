/* ==========================================================================
   PORTFÓLIO - Richardson Salgado  |  script.js (JavaScript puro, sem build)
   1. Celular 3D (inclinação com o mouse + balanço automático)
   2. Conversa de WhatsApp animada, em loop
   3. Celular -> botão do WhatsApp ao rolar a página (e de volta)
   4. Link de e-mail com plano B se o app de e-mail não abrir
   ========================================================================== */
(function () {
  'use strict';

  var WA_LINK = 'https://wa.me/5582981018093?text=Oi!%20Vi%20o%20seu%20portf%C3%B3lio%20e%20queria%20saber%20mais.';
  var EMAIL = 'richardson.ufs@gmail.com';
  // A animação foi pedida de propósito, então não é desligada pela opção "reduzir movimento" do sistema.
  var reduceMotion = false;

  var stage = document.getElementById('phone-stage');
  var phone = document.getElementById('phone-3d');
  var chatBody = document.getElementById('chat-body');
  var chatStatus = document.getElementById('chat-status');
  var chatInput = document.getElementById('chat-input');
  var chatInputText = document.getElementById('chat-input-text');
  var chatSend = document.getElementById('chat-send');

  /* ------------------------------------------------------------------
     1. CELULAR 3D
     --rx / --ry (CSS) recebem o ângulo; o CSS aplica o rotateX/rotateY.
     ------------------------------------------------------------------ */
  var pointer = { x: 0, y: 0, active: false };   // -1..1 relativo ao palco
  var tiltRunning = false;

  function onPointerMove(e) {
    var r = stage.getBoundingClientRect();
    pointer.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    pointer.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    pointer.active = true;
  }
  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', function () { pointer.active = false; });

  var curX = 0, curY = 0;

  /* ARRASTAR PARA GIRAR: clique (ou toque) e arraste em cima do celular.
     Ao soltar, ele volta suavemente para o balanço automático. */
  var drag = { on: false, x: 0, y: 0, sx: 0, sy: 0, bx: 0, by: 0 };
  phone.addEventListener('pointerdown', function (e) {
    drag.on = true; drag.sx = e.clientX; drag.sy = e.clientY;
    drag.bx = drag.x = curX; drag.by = drag.y = curY;
    phone.classList.add('is-dragging');
    try { phone.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  phone.addEventListener('pointermove', function (e) {
    if (!drag.on) return;
    drag.y = drag.by + (e.clientX - drag.sx) * 0.6;                                        // arrastar na horizontal gira de lado
    drag.x = Math.max(-40, Math.min(40, drag.bx - (e.clientY - drag.sy) * 0.4));           // na vertical inclina
  });
  function endDrag() {
    if (!drag.on) return;
    drag.on = false;
    phone.classList.remove('is-dragging');
    curY = ((curY + 180) % 360 + 360) % 360 - 180;   // volta pelo menor caminho
  }
  phone.addEventListener('pointerup', endDrag);
  phone.addEventListener('pointercancel', endDrag);
  function tiltLoop(t) {
    if (!tiltRunning) return;
    // balanço automático (quando o mouse não está mexendo) + inclinação pelo mouse
    var idleY = Math.sin(t / 1800) * 14;
    var idleX = Math.cos(t / 2300) * 4;
    var targetY = drag.on ? drag.y : (pointer.active ? pointer.x * 24 : idleY);
    var targetX = drag.on ? drag.x : (pointer.active ? -pointer.y * 14 : idleX);
    var k = drag.on ? 0.25 : 0.06;       // segue o dedo/mouse mais rápido quando está arrastando
    curY += (targetY - curY) * k;        // suaviza o movimento
    curX += (targetX - curX) * k;
    phone.style.setProperty('--ry', curY.toFixed(2) + 'deg');
    phone.style.setProperty('--rx', curX.toFixed(2) + 'deg');
    phone.style.setProperty('--gx', (50 + curY * 2.2).toFixed(1) + '%');
    requestAnimationFrame(tiltLoop);
  }
  function startTilt() {
    if (reduceMotion || tiltRunning) return;
    tiltRunning = true;
    requestAnimationFrame(tiltLoop);
  }
  function stopTilt() { tiltRunning = false; }

  /* ------------------------------------------------------------------
     2. CONVERSA ANIMADA
     "in" = cliente, "out" = você (digita na barra e envia).
     ------------------------------------------------------------------ */
  var CONVERSA = [
    { from: 'in',  text: 'Oi! Vocês ainda estão atendendo hoje?', time: '09:41' },
    { from: 'out', text: 'Oi! 😊 Estamos sim. Quer que eu já reserve um horário pra você?', time: '09:41' },
    { from: 'in',  text: 'Pode ser 15h?', time: '09:42' },
    { from: 'out', text: 'Fechado! Agendei às 15h e te mando um lembrete mais tarde 👍', time: '09:42' }
  ];
  var FINAL_PILL = 'respondido em 4 segundos, sem você fazer nada';

  var runId = 0;            // muda a cada (re)início, cancelando a execução anterior
  var chatRunning = false;
  var chatDone = false;     // true depois que a conversa chegou na cena final

  function sleep(ms, id) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () { id === runId ? resolve() : reject(new Error('cancelado')); }, ms);
    });
  }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html) n.innerHTML = html;
    return n;
  }
  function trimOld() {
    // mantém poucas mensagens no DOM (as de cima já saíram da tela)
    while (chatBody.children.length > 8) chatBody.removeChild(chatBody.firstChild);
  }
  function addMsg(m) {
    var out = m.from === 'out';
    var b = el('div', 'msg ' + (out ? 'msg-out' : 'msg-in'));
    b.appendChild(document.createTextNode(m.text));
    var t = el('span', 'msg-time', m.time + (out ? ' <span class="ticks">✓</span>' : ''));
    b.appendChild(t);
    chatBody.appendChild(b);
    trimOld();
    return b;
  }

  async function playChat(id) {
    chatBody.innerHTML = '';
    chatInput.className = 'chat-input';
    chatInputText.textContent = 'Mensagem';
    chatStatus.textContent = 'online agora';
    chatBody.appendChild(el('div', 'chat-chip', 'HOJE'));
    await sleep(700, id);

    for (var i = 0; i < CONVERSA.length; i++) {
      var m = CONVERSA[i];
      if (m.from === 'in') {
        // cliente "digitando..."
        var typing = el('div', 'msg-typing', '<span></span><span></span><span></span>');
        chatBody.appendChild(typing);
        chatStatus.textContent = 'online agora';
        await sleep(1100, id);
        chatBody.removeChild(typing);
        addMsg(m);
        await sleep(700, id);
      } else {
        // você digita na barra, letra por letra, e envia
        chatStatus.textContent = 'online agora';
        chatInput.className = 'chat-input typing';
        chatInputText.textContent = '';
        for (var c = 0; c < m.text.length; c++) {
          chatInputText.textContent += m.text.charAt(c);
          await sleep(c % 3 === 0 ? 28 : 18, id);
        }
        await sleep(250, id);
        chatSend.classList.add('pop');
        await sleep(180, id);
        chatSend.classList.remove('pop');
        chatInput.className = 'chat-input';
        chatInputText.textContent = 'Mensagem';
        var sent = addMsg(m);
        await sleep(600, id);
        var tick = sent.querySelector('.ticks');
        tick.textContent = '✓✓';
        await sleep(350, id);
        tick.classList.add('read');   // ticks azuis: cliente leu
        await sleep(600, id);
      }
    }
    var pill = el('div', 'chat-pill', FINAL_PILL);
    chatBody.appendChild(pill);
    trimOld();
    return true;
  }

  async function chatLoop() {
    var id = ++runId;
    chatRunning = true;
    try {
      await playChat(id);          // roda UMA vez, até a cena final
      chatDone = true;             // fica parada na cena final enquanto o visitante está no topo
      chatRunning = false;
    } catch (e) { /* cancelado: ignora */ }
  }
  function startChat() { if (!chatRunning && !chatDone) chatLoop(); }
  function stopChat() { runId++; chatRunning = false; }

  /* ------------------------------------------------------------------
     3. CELULAR <-> BOTÃO DO WHATSAPP
     Quando o celular sai da tela por cima, o botão nasce e voa pro canto.
     Quando o celular volta, o botão se desfaz e o celular se remonta.
     ------------------------------------------------------------------ */
  var fab = document.createElement('a');
  fab.className = 'wa-fab';
  fab.href = WA_LINK;
  fab.target = '_blank';
  fab.rel = 'noopener';
  fab.setAttribute('aria-label', 'Falar no WhatsApp');
  fab.innerHTML =
    '<span class="wa-fab-mini"><i></i><i></i><i></i></span>' +
    '<span class="wa-fab-content"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.85 9.85 0 001.599 5.283l-1 3.652 3.891-1.634zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.521-.074-.149-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414z"/></svg><b>WhatsApp</b></span>';
  document.body.appendChild(fab);
  var fabMini = fab.querySelector('.wa-fab-mini');
    var fabContent = fab.querySelector('.wa-fab-content');

  var fabState = 'hidden';   // hidden | shown
  var fabAnims = [];
  var PILL = { width: '148px', height: '48px', borderRadius: '999px' };   // forma final: pílula, igual à imagem de referência

  function cancelFabAnims() { fabAnims.forEach(function (a) { a.cancel(); }); fabAnims = []; }
  function track(a) { fabAnims.push(a); return a; }

  function showFab() {
    if (fabState === 'shown') return;
    fabState = 'shown';
    cancelFabAnims();
    fab.classList.add('is-visible');
    fab.classList.remove('is-idle');
    var dur = 1700;
    var ease = 'cubic-bezier(.22,1,.36,1)';
    // 1) um "celular" escuro nasce no alto da tela, gira, encolhe e vira a pílula verde no canto
    track(fab.animate([
      { width: '120px', height: '230px', borderRadius: '28px', backgroundColor: '#0b141a', opacity: 0,
        transform: 'translate(-30vw,-70vh) rotate(-25deg) scale(1.15)' },
      { width: '120px', height: '230px', borderRadius: '28px', backgroundColor: '#0b141a', opacity: 1, offset: 0.1,
        transform: 'translate(-26vw,-62vh) rotate(-18deg) scale(1.1)' },
      { width: '104px', height: '170px', borderRadius: '34px', backgroundColor: '#075e54', offset: 0.45,
        transform: 'translate(-12vw,-28vh) rotate(200deg) scale(1)' },
      { width: '120px', height: '72px', borderRadius: '40px', backgroundColor: '#1fbe5c', offset: 0.75,
        transform: 'translate(-2vw,-4vh) rotate(350deg) scale(1.08)' },
      { width: PILL.width, height: PILL.height, borderRadius: PILL.borderRadius, backgroundColor: '#22d366', opacity: 1,
        transform: 'translate(0,0) rotate(360deg) scale(1)' }
    ], { duration: dur, easing: ease, fill: 'none' }));
    // 2) mini-celular some aos poucos; ícone + texto aparecem com um pulinho
    track(fabMini.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: dur * 0.75, easing: 'ease-out' }));
    track(fabContent.animate([
      { opacity: 0, transform: 'scale(.3)' },
      { opacity: 0, transform: 'scale(.3)', offset: 0.65 },
      { opacity: 1, transform: 'scale(1.15)', offset: 0.88 },
      { opacity: 1, transform: 'scale(1)' }
    ], { duration: dur, easing: 'ease-out' }));
    // 3) onda de choque verde ao chegar
    var burst = document.createElement('span');
    burst.className = 'wa-fab-ring';
    fab.appendChild(burst);
    var b = burst.animate([{ transform: 'scale(1)', opacity: 0 }, { transform: 'scale(1)', opacity: .8, offset: .8 }, { transform: 'scale(1.5,2.2)', opacity: 0 }],
      { duration: dur + 500, easing: 'ease-out' });
    b.onfinish = function () { burst.remove(); };
    setTimeout(function () { if (fabState === 'shown') fab.classList.add('is-idle'); }, dur);
  }

  function hideFab(animate) {
    if (fabState === 'hidden') return;
    fabState = 'hidden';
    cancelFabAnims();
    fab.classList.remove('is-idle');
    if (!animate) { fab.classList.remove('is-visible'); return; }
    // a pílula vira celular de novo e sobe, sumindo
    var a = track(fab.animate([
      { width: PILL.width, height: PILL.height, borderRadius: PILL.borderRadius, backgroundColor: '#22d366', opacity: 1, transform: 'translate(0,0) rotate(0)' },
      { width: '110px', height: '210px', borderRadius: '28px', backgroundColor: '#0b141a', opacity: 0, transform: 'translate(-24vw,-60vh) rotate(-30deg)' }
    ], { duration: 600, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }));
    track(fabMini.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'forwards' }));
    track(fabContent.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }));
    a.onfinish = function () { if (fabState === 'hidden') { cancelFabAnims(); fab.classList.remove('is-visible'); } };
  }

  function phoneBackOnScreen() {
    if (reduceMotion) return;
    stage.classList.remove('is-assembling');
    void stage.offsetWidth;            // reinicia a animação
    stage.classList.add('is-assembling');
  }

  if ('IntersectionObserver' in window) {
    var first = true;
    var io = new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      if (e.isIntersecting) {
        // celular visível: roda conversa + 3D, e o botão se desfaz
        startTilt(); startChat();
        if (fabState === 'shown') { hideFab(true); setTimeout(phoneBackOnScreen, 200); }
      } else {
        stopTilt(); stopChat();
        chatDone = false;            // saiu do topo: ao voltar, a conversa recomeça do início
        var passouPorCima = e.boundingClientRect.bottom <= 0;
        if (passouPorCima) showFab();
        else hideFab(false);           // celular ainda está abaixo da tela (versão mobile, topo da página)
      }
      first = false;
    }, { threshold: 0 });
    io.observe(stage);
  } else {
    startTilt(); startChat();
    fab.classList.add('is-visible', 'is-idle');
  }

  // pausa tudo se a aba ficar escondida
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { stopChat(); stopTilt(); }
    else {
      var r = stage.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) { startTilt(); startChat(); }
    }
  });

  /* ------------------------------------------------------------------
     4. LINK DE E-MAIL
     O mailto: já abre o app de e-mail padrão. Se nada acontecer (computador
     sem app configurado), mostramos um aviso com "Abrir no Gmail" e "Copiar".
     ------------------------------------------------------------------ */
  var emailLink = document.getElementById('email-link');
  if (emailLink) {
    var subject = 'Contato pelo portfólio';
    var bodyText = 'Olá, Richardson! Vi o seu portfólio e queria conversar.';
    var gmailUrl = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(EMAIL) +
      '&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);

    var toast = document.createElement('div');
    toast.className = 'mail-toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = '<span>O app de e-mail não abriu?</span>' +
      '<a href="' + gmailUrl + '" target="_blank" rel="noopener" data-mail="gmail">Abrir no Gmail</a>' +
      '<button type="button" data-mail="copy">Copiar e-mail</button>' +
      '<button type="button" class="mail-toast-close" data-mail="close" aria-label="Fechar">✕</button>';
    document.body.appendChild(toast);

    var toastTimer = null;
    function closeToast() { toast.classList.remove('show'); }

    emailLink.addEventListener('click', function () {
      var left = false;
      function onLeave() { left = true; }
      window.addEventListener('blur', onLeave, { once: true });
      document.addEventListener('visibilitychange', onLeave, { once: true });
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        window.removeEventListener('blur', onLeave);
        if (!left) {
          toast.classList.add('show');
          setTimeout(closeToast, 12000);
        }
      }, 1200);
    });

    toast.addEventListener('click', function (e) {
      var t = e.target.closest('[data-mail]');
      if (!t) return;
      var k = t.getAttribute('data-mail');
      if (k === 'close') closeToast();
      if (k === 'gmail') closeToast();
      if (k === 'copy') {
        var done = function () { t.textContent = 'Copiado!'; setTimeout(function () { t.textContent = 'Copiar e-mail'; closeToast(); }, 1200); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(EMAIL).then(done, function () { window.prompt('Copie o e-mail:', EMAIL); });
        } else { window.prompt('Copie o e-mail:', EMAIL); }
      }
    });
  }
})();
