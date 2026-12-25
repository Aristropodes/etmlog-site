/* =====================================================================
   ETMLOG · Topo da página inicial (PT e ES) · 11/12/2026
   O topo é uma sequência de vídeos que rolam de lado, um após o outro:
     1. Abertura ETMLOG (Brasil + Uruguai + Argentina, slogan) ... 16 s
     2. Vídeo de campanha (Natal 11–25/12; Réveillon 26/12–06/01) .. 30 s
   Cada vídeo toca inteiro; ao terminar, a página desliza para o próximo,
   que começa do início. Assim sucessivamente.
   - slides com data-inicio / data-fim (horário de Brasília) saem sozinhos do ar
   - com um vídeo só (fora das datas), a abertura fica em repetição
   - selo ISO 9001 aparece logo depois que o topo carrega
   ===================================================================== */
(function () {
  'use strict';
  var slider = document.getElementById('heroSlider');
  var badge = document.getElementById('isoBadge');
  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var TEMPO_SEM_VIDEO = 12000;  // slide sem vídeo, ou navegador que não deixa tocar
  var DUR_SLIDE = 820;          // igual a --dur-slide do etmlog-ds.css

  if (badge) setTimeout(function () { badge.classList.add('is-visible'); }, calmo ? 0 : 700);
  if (!slider) return;

  /* ---------- slides com data ---------- */
  var hoje;
  try {
    hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch (e) { hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); }
  [].slice.call(slider.querySelectorAll('.hero-slide[data-inicio]')).forEach(function (s) {
    var ini = s.getAttribute('data-inicio'), fim = s.getAttribute('data-fim') || '9999-12-31';
    if (hoje < ini || hoje > fim) s.parentNode.removeChild(s);
  });

  var slides = [].slice.call(slider.querySelectorAll('.hero-slide'));
  var dots = document.getElementById('heroSliderDots');
  var atual = 0, timer = null, ativo = false, varios = slides.length > 1;

  function videoDe(s) { return s ? s.querySelector('video') : null; }

  /* ---------- vídeos: mudos, botão de som em cada um ---------- */
  slides.forEach(function (s) {
    var v = videoDe(s);
    if (!v) return;
    v.muted = true;
    v.setAttribute('playsinline', '');
    if (!varios) v.loop = true;
    v.addEventListener('ended', function () { if (slides[atual] === s) proximo(); });
    var som = s.querySelector('.topo-video__som');
    if (som) som.addEventListener('click', function () {
      v.muted = !v.muted;
      som.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
      var rot = som.querySelector('span');
      if (rot) rot.textContent = v.muted ? (som.getAttribute('data-ligar') || 'Ativar som') : (som.getAttribute('data-desligar') || 'Silenciar');
      if (v.paused) v.play().catch(function () {});
    });
  });

  function tocar(v, doInicio) {
    if (doInicio) { try { v.currentTime = 0; } catch (e) {} }
    var p = v.play();
    if (p && p.catch) p.catch(function () { agendar(TEMPO_SEM_VIDEO); });
  }
  function pausarOutros() {
    slides.forEach(function (s, k) { var v = videoDe(s); if (v && k !== atual && !v.paused) v.pause(); });
  }
  /* baixa os próximos vídeos enquanto o atual toca */
  function prepararProximos() {
    slides.forEach(function (s, k) {
      var v = videoDe(s);
      if (v && k !== atual && v.preload !== 'auto') { v.preload = 'auto'; try { v.load(); } catch (e) {} }
    });
  }

  /* ---------- pontos ---------- */
  if (dots) {
    dots.innerHTML = '';
    if (!varios) { dots.hidden = true; }
    else {
      dots.hidden = false;
      slides.forEach(function (s, k) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hero-slider__dot' + (k === 0 ? ' is-active' : '');
        b.setAttribute('aria-label', s.getAttribute('aria-label') || ('Slide ' + (k + 1)));
        b.addEventListener('click', function () { ir(k); });
        dots.appendChild(b);
      });
    }
  }
  if (varios) {
    slider.setAttribute('role', 'region');
    slider.setAttribute('aria-roledescription', slider.getAttribute('data-rotulo-carrossel') || 'carrossel');
  }

  /* ---------- troca: o atual sai pela esquerda, o próximo entra pela direita ---------- */
  function semTransicao(el, fn) { el.style.transition = 'none'; fn(); void el.offsetWidth; el.style.transition = ''; }

  function ir(n) {
    n = (n + slides.length) % slides.length;
    if (n === atual) { var v0 = videoDe(slides[n]); if (v0) tocar(v0, true); agendar(); return; }
    var sai = slides[atual], entra = slides[n];
    semTransicao(entra, function () { entra.classList.remove('is-saindo'); });
    sai.classList.remove('is-active');
    sai.classList.add('is-saindo');
    entra.classList.add('is-active');
    sai.setAttribute('aria-hidden', 'true');
    entra.setAttribute('aria-hidden', 'false');
    setTimeout(function () {
      if (!sai.classList.contains('is-active')) semTransicao(sai, function () { sai.classList.remove('is-saindo'); });
    }, DUR_SLIDE + 60);
    atual = n;
    if (dots) [].forEach.call(dots.children, function (b, k) {
      b.classList.toggle('is-active', k === n);
      b.setAttribute('aria-current', k === n ? 'true' : 'false');
    });
    pausarOutros();
    var v = videoDe(entra);
    if (v) {
      try { v.currentTime = 0; } catch (e) {}
      if (!calmo) setTimeout(function () { if (slides[atual] === entra) tocar(v, false); }, DUR_SLIDE * 0.5);
    }
    agendar();
    prepararProximos();
  }
  function proximo() { if (varios) ir(atual + 1); }

  /* rede de segurança: normalmente quem passa o slide é o fim do vídeo ('ended') */
  function agendar(ms) {
    clearTimeout(timer);
    if (!ativo || !varios || calmo || document.hidden) return;
    if (ms == null) {
      var v = videoDe(slides[atual]);
      if (v) {
        var resta = (isFinite(v.duration) && v.duration > 0) ? (v.duration - (v.currentTime || 0)) * 1000 : 34000;
        ms = resta + 2000;
      } else ms = TEMPO_SEM_VIDEO;
    }
    timer = setTimeout(proximo, ms);
  }

  slides.forEach(function (s, k) { s.setAttribute('aria-hidden', k === atual ? 'false' : 'true'); });

  document.addEventListener('visibilitychange', function () {
    var v = videoDe(slides[atual]);
    if (document.hidden) { clearTimeout(timer); if (v) v.pause(); }
    else { if (v && ativo && !calmo) v.play().catch(function () {}); agendar(); }
  });

  /* deslizar no celular */
  var x0 = null;
  slider.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener('touchend', function (e) {
    if (x0 == null || !varios) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) ir(atual + (dx < 0 ? 1 : -1));
  });

  /* começa: o primeiro vídeo toca assim que a página abre */
  ativo = true;
  if (dots) dots.classList.add('is-on');
  var v1 = videoDe(slides[0]);
  if (v1 && !calmo) {
    tocar(v1, false);
    setTimeout(prepararProximos, 2500);
  }
  agendar();
})();
