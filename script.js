/* =========================================================
   SCRAPBOOK CINTA — script.js
   ========================================================= */
(function () {
  'use strict';

  var C = window.CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!window.gsap;
  var body = document.body;
  var nama = C.nama || 'Bila';
  var namaKamu = C.namaKamu || 'Rizki';
  var currentScene = 'sceneEnvelope';
  var openedPages = {};
  var navigating = false;
  var introStarted = false;
  var opened = false;
  var cakeIntroPlayed = false;

  var bgm = $('#bgm');
  var voice = $('#voice');
  var musicTag = $('#musicTag');
  var musicFloat = $('#musicFloat');
  var voiceFile = C.voice && C.voice.file ? String(C.voice.file).trim() : '';
  var musicOn = false;
  var fadeTween = null;
  var vol = { v: 0 };
  var activeSong = -1;

  /* ---------------------------------------------------------
     DATA & TANGGAL
     --------------------------------------------------------- */
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  $$('[data-nama]').forEach(function (el) { el.textContent = nama; });
  $$('[data-nama-kamu]').forEach(function (el) { el.textContent = namaKamu; });
  document.title = 'Scrapbook Cinta — untuk ' + nama;
  var heroEl = $('.hero');
  if (heroEl) heroEl.setAttribute('aria-label', 'Happy Birthday, ' + nama);

  var letterFull = (C.surat || '').replace(/\r\n/g, '\n');
  var letterMsg = $('#letterMsg');
  if (letterMsg) letterMsg.textContent = C.note || 'Ada banyak hal yang ingin aku rayakan bersamamu.';
  var shortNote = $('#shortNote');
  if (shortNote) shortNote.textContent = C.pesanSingkat || '';

  if (C.ultah) {
    $$('[data-usia]').forEach(function (el) { el.textContent = C.ultah.usia || ''; });
    var dBig = $('#dateBig'), dYear = $('#dateYear');
    if (dBig) dBig.textContent = pad2(C.ultah.tanggal) + ' · ' + pad2(C.ultah.bulan);
    if (dYear) dYear.textContent = (C.ultah.tahun || '') + ' · ' + (C.ultah.usia || '') + ' tahun';
    var cakeDate = $('.cake-date b');
    if (cakeDate) cakeDate.textContent = pad2(C.ultah.tanggal) + ' · ' + pad2(C.ultah.bulan) + ' · ' + (C.ultah.tahun || '');
    var bulan = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
    var pmDay = $('#postmarkDay'), pmYear = $('#postmarkYear'), pmFor = $('#postmarkFor');
    if (pmDay) pmDay.textContent = pad2(C.ultah.tanggal) + ' ' + (bulan[(C.ultah.bulan || 1) - 1] || '');
    if (pmYear) pmYear.textContent = C.ultah.tahun || '';
    if (pmFor) pmFor.textContent = 'UNTUK ' + nama.toUpperCase();
  }

  var jadianDate = null;
  if (C.jadian) {
    var jd = new Date(C.jadian + 'T00:00:00');
    if (!isNaN(jd.getTime())) jadianDate = jd;
  }
  if (jadianDate) {
    try {
      var fmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      var sinceEl = $('#sinceLabel');
      if (sinceEl) sinceEl.textContent = 'sejak ' + fmt.format(jadianDate);
    } catch (e) {}
  }

  /* ---------------------------------------------------------
     UTIL
     --------------------------------------------------------- */
  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3800);
  }

  var heartPath = new Path2D();
  heartPath.moveTo(0, -22);
  heartPath.bezierCurveTo(-8, -34, -32, -28, -32, -9);
  heartPath.bezierCurveTo(-32, 10, -10, 26, 0, 36);
  heartPath.bezierCurveTo(10, 26, 32, 10, 32, -9);
  heartPath.bezierCurveTo(32, -28, 8, -34, 0, -22);

  /* ---------------------------------------------------------
     MUSIK (satu audio, tidak terputus antar halaman)
     --------------------------------------------------------- */
  if (bgm) {
    if (C.music) {
      bgm.src = C.music;
      bgm.setAttribute('data-src', C.music);
    }
    bgm.volume = 0;
    bgm.loop = true;
  }

  function setMusicUI(on) {
    musicOn = !!on;
    body.classList.toggle('music-on', musicOn);
    [musicTag, musicFloat].forEach(function (el) {
      if (el) el.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
    });
    var cassette = $('#cassette');
    if (cassette) cassette.classList.toggle('playing', musicOn);
    syncSongIcons();
  }

  function fadeMusic(to, ms) {
    if (!bgm) return;
    to = clamp(to, 0, 1);
    if (!hasGsap) { bgm.volume = to; return; }
    if (fadeTween) fadeTween.kill();
    vol.v = bgm.volume;
    fadeTween = gsap.to(vol, {
      v: to,
      duration: Math.max(0.05, ms / 1000),
      ease: 'sine.out',
      onUpdate: function () { if (bgm) bgm.volume = clamp(vol.v, 0, 1); },
      onComplete: function () { if (bgm) bgm.volume = to; }
    });
  }

  function startMusic() {
    if (!bgm || !bgm.src) { toast('Tambahkan file musik di config.js'); return; }
    if (!bgm.paused) { setMusicUI(true); return; }
    bgm.volume = 0;
    var p = bgm.play();
    if (p && p.then) {
      p.then(function () {
        setMusicUI(true);
        fadeMusic(0.38, 2000);
      }).catch(function () {
        setMusicUI(false);
        toast('Musik belum bisa diputar. Ketuk lagi setelah file tersedia.');
      });
    }
  }

  function toggleMusic() {
    if (!bgm || !bgm.src) { toast('Tambahkan file musik di config.js'); return; }
    if (bgm.paused) startMusic();
    else { bgm.pause(); setMusicUI(false); }
  }

  if (bgm) {
    bgm.addEventListener('play', function () { setMusicUI(true); });
    bgm.addEventListener('pause', function () { setMusicUI(false); });
    bgm.addEventListener('ended', function () { setMusicUI(false); });
    bgm.addEventListener('error', function () {
      setMusicUI(false);
      toast('File audio belum ada di assets/music/.');
    });
  }
  [musicTag, musicFloat].forEach(function (el) {
    if (el) el.addEventListener('click', function (e) { e.stopPropagation(); toggleMusic(); });
  });

  /* ---------------------------------------------------------
     NAVIGASI + TRANSISI KERTAS
     --------------------------------------------------------- */
  function switchScene(id) {
    var next = document.getElementById(id);
    if (!next) return;
    if (currentScene === 'scenePlaylist' && id !== 'scenePlaylist' && specialVideo && !specialVideo.paused) {
      specialVideo.pause();
      try { specialVideo.currentTime = 0; } catch (err) {}
    }
    if (answerOverlay && !answerOverlay.hidden) answerOverlay.hidden = true;
    $$('.scene').forEach(function (s) { s.classList.remove('active'); });
    next.classList.add('active');
    currentScene = id;
    if (id === 'sceneMenu' && window.history && history.replaceState) {
      history.replaceState({ scene: 'sceneMenu' }, '', location.pathname + location.search);
    }
    window.scrollTo(0, 0);
    clearFx();
    body.classList.toggle('on-pages', id !== 'sceneEnvelope');
    if (id === 'sceneMenu') revealFinalIfReady();
    if (id === 'sceneJourney') { startCounter(); }
    if (id === 'sceneMoment') { startLetter(); }
    if (id === 'scenePlaylist') { syncSongs(); }
    if (id === 'sceneForYou') { initVoice(); }
  }

  function isSubScene(id) {
    return id === 'sceneJourney' || id === 'sceneMoment' || id === 'scenePlaylist' || id === 'sceneForYou' || id === 'sceneFinal';
  }
  var pendingPopScene = null;

  function showScene(id) {
    if (!document.getElementById(id)) id = 'sceneMenu';
    if (!hasGsap || reduce) {
      switchScene(id);
      if (pendingPopScene) {
        var p = pendingPopScene;
        pendingPopScene = null;
        showScene(p);
      }
      return;
    }
    navigating = true;
    body.classList.add('locked');
    switchScene(id);
    var next = document.getElementById(id);
    var content = next.querySelector('.page-board, .cake-board, .menu-board, .board, .final-board') || next;
    gsap.fromTo(content, { autoAlpha: 0, y: 14 }, {
      autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out',
      onComplete: function () {
        navigating = false;
        body.classList.remove('locked');
        if (pendingPopScene) {
          var p = pendingPopScene;
          pendingPopScene = null;
          showScene(p);
        }
      }
    });
  }

  function go(id) {
    if (navigating || id === currentScene) return;
    if (id === 'sceneMenu' && isSubScene(currentScene) && window.history && history.state && history.state.scene === currentScene) {
      history.back();
      return;
    }
    if (isSubScene(id) && window.history && history.pushState) {
      history.pushState({ scene: id }, '', location.pathname + location.search);
    }
    showScene(id);
  }

  window.addEventListener('popstate', function (e) {
    var id = (e.state && e.state.scene) || 'sceneMenu';
    if (navigating) { pendingPopScene = id; return; }
    showScene(id);
  });

  $$('[data-back]').forEach(function (btn) {
    btn.addEventListener('click', function () { go('sceneMenu'); });
  });

  /* ---------------------------------------------------------
     MUSIK TAG DI HALAMAN 1 + INTRO
     --------------------------------------------------------- */
  function intro() {
    if (introStarted) return;
    introStarted = true;

    if (!hasGsap || reduce) {
      body.classList.remove('intro');
      if (hasGsap) {
        gsap.set('.seal', { autoAlpha: 1 });
        gsap.set('#openHint', { autoAlpha: 1 });
      }
      setupDraggable();
      return;
    }

    gsap.set('.top-tag', { autoAlpha: 0, x: -70, rotation: -14 });
    gsap.set('.postage-wrap', { autoAlpha: 0, y: -90, scale: 1.3, rotation: 20 });
    gsap.set('.postmark', { autoAlpha: 0, scale: 1.9, rotation: 22 });
    gsap.set('.word-happy', { autoAlpha: 0, y: -110, rotation: -15, scale: 1.06 });
    gsap.set('.word-birthday', { autoAlpha: 0, y: -70, rotation: 12, scale: 0.88 });
    gsap.set('.name-tape', { autoAlpha: 0, scale: 0.35, rotation: 10 });
    gsap.set('.envelope-wrap', { autoAlpha: 0, y: 150, rotation: -11, scale: 0.93 });
    gsap.set('.tape', { autoAlpha: 0, scaleX: 0 });
    gsap.set('.seal', { autoAlpha: 0, scale: 0.65 });
    gsap.set('#openHint', { autoAlpha: 0, scale: 0.6 });
    gsap.set('.psst', { autoAlpha: 0, x: -45, y: 22, rotation: -10 });
    gsap.set('.charm', { autoAlpha: 0, y: -55, scale: 0.35 });
    gsap.set('.table-strip', { autoAlpha: 0, y: 75 });
    gsap.set('.music-tag', { autoAlpha: 0, y: 20, scale: 0.6 });
    gsap.set('.page-stamp', { autoAlpha: 0 });
    gsap.set('.date-ticket', { autoAlpha: 0, y: 28, rotation: 8 });
    gsap.set('.mini-tag', { autoAlpha: 0, y: 18, rotation: -8 });

    body.classList.remove('intro');

    var tl = gsap.timeline({ defaults: { ease: 'back.out(1.8)' } });
    tl.to('.top-tag', { autoAlpha: 1, x: 0, rotation: -3.2, duration: 0.55 }, 0.05)
      .to('.postage-wrap', { autoAlpha: 1, y: 0, scale: 1, rotation: 7, duration: 0.8 }, 0.12)
      .to('.postmark', { autoAlpha: 1, scale: 1, rotation: -15, duration: 0.4, ease: 'power4.out' }, 0.55)
      .to('.word-happy', { autoAlpha: 1, y: 0, rotation: -4, scale: 1, duration: 0.85, ease: 'back.out(2.4)' }, 0.2)
      .to('.word-birthday', { autoAlpha: 1, y: 0, rotation: 2.4, scale: 1, duration: 0.9, ease: 'back.out(2.2)' }, 0.48)
      .to('.name-tape', { autoAlpha: 1, scale: 1, rotation: -3, duration: 0.7 }, 0.85)
      .to('.envelope-wrap', { autoAlpha: 1, y: 0, scale: 1, rotation: -4, duration: 1.15, ease: 'elastic.out(1, .55)' }, 0.38)
      .to('.tape', { autoAlpha: 0.9, scaleX: 1, duration: 0.4, stagger: 0.09, ease: 'power2.out' }, 1.05)
      .to('.seal', { autoAlpha: 1, scale: 1, duration: 0.55, ease: 'back.out(2.8)' }, 1.1)
      .to('#openHint', { autoAlpha: 1, scale: 1, duration: 0.35 }, 1.32)
      .to('.psst', { autoAlpha: 1, x: 0, y: 0, rotation: -4.5, duration: 0.7 }, 1.15)
      .to('.charm', { autoAlpha: 1, y: 0, scale: 1, duration: 0.75, stagger: 0.12 }, 1.2)
      .to('.charm-daisy', { rotation: 12, duration: 0.8 }, 1.32)
      .to('.table-strip', { autoAlpha: 1, y: 0, duration: 0.7 }, 1.25)
      .to('.music-tag', { autoAlpha: 1, y: 0, scale: 1, rotation: -2.4, duration: 0.5 }, 1.55)
      .to('.date-ticket', { autoAlpha: 1, y: 0, rotation: 2.6, duration: 0.55 }, 1.58)
      .to('.mini-tag', { autoAlpha: 1, y: 0, rotation: -2.4, duration: 0.5 }, 1.7)
      .to('.page-stamp', { autoAlpha: 0.45, duration: 0.4 }, 1.6);

    tl.add(function () { startSway(); setupDraggable(); buildBloom(); }, 2.05);
  }

  function startSway() {
    if (!hasGsap || reduce) return;
    [[$('.postage-wrap'), 4.5, 1.2], [$('.top-tag'), 5, 0.9], [$('.psst'), 5.5, 1.4], [$('.music-tag'), 4, 1.2]].forEach(function (item) {
      var el = item[0];
      if (!el) return;
      gsap.to(el, { y: '+=4', rotation: '+=' + item[2], duration: item[1], ease: 'sine.inOut', repeat: -1, yoyo: true, delay: rand(0.2, 1.2) });
    });
  }

  var dragReady = false;
  function setupDraggable() {
    if (dragReady || !window.Draggable) return;
    dragReady = true;
    $$('.charm').forEach(function (el) {
      Draggable.create(el, {
        type: 'x,y',
        bounds: '#board',
        edgeResistance: 0.7,
        onPress: function () { gsap.to(el, { scale: 1.12, zIndex: 45, duration: 0.18 }); },
        onRelease: function () { gsap.to(el, { scale: 1, zIndex: el.id === 'charmTag' ? 41 : 36, duration: 0.55, ease: 'elastic.out(1,.5)' }); }
      });
    });
  }

  /* ---------------------------------------------------------
     BUKA AMPLOP
     --------------------------------------------------------- */
  var envelope = $('#envelope');
  if (envelope) envelope.addEventListener('click', openEnvelope);

  function openEnvelope() {
    if (opened) return;
    opened = true;
    startMusic();
    var hint = $('#openHint');
    if (hint) hint.style.display = 'none';
    if (!hasGsap || reduce) { startBloom(); return; }

    var tl = gsap.timeline();
    tl.to('.seal-crack', { autoAlpha: 1, duration: 0.12 }, 0)
      .to('.seal', { scale: 1.1, duration: 0.18 }, 0)
      .to('.seal-half.left', { x: -27, y: 13, rotation: -22, autoAlpha: 0, duration: 0.42, ease: 'back.in(2)' }, 0.12)
      .to('.seal-half.right', { x: 27, y: 13, rotation: 22, autoAlpha: 0, duration: 0.42, ease: 'back.in(2)' }, 0.12)
      .to('.seal-blob', { autoAlpha: 0, duration: 0.3 }, 0.2)
      .set('#envelopeWrap', { zIndex: 30 }, 0.3)
      .to('.hero', { autoAlpha: 0.16, y: -26, duration: 0.5, ease: 'power2.in' }, 0.32)
      .to('.top-tag', { autoAlpha: 0.5, duration: 0.35 }, 0.32)
      .to('.postage-wrap', { autoAlpha: 0.72, duration: 0.35 }, 0.32)
      .to('.page-stamp', { autoAlpha: 0, duration: 0.3 }, 0.32)
      .to('#envFlap', { rotateX: -168, duration: 0.9, ease: 'power3.inOut', transformOrigin: 'top center' }, 0.28)
      .set('#envFlap', { zIndex: 1 }, 0.58)
      .to('#envelopeWrap', { y: -6, rotation: -2.6, duration: 0.9 }, 0.25)
      .to('#envLetter', { yPercent: -76, rotation: -2.4, scale: 1.02, zIndex: 7, duration: 1, ease: 'back.out(1.35)' }, 0.46)
      .to('.tape-a', { autoAlpha: 0, rotate: -32, duration: 0.35 }, 0.4)
      .to('#charmTag', { y: 62, rotation: 9, duration: 0.6 }, 0.5)
      .to('.psst', { autoAlpha: 0, x: -20, duration: 0.4 }, 0.3)
      .add(function () { startBloom(); }, 1.25);
  }

  /* ---------------------------------------------------------
     LEDAKAN BUNGA -> KUE
     --------------------------------------------------------- */
  var bloom = $('#bloom');
  var bloomField = $('#bloomField');
  var bloomBuilt = false;
  var sceneEnvelope = $('#sceneEnvelope');

  function buildBloom() {
    if (!bloomField || bloomBuilt) return;
    bloomBuilt = true;
    var types = [
      { id: 'fl-rose', vb: '0 0 120 120', w: 34 },
      { id: 'fl-peony', vb: '0 0 140 140', w: 30 },
      { id: 'fl-lily', vb: '0 0 120 120', w: 21 },
      { id: 'fl-daisy', vb: '0 0 100 100', w: 15 }
    ];
    var mobile = window.innerWidth < 760;
    var compact = window.innerWidth < 1200;
    var cols = mobile ? 4 : 5;
    var rows = mobile ? 5 : 6;
    var accents = mobile ? 9 : (compact ? 11 : 14);
    var leaves = mobile ? 6 : (compact ? 7 : 8);
    var scale = clamp(window.innerWidth / 430, 0.95, 1.35);
    var list = [];
    function flowerType() {
      var r = Math.random() * 100, acc = 0;
      for (var i = 0; i < types.length; i++) { acc += types[i].w; if (r <= acc) return types[i]; }
      return types[0];
    }
    for (var row = 0; row < rows; row++) {
      for (var col = 0; col < cols; col++) {
        list.push({ type: flowerType(), x: (col + .5) / cols * 100 + rand(-7, 7), y: (row + .5) / rows * 100 + rand(-4, 4), size: rand(205, 305) * scale, layer: (row + col) % 2 ? 1 : 2, rot: rand(-170, 170) });
      }
    }
    for (var i = 0; i < accents; i++) {
      var blue = Math.random() < .32;
      var at = blue ? { id: 'fl-blue', vb: '0 0 100 100' } : (Math.random() < .5 ? types[2] : types[3]);
      list.push({ type: at, x: rand(-2, 102), y: rand(-2, 102), size: (blue ? rand(54, 88) : rand(94, 150)) * scale, layer: 3, rot: rand(-180, 180), blue: blue });
    }
    for (var j = 0; j < leaves; j++) {
      list.push({ type: { id: 's-leaf', vb: '0 0 100 100' }, x: rand(-2, 102), y: rand(8, 102), size: rand(60, 102) * scale, layer: Math.random() < .4 ? 1 : 3, rot: rand(-160, 160), leaf: true });
    }
    list.sort(function (a, b) { return Math.hypot(a.x - 50, a.y - 50) - Math.hypot(b.x - 50, b.y - 50); });
    var frag = document.createDocumentFragment();
    list.forEach(function (item) {
      var el = document.createElement('span');
      el.className = 'bflower layer-' + item.layer + (item.blue ? ' blue' : '');
      el.style.left = clamp(item.x, -5, 105) + '%';
      el.style.top = clamp(item.y, -6, 106) + '%';
      el.style.setProperty('--s', item.size.toFixed(0) + 'px');
      el.dataset.side = item.x < 50 ? 'left' : 'right';
      el.dataset.rot = item.rot.toFixed(1);
      el.innerHTML = '<svg viewBox="' + item.type.vb + '"><use href="#' + item.type.id + '"/></svg>';
      frag.appendChild(el);
    });
    bloomField.appendChild(frag);
  }

  function startBloom() {
    if (!bloom) { switchScene('sceneCake'); cakeIntro(); return; }
    body.classList.add('locked');
    buildBloom();
    bloom.classList.add('on');
    bloom.style.display = 'block';
    if (!hasGsap || reduce) {
      bloom.classList.remove('on');
      bloom.style.display = 'none';
      body.classList.remove('locked');
      switchScene('sceneCake');
      cakeIntro();
      return;
    }

    var W = window.innerWidth;
    var mobile = W < 760;
    gsap.set(bloom, { autoAlpha: 1 });
    gsap.set('.bflower', { scale: .04, autoAlpha: 0, rotation: function (i, el) { return parseFloat(el.dataset.rot) - 35; } });

    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to('.bflower', {
      autoAlpha: 1, scale: 1,
      rotation: function (i, el) { return parseFloat(el.dataset.rot); },
      duration: mobile ? .72 : .82,
      stagger: { each: mobile ? .006 : .005, from: 'start' }
    }, 0)
      .add(function () {
        sceneEnvelope.classList.remove('active');
        switchScene('sceneCake');
        cakeIntro();
      }, 1.45)
      .to('.bflower', {
        x: function (i, el) { return el.dataset.side === 'left' ? -W * .48 : W * .48; },
        y: function () { return rand(-70, 70); },
        autoAlpha: 0, scale: .9,
        duration: .55, ease: 'power2.in',
        stagger: { each: .0035, from: 'center' }
      }, 1.38)
      .to('.bloom-wash', { autoAlpha: 0, duration: .5, ease: 'power2.inOut' }, 1.45)
      .add(function () {
        bloom.classList.remove('on');
        bloom.style.display = 'none';
        body.classList.remove('locked');
      }, 2.12);
  }

  /* ---------------------------------------------------------
     KUE
     --------------------------------------------------------- */
  var candleBox = $('#cakeCandles');
  var wishCard = $('#wishCard');
  var cakeHint = $('#cakeHint');
  var candlesLeft = 5;

  function buildCandles() {
    if (!candleBox) return;
    for (var i = 1; i <= 5; i++) {
      var b = document.createElement('button');
      b.className = 'candle';
      b.type = 'button';
      b.setAttribute('aria-label', 'Tiup lilin ' + i);
      b.innerHTML = '<span class="flame"></span><span class="candle-hit" aria-hidden="true"></span>';
      b.addEventListener('click', blowCandle);
      candleBox.appendChild(b);
    }
    candlesLeft = 5;
  }

  function blowCandle(e) {
    var c = e.currentTarget;
    if (c.classList.contains('out')) return;
    c.classList.add('out');
    c.setAttribute('aria-label', c.getAttribute('aria-label') + ' (padam)');
    candlesLeft--;
    miniBurst(c, 8);
    if (candlesLeft <= 0) setTimeout(cakeWish, 500);
  }

  function cakeWish() {
    if (!wishCard) return;
    wishCard.classList.add('show');
    if (cakeHint) cakeHint.textContent = 'semua lilin sudah kamu tiup';
    burst(window.innerWidth / 2, window.innerHeight * .45, { count: 70, power: 10, heart: .6, ribbon: .2 });
    startHeartRain(2200);
    if (hasGsap) {
      gsap.fromTo(wishCard, { y: 14, scale: .96, rotation: 4 }, { y: 0, scale: 1, rotation: 1.8, duration: .6, ease: 'back.out(1.6)' });
    }
  }

  function cakeIntro() {
    if (cakeIntroPlayed) return;
    cakeIntroPlayed = true;
    body.classList.add('on-pages');
    if (!hasGsap || reduce) return;
    gsap.timeline({ defaults: { ease: 'back.out(1.6)' } })
      .to('.cake-head', { autoAlpha: 1, y: 0, rotation: -1.6, duration: .7 }, .05)
      .to('.cake', { autoAlpha: 1, y: 0, scale: 1, rotation: -1.2, duration: 1, ease: 'elastic.out(1,.6)' }, .16)
      .to('.cake-bow-top, .cake-cherry-top, .cake-spark', { autoAlpha: 1, duration: .45, stagger: .08 }, .55)
      .to('.cake-date', { autoAlpha: 1, y: 0, rotation: -2.4, duration: .5 }, .75)
      .to('.table-cloth', { autoAlpha: 1, y: 0, duration: .55 }, .7)
      .add(function () { miniBurst($('#cake'), 20); }, .9);
  }

  function setCakeInitial() {
    if (!hasGsap || reduce) return;
    gsap.set('.cake-head', { autoAlpha: 0, y: -20, rotation: -4 });
    gsap.set('.cake', { autoAlpha: 0, y: 55, scale: .9, rotation: -4 });
    gsap.set('.cake-bow-top, .cake-cherry-top, .cake-spark', { autoAlpha: 0 });
    gsap.set('.cake-date', { autoAlpha: 0, y: 20, rotation: -6 });
    gsap.set('.table-cloth', { autoAlpha: 0, y: 30 });
  }

  var cakeNext = $('#cakeNext');
  if (cakeNext) cakeNext.addEventListener('click', function () { burst(window.innerWidth / 2, window.innerHeight * .5, { count: 36, power: 8, heart: .7, ribbon: .2 }); go('sceneMenu'); });

  /* ---------------------------------------------------------
     MENU
     --------------------------------------------------------- */
  $$('.surprise').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (navigating) return;
      var page = btn.getAttribute('data-page');
      if (!page) return;
      openedPages[page] = true;
      btn.classList.add('opened');
      miniBurst(btn, 14);
      var sceneMap = { journey: 'sceneJourney', moment: 'sceneMoment', playlist: 'scenePlaylist', foryou: 'sceneForYou' };
      go(sceneMap[page] || 'sceneMenu');
    });
  });

  function allOpened() {
    return openedPages.journey && openedPages.moment && openedPages.playlist && openedPages.foryou;
  }

  function revealFinalIfReady() {
    if (!allOpened()) return;
    var cta = $('#finalCta');
    var note = $('#menuNote');
    if (cta && cta.hidden) {
      cta.hidden = false;
      if (note) note.textContent = 'keempatnya sudah kamu buka';
      toast('satu hal terakhir sudah terbuka');
      setTimeout(function () {
        try { cta.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        catch (err) { cta.scrollIntoView(); }
      }, 420);
    }
  }

  var toFinal = $('#toFinal');
  if (toFinal) toFinal.addEventListener('click', function () {
    go('sceneFinal');
    burst(window.innerWidth / 2, window.innerHeight * .35, { count: 40, power: 8, heart: .7, ribbon: .2 });
  });

  /* ---------------------------------------------------------
     JOURNEY
     --------------------------------------------------------- */
  var photos = Array.isArray(C.photos) ? C.photos.slice(0, 10) : [];
  var photoPositions = [
    { l: 3, t: 1, r: -6 }, { l: 51, t: 0, r: 5 },
    { l: 4, t: 22, r: 3 }, { l: 44, t: 20, r: -4, wide: true },
    { l: 3, t: 42, r: -3 }, { l: 52, t: 40, r: 4 },
    { l: 22, t: 62, r: 2 }, { l: 52, t: 60, r: -3 },
    { l: 3, t: 82, r: -2, wide: true }, { l: 47, t: 80, r: 3 }
  ];
  var journeyBuilt = false;
  var journeyDrags = [];

  function buildJourney() {
    if (journeyBuilt) return;
    journeyBuilt = true;
    var board = $('#journeyBoard');
    if (!board) return;
    if (!photos.length) photos = [{ file: '', caption: 'foto kita, segera' }];
    photos.forEach(function (p, i) {
      var pos = photoPositions[i % photoPositions.length];
      var card = document.createElement('div');
      card.className = 'jcard' + ((p.wide || pos.wide) ? ' wide' : '');
      card.style.left = pos.l + '%';
      card.style.top = pos.t + '%';
      card.style.transform = 'rotate(' + pos.r + 'deg)';
      card.style.zIndex = 3 + i;
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', 'Balik foto: ' + (p.caption || 'foto'));
      var no = pad2(i + 1);
      card.innerHTML =
        '<div class="jcard-inner">' +
          '<div class="jface jfront">' +
            '<span class="jnum">' + no + '</span>' +
            '<div class="jphoto">' +
              '<img src="' + esc(p.file) + '" alt="' + esc(p.caption || 'Foto kenangan') + '" loading="lazy" style="object-position:' + esc(p.pos || 'center') + '" onerror="this.classList.add(\'is-missing\')">' +
              '<span class="jphoto-ph"><svg viewBox="0 0 100 100"><use href="#s-heart"/></svg>foto kita</span>' +
            '</div>' +
            '<span class="jmini">' + esc(p.label || 'our moment') + '</span>' +
          '</div>' +
          '<div class="jface jback">' +
            '<span class="jkick">moment ' + no + '</span>' +
            '<p class="jcap">' + esc(p.caption || '') + '</p>' +
            '<svg viewBox="0 0 100 100"><use href="#s-star"/></svg>' +
          '</div>' +
        '</div>';
      board.appendChild(card);
      var cardImg = $('img', card);
      if (cardImg) {
        cardImg.addEventListener('load', function () { if (cardImg.naturalWidth > 0) card.classList.add('loaded'); });
        if (cardImg.complete && cardImg.naturalWidth > 0) card.classList.add('loaded');
      }
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(card); } });

      if (window.Draggable) {
        var d = Draggable.create(card, {
          type: 'x,y',
          bounds: board,
          edgeResistance: .8,
          onPress: function () { this.target.style.zIndex = 20; gsap.to(card, { scale: 1.05, duration: .15 }); },
          onRelease: function () { gsap.to(card, { scale: 1, duration: .35, ease: 'back.out(1.6)' }); },
          onClick: function () { flipCard(card); }
        });
        journeyDrags.push(d);
      } else {
        card.addEventListener('click', function () { flipCard(card); });
      }
    });
  }

  function flipCard(card) {
    if (!card) return;
    var isFlipped = card.classList.toggle('flipped');
    card.setAttribute('aria-pressed', isFlipped ? 'true' : 'false');
    if (hasGsap) gsap.fromTo(card, { scale: 1 }, { scale: 1.03, yoyo: true, repeat: 1, duration: .14, ease: 'power1.inOut' });
  }

  var counterStarted = false;
  function startCounter() {
    if (counterStarted) return;
    counterStarted = true;
    updateCounter();
    setInterval(updateCounter, 1000);
  }

  function updateCounter() {
    if (!jadianDate) return;
    var diff = Math.max(0, Date.now() - jadianDate.getTime());
    var total = Math.floor(diff / 1000);
    var d = Math.floor(total / 86400);
    var h = Math.floor((total % 86400) / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var set = function (id, val) { var el = $('#' + id); if (el) el.textContent = val; };
    set('days', d.toLocaleString('id-ID'));
    set('hours', pad2(h));
    set('mins', pad2(m));
    set('secs', pad2(s));
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------------------------------------------------------
     MOMENT — typewriter
     --------------------------------------------------------- */
  var letterPaper = $('#letterPaper');
  var letterText = $('#letterText');
  var letterGhost = $('#letterGhost');
  var skipLetter = $('#skipLetter');
  var letterState = { started: false, done: false, raf: 0, shown: 0 };
  if (letterGhost) letterGhost.textContent = letterFull;

  function startLetter() {
    if (!letterText || !letterFull) return;
    if (letterState.done) {
      letterText.textContent = letterFull;
      letterText.classList.remove('typing');
      if (skipLetter) skipLetter.hidden = true;
      return;
    }
    if (letterState.started) return;
    letterState.started = true;
    letterText.textContent = '';
    letterText.classList.add('typing');
    if (skipLetter) skipLetter.hidden = false;
    if (reduce) { finishLetter(); return; }
    var cps = 68;
    var t0 = performance.now();
    function frame(now) {
      var target = Math.min(letterFull.length, Math.floor(((now - t0) / 1000) * cps));
      if (target !== letterState.shown) {
        letterState.shown = target;
        letterText.textContent = letterFull.slice(0, target);
      }
      if (target < letterFull.length) letterState.raf = requestAnimationFrame(frame);
      else finishLetter();
    }
    letterState.raf = requestAnimationFrame(frame);
  }

  function finishLetter() {
    if (letterState.done) return;
    letterState.done = true;
    cancelAnimationFrame(letterState.raf);
    if (letterText) { letterText.textContent = letterFull; letterText.classList.remove('typing'); }
    if (skipLetter) skipLetter.hidden = true;
  }

  if (skipLetter) skipLetter.addEventListener('click', function (e) { e.stopPropagation(); finishLetter(); });
  if (letterPaper) letterPaper.addEventListener('click', function (e) {
    if (e.target.closest('button')) return;
    if (!letterState.done) finishLetter();
  });

  var momentPhoto = $('#momentPhoto');
  if (momentPhoto && photos[0] && photos[0].file) {
    momentPhoto.src = photos[0].file;
    momentPhoto.style.objectPosition = photos[0].pos || 'center';
  }

  /* ---------------------------------------------------------
     PLAYLIST
     --------------------------------------------------------- */
  var songList = $('#songList');
  var songs = Array.isArray(C.songs) ? C.songs : [];

  function buildSongs() {
    if (!songList) return;
    if (!songs.length) {
      songList.innerHTML = '<li><p class="voice-note">Belum ada lagu di config.js</p></li>';
      return;
    }
    songs.forEach(function (s, i) {
      var li = document.createElement('li');
      li.innerHTML =
        '<button class="song" type="button" data-i="' + i + '">' +
          '<span class="song-play" aria-hidden="true">▶</span>' +
          '<span class="song-meta"><span class="song-title">' + esc(s.judul || 'Tanpa judul') + '</span><span class="song-artist">' + esc(s.penyanyi || '') + '</span></span>' +
          '<span class="song-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<span class="song-dur">' + esc(s.durasi || '') + '</span>' +
        '</button>';
      $('.song', li).addEventListener('click', function () { toggleSong(i); });
      songList.appendChild(li);
    });
  }

  function markSong(i) {
    activeSong = i;
    $$('.song').forEach(function (row, idx) {
      row.classList.toggle('active', idx === i);
      var icon = $('.song-play', row);
      if (icon && idx !== i) icon.textContent = '▶';
    });
    syncSongIcons();
  }

  function syncSongIcons() {
    $$('.song').forEach(function (row, idx) {
      if (idx === activeSong) {
        var icon = $('.song-play', row);
        if (icon) icon.textContent = musicOn && !bgm.paused ? 'II' : '▶';
      }
    });
  }

  function syncSongs() {
    if (!bgm || !songs.length) return;
    var src = bgm.getAttribute('data-src') || '';
    var idx = songs.findIndex(function (s) { return s.file === src; });
    if (idx > -1) markSong(idx);
    var cassette = $('#cassette');
    if (cassette) cassette.classList.toggle('playing', musicOn && !bgm.paused);
  }

  function toggleSong(i) {
    var song = songs[i];
    if (!song || !song.file) { toast('File lagu belum ada di assets/music/.'); return; }
    var isCurrent = bgm && (bgm.getAttribute('data-src') === song.file);
    if (isCurrent && !bgm.paused) { bgm.pause(); setMusicUI(false); return; }
    if (isCurrent && bgm.paused) {
      bgm.play().then(function () { setMusicUI(true); markSong(i); fadeMusic(.38, 700); }).catch(function () { toast('Lagu tidak bisa diputar.'); });
      return;
    }
    var test = new Audio();
    test.preload = 'metadata';
    var settled = false;
    test.addEventListener('loadedmetadata', function () {
      if (settled) return; settled = true;
      if (!bgm) return;
      bgm.pause();
      bgm.loop = false;
      bgm.setAttribute('data-src', song.file);
      bgm.src = song.file;
      bgm.currentTime = 0;
      bgm.volume = 0;
      bgm.play().then(function () {
        setMusicUI(true); markSong(i); fadeMusic(.38, 900);
      }).catch(function () { toast('Lagu tidak bisa diputar.'); });
    });
    test.addEventListener('error', function () {
      if (settled) return; settled = true;
      toast('File lagu belum ada. Taruh MP3-nya di assets/music/.');
    });
    test.src = song.file;
  }

  var specialVideo = $('#specialVideo');
  var videoPh = $('#videoPh');
  var tvScreen = $('.tv-screen');
  var videoCap = $('#videoCap');
  var videoReady = false;
  if (videoCap) videoCap.textContent = (C.video && C.video.caption) || 'a little moving memory';

  if (specialVideo && C.video && C.video.file) {
    specialVideo.src = C.video.file;
    if (C.video.poster) specialVideo.poster = C.video.poster;
    specialVideo.addEventListener('loadedmetadata', function () { videoReady = true; if (tvScreen) tvScreen.classList.add('has-video'); });
    specialVideo.addEventListener('error', function () { videoReady = false; if (tvScreen) tvScreen.classList.remove('has-video'); setVideoCopy(); });
    specialVideo.addEventListener('play', pauseMusicForVideo);
    specialVideo.addEventListener('pause', resumeMusicAfterVideo);
    specialVideo.addEventListener('ended', resumeMusicAfterVideo);
  }
  var musicResumeAfterVideo = false;
  function pauseMusicForVideo() {
    if (bgm && !bgm.paused) {
      musicResumeAfterVideo = true;
      bgm.pause();
    }
  }
  function resumeMusicAfterVideo() {
    if (!musicResumeAfterVideo || !bgm) return;
    musicResumeAfterVideo = false;
    if (!bgm.paused) return;
    bgm.volume = 0;
    var p = bgm.play();
    if (p && p.then) {
      p.then(function () { setMusicUI(true); fadeMusic(.38, 500); }).catch(function () { setMusicUI(false); });
    } else {
      setMusicUI(true);
      fadeMusic(.38, 500);
    }
  }
  function setVideoCopy() {
    if (!videoPh) return;
    var strong = $('strong', videoPh);
    var small = videoPh.querySelector('span:last-child');
    if (strong) strong.textContent = videoReady ? 'video spesial' : 'video kita';
    if (small) small.textContent = videoReady ? '' : 'menyusul, ya.';
  }
  if (videoPh) videoPh.addEventListener('click', function () {
    if (videoReady && specialVideo) specialVideo.play().catch(function () { toast('Video tidak bisa diputar.'); });
    else toast('Video kita menyusul, ya.');
  });

  /* ---------------------------------------------------------
     FOR YOU — alasan + voice
     --------------------------------------------------------- */
  var reasons = Array.isArray(C.reasons) ? C.reasons : [];
  var foundReasons = {};
  var reasonText = $('#reasonText');

  $$('.bq').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var i = Number(btn.getAttribute('data-reason'));
      var text = reasons[i] || 'karena kamu, ya kamu.';
      btn.classList.add('found');
      foundReasons[i] = true;
      if (reasonText) reasonText.textContent = text;
      if (hasGsap) gsap.fromTo('.reason-note', { y: 6, scale: .98 }, { y: 0, scale: 1, duration: .35, ease: 'back.out(1.6)' });
      miniBurst(btn, 12);
      if (Object.keys(foundReasons).length >= Math.min(6, reasons.length || 6)) {
        burst(window.innerWidth / 2, window.innerHeight * .4, { count: 50, power: 8, heart: .7, ribbon: .2 });
        toast('kamu nemuin semuanya. aku sayang kamu, titik.');
      }
    });
  });

  var coupons = Array.isArray(C.coupons) ? C.coupons : [];
  var couponList = $('#couponList');
  var couponsBuilt = false;
  var claimedCoupons = {};

  function buildCoupons() {
    if (!couponList || couponsBuilt) return;
    couponsBuilt = true;
    if (!coupons.length) {
      couponList.innerHTML = '<p class="coupon-empty">Kupon sayang segera hadir.</p>';
      return;
    }
    coupons.forEach(function (c, i) {
      var icon = String(c.icon || 's-heart').replace(/[^a-z0-9-]/gi, '') || 's-heart';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'coupon';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Klaim kupon: ' + (c.title || 'Kupon Sayang'));
      btn.innerHTML =
        '<span class="coupon-stub" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#' + icon + '"/></svg><span>sayang</span></span>' +
        '<span class="coupon-main">' +
          '<span class="coupon-no">kupon ' + pad2(i + 1) + '</span>' +
          '<span class="coupon-name">' + esc(c.title || 'Kupon Sayang') + '</span>' +
          '<span class="coupon-desc">' + esc(c.desc || '') + '</span>' +
        '</span>' +
        '<span class="coupon-stamp" aria-hidden="true">ditukar</span>';
      btn.addEventListener('click', function () { toggleCoupon(btn, i); });
      couponList.appendChild(btn);
    });
  }

  function toggleCoupon(btn, i) {
    var on = btn.classList.toggle('claimed');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    claimedCoupons[i] = on;
    if (on) {
      miniBurst(btn, 12);
      var total = coupons.length;
      var claimed = Object.keys(claimedCoupons).filter(function (k) { return claimedCoupons[k]; }).length;
      if (total && claimed >= total) toast('semua kupon sudah kamu klaim. tinggal tagih ke aku, ya.');
    }
  }

  var voiceBtn = $('#voicePlay');
  var voicePlayer = $('#voicePlayer');
  var voiceLabel = $('#voiceLabel');
  var voiceNote = $('#voiceNote');
  var voiceTime = $('#voiceTime');
  var voiceReady = false;
  var voiceInitialized = false;

  function initVoice() {
    if (voiceInitialized || !voice) return;
    voiceInitialized = true;
    if (!voiceFile) {
      if (voiceBtn) voiceBtn.disabled = true;
      if (voiceNote) voiceNote.textContent = 'pesan suara menyusul, ya.';
      return;
    }
    voice.src = voiceFile;
    if (voiceLabel) voiceLabel.textContent = (C.voice && C.voice.label) || 'pesan suara';
    if (voiceBtn) voiceBtn.disabled = false;
    if (voiceNote) { voiceNote.textContent = 'ketuk play untuk mendengar'; voiceNote.classList.add('ok'); }
    voice.addEventListener('loadedmetadata', function () { voiceReady = true; });
    voice.addEventListener('error', function () { if (voiceNote) voiceNote.textContent = 'file pesan suara tidak ditemukan'; voiceReady = false; });
    voice.addEventListener('timeupdate', function () { if (voiceTime) voiceTime.textContent = formatTime(voice.currentTime); });
    voice.addEventListener('play', function () {
      if (voicePlayer) voicePlayer.classList.add('playing');
      if (voiceBtn) voiceBtn.textContent = 'II';
      if (bgm && !bgm.paused) fadeMusic(.12, 300);
    });
    voice.addEventListener('pause', function () {
      if (voicePlayer) voicePlayer.classList.remove('playing');
      if (voiceBtn) voiceBtn.textContent = '▶';
      if (bgm && !bgm.paused) fadeMusic(.38, 500);
    });
    voice.addEventListener('ended', function () {
      if (voicePlayer) voicePlayer.classList.remove('playing');
      if (voiceBtn) voiceBtn.textContent = '▶';
      if (bgm && !bgm.paused) fadeMusic(.38, 500);
    });
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return Math.floor(sec / 60) + ':' + pad2(sec % 60);
  }

  if (voiceBtn) {
    voiceBtn.addEventListener('click', function () {
      if (!voiceFile) { toast('Belum ada pesan suara di config.js'); return; }
      initVoice();
      if (!voice.src) return;
      if (voice.paused) voice.play().catch(function () { toast('Pesan suara tidak bisa diputar.'); });
      else voice.pause();
    });
  }

  /* ---------------------------------------------------------
     PENUTUP
     --------------------------------------------------------- */
  var answerOverlay = $('#answerOverlay');
  $$('[data-answer]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!answerOverlay) return;
      answerOverlay.hidden = false;
      body.classList.add('locked');
      startHeartRain(3000);
      burst(window.innerWidth / 2, window.innerHeight * .3, { count: 45, power: 9, heart: .8, ribbon: .2 });
    });
  });
  var replay = $('#replay');
  if (replay) replay.addEventListener('click', function () { window.location.reload(); });

  /* ---------------------------------------------------------
     FX — confetti hati & pita
     --------------------------------------------------------- */
  var fx = $('#fx');
  var ctx = fx ? fx.getContext('2d') : null;
  var W = window.innerWidth, H = window.innerHeight, DPR = 1;
  var parts = [];
  var fxRunning = false;
  var fxToken = 0;
  var fxLast = 0;
  var COLORS = ['#D95D7E', '#F49BB4', '#FFDCE7', '#FFE8AE', '#7F93D9', '#FFF9F2', '#C94F74'];

  function sizeFx() {
    if (!fx || !ctx) return;
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, W >= 1000 ? 1.5 : 2);
    fx.width = Math.floor(W * DPR); fx.height = Math.floor(H * DPR);
    fx.style.width = W + 'px'; fx.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  if (fx) { sizeFx(); window.addEventListener('resize', sizeFx); }

  function burst(x, y, opts) {
    if (!ctx || reduce) return;
    opts = opts || {};
    var count = Math.min(opts.count || 50, 180 - parts.length);
    if (count <= 0) return;
    var heart = opts.heart != null ? opts.heart : .5;
    var ribbon = opts.ribbon != null ? opts.ribbon : .2;
    for (var i = 0; i < count; i++) {
      var ang = opts.angle != null ? opts.angle + rand(-.5, .5) : rand(0, Math.PI * 2);
      var p = (opts.power || 8) * rand(.35, 1.05);
      var r = Math.random();
      var shape = r < heart ? 'heart' : r < heart + ribbon ? 'ribbon' : (r < heart + ribbon + .2 ? 'petal' : 'dot');
      parts.push({
        x: x, y: y, vx: Math.cos(ang) * p, vy: Math.sin(ang) * p - rand(0, 3),
        g: .2, rot: rand(0, Math.PI * 2), vr: rand(-.2, .2),
        size: rand(5, 13), color: opts.color || COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: shape, life: 1, decay: rand(.006, .012), sway: rand(0, 6), swaySpeed: rand(0, .04)
      });
    }
    startFx();
  }

  function startHeartRain(ms) {
    if (!ctx || reduce) return;
    var token = ++fxToken;
    var end = performance.now() + ms;
    function spawn() {
      if (token !== fxToken || performance.now() > end) return;
      for (var i = 0; i < 2; i++) {
        if (parts.length > 150) break;
        parts.push({
          x: rand(0, W), y: -20, vx: rand(-.4, .4), vy: rand(1.2, 2.8), g: .004,
          rot: rand(-.4, .4), vr: rand(-.02, .02), size: rand(6, 15),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          shape: Math.random() < .82 ? 'heart' : 'petal', life: 1, decay: .0022,
          sway: rand(0, 6), swaySpeed: rand(.02, .05)
        });
      }
      setTimeout(spawn, 110);
    }
    spawn(); startFx();
  }

  function miniBurst(el, n) {
    if (!el) return;
    var r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, { count: n || 8, power: 4, heart: .7, ribbon: .1 });
  }

  function startFx() { if (!fxRunning && ctx) { fxRunning = true; fxLast = 0; requestAnimationFrame(frameFx); } }

  function clearFx() {
    fxToken++;
    parts = [];
    if (ctx) ctx.clearRect(0, 0, W, H);
  }

  function frameFx(now) {
    if (!ctx) { fxRunning = false; return; }
    var dt = fxLast ? clamp((now - fxLast) / 16.667, .2, 3) : 1;
    fxLast = now;
    ctx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      p.sway += p.swaySpeed * dt; p.x += Math.sin(p.sway) * .6 * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0 || p.y > H + 50 || p.x < -60 || p.x > W + 60) { parts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = clamp(p.life, 0, 1);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'heart') { ctx.scale(p.size / 36, p.size / 36); ctx.fill(heartPath); }
      else if (p.shape === 'ribbon') { ctx.fillRect(-p.size * .5, -p.size * .18, p.size, p.size * .36); }
      else if (p.shape === 'petal') { ctx.beginPath(); ctx.ellipse(0, 0, p.size * .4, p.size * .7, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(0, 0, p.size * .35, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(frameFx);
    else { fxRunning = false; ctx.clearRect(0, 0, W, H); }
  }

  /* ---------------------------------------------------------
     MOUNT
     --------------------------------------------------------- */
  if (window.history && history.replaceState) history.replaceState({ scene: currentScene }, '', location.pathname + location.search);
  buildCandles();
  setCakeInitial();
  setTimeout(buildBloom, 800);
  buildJourney();
  buildSongs();
  buildCoupons();
  initVoice();
  startCounter();
  setVideoCopy();
  if (bgm && !bgm.src) setMusicUI(false);

  window.addEventListener('load', function () {
    if (photos) photos.forEach(function (p) { if (p && p.file) { var im = new Image(); im.onerror = function () {}; im.src = p.file; } });
  });

  function boot() { intro(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot);
  else boot();
  setTimeout(boot, 1100);
  setTimeout(function () { if (body.classList.contains('intro')) body.classList.remove('intro'); }, 1800);

  // fallback tanpa GSAP: halaman 1 tetap terlihat
  if (!hasGsap) {
    body.classList.remove('intro');
    $$('.scene').forEach(function (s) { s.classList.remove('active'); });
    var env = $('#sceneEnvelope'); if (env) env.classList.add('active');
  }

  /* PWA: simpan halaman agar bisa dibuka lagi tanpa internet. */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
