/* =====================================================================
   ETMLOG · Topo da página inicial (PT e ES) · 11/12/2026
   - slogan entra depois da abertura do mapa (ou direto, nas visitas seguintes)
   - selo ISO 9001 aparece quando o slogan termina de entrar
   - carrossel: slogan e vídeo de campanha rolam de lado, um após o outro
       slogan ........ 9 s
       vídeo ......... roda inteiro (30 s) e volta para o slogan
   - slides com data-inicio / data-fim (horário de Brasília) saem sozinhos do ar
   ===================================================================== */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var slider = document.getElementById('heroSlider');
  var stage = document.getElementById('heroStage');
  var badge = document.getElementById('isoBadge');
  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var TEMPO_SLOGAN = 9000;      // slogan na tela antes de passar para o vídeo
  var TEMPO_SEM_VIDEO = 12000;  // se o navegador não tocar o vídeo, ele fica este tempo
  var SAIDA_INTRO = 1500;       // do fim da abertura até o slogan estar inteiro na tela
  var DUR_SLIDE = 820;          // igual a --dur-slide do etmlog-ds.css

  /* quando o slogan estiver inteiro na tela, chama fn (uma vez) */
  function quandoSloganPronto(fn) {
    if (!stage) { setTimeout(fn, 400); return; }
    if (!raiz.classList.contains('intro-pending')) {
      stage.classList.add('is-done');               // visitas seguintes: slogan entra direto
      setTimeout(fn, calmo ? 0 : SAIDA_INTRO);
      return;
    }
    if (stage.classList.contains('is-done')) { setTimeout(fn, SAIDA_INTRO); return; }
    var mo = new MutationObserver(function () {
      if (stage.classList.contains('is-done')) { mo.disconnect(); setTimeout(fn, SAIDA_INTRO); }
    });
    mo.observe(stage, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- selo ISO ---------- */
  if (badge) quandoSloganPronto(function () { badge.classList.add('is-visible'); });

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
  if (slides.length < 2) { if (dots) dots.hidden = true; return; }

  slider.setAttribute('role', 'region');
  slider.setAttribute('aria-roledescription', slider.getAttribute('data-rotulo-carrossel') || 'carrossel');

  var atual = 0, timer = null, mouseDentro = false, preparado = false, ativo = false;

  /* ---------- pontos ---------- */
  if (dots) {
    dots.innerHTML = '';
    dots.hidden = false;                          // ocupa o espaço desde o início (sem pulo de layout)
    slides.forEach(function (s, k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hero-slider__dot' + (k === 0 ? ' is-active' : '');
      b.setAttribute('aria-label', s.getAttribute('aria-label') || ('Slide ' + (k + 1)));
      b.addEventListener('click', function () { ir(k); });
      dots.appendChild(b);
    });
  }

  function videoDe(s) { return s ? s.querySelector('video') : null; }

  /* ---------- vídeo ---------- */
  function prepararVideos() {
    if (preparado) return;
    preparado = true;
    slides.forEach(function (s) {
      var v = videoDe(s);
      if (v && v.preload !== 'auto') { v.preload = 'auto'; try { v.load(); } catch (e) {} }
    });
  }
  function tocar(v) {
    try { v.currentTime = 0; } catch (e) {}
    var p = v.play();
    if (p && p.catch) p.catch(function () { agendar(TEMPO_SEM_VIDEO); });
  }
  function pausarOutros() {
    slides.forEach(function (s, k) { var v = videoDe(s); if (v && k !== atual && !v.paused) v.pause(); });
  }
  slides.forEach(function (s) {
    var v = videoDe(s);
    if (!v) return;
    v.muted = true;
    v.addEventListener('ended', function () { if (slides[atual] === s) proximo(); });
    var som = s.querySelector('.natal-video__som');
    if (som) som.addEventListener('click', function () {
      v.muted = !v.muted;
      som.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
      var rot = som.querySelector('span');
      if (rot) rot.textContent = v.muted ? (som.getAttribute('data-ligar') || 'Ativar som') : (som.getAttribute('data-desligar') || 'Silenciar');
      if (v.paused) v.play().catch(function () {});
    });
  });

  /* ---------- troca de slide: o atual sai pela esquerda, o próximo entra pela direita ---------- */
  function semTransicao(el, fn) { el.style.transition = 'none'; fn(); void el.offsetWidth; el.style.transition = ''; }

  function ir(n) {
    n = (n + slides.length) % slides.length;
    if (n === atual) { agendar(); return; }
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
    if (v) { prepararVideos(); setTimeout(function () { if (slides[atual] === entra) tocar(v); }, calmo ? 0 : DUR_SLIDE * 0.6); }
    agendar();
  }
  function proximo() { ir(atual + 1); }

  /* quanto tempo o slide atual fica na tela */
  function agendar(ms) {
    clearTimeout(timer);
    if (!ativo || calmo || document.hidden) return;
    var s = slides[atual], v = videoDe(s);
    if (ms == null) {
      if (v) {
        // o vídeo passa sozinho no 'ended'; aqui fica só uma rede de segurança
        var resta = (isFinite(v.duration) && v.duration > 0) ? (v.duration - (v.currentTime || 0)) * 1000 : 32000;
        ms = resta + 1500;
      } else {
        if (mouseDentro) return;            // lendo o slogan: espera o mouse sair
        ms = TEMPO_SLOGAN;
        // começa a baixar o vídeo enquanto o slogan está na tela
        setTimeout(prepararVideos, Math.max(0, ms - 5000));
      }
    }
    timer = setTimeout(proximo, ms);
  }

  slides.forEach(function (s, k) { s.setAttribute('aria-hidden', k === atual ? 'false' : 'true'); });

  slider.addEventListener('mouseenter', function () { mouseDentro = true; if (!videoDe(slides[atual])) clearTimeout(timer); });
  slider.addEventListener('mouseleave', function () { mouseDentro = false; if (!videoDe(slides[atual])) agendar(); });

  document.addEventListener('visibilitychange', function () {
    var v = videoDe(slides[atual]);
    if (document.hidden) { clearTimeout(timer); if (v) v.pause(); }
    else { if (v && ativo) v.play().catch(function () {}); agendar(); }
  });

  /* deslizar no celular */
  var x0 = null;
  slider.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener('touchend', function (e) {
    if (x0 == null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50 && ativo) ir(atual + (dx < 0 ? 1 : -1));
  });

  /* começa depois que o slogan entrou (a abertura do mapa nunca é interrompida) */
  quandoSloganPronto(function () {
    ativo = true;
    if (dots) dots.classList.add('is-on');
    agendar();
  });
})();
