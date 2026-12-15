/* =========================================================
   qr.js — QR bentuk hati, dirender modul-per-modul (tajam).
   Error correction: H. Dekorasi berada di luar area data + quiet zone.
   ========================================================= */
(function () {
  'use strict';

  var SIZE = 2000;
  var MARGIN = 4;              // quiet zone (modul)
  var QR_SIDE = SIZE * 0.545;  // sisi persegi QR sebelum diputar
  var CX = SIZE * 0.5;
  var CY = SIZE * 0.54;
  var U = QR_SIDE * 0.38;      // pusat cuping
  var R = QR_SIDE * 0.305;     // radius cuping

  var THEMES = {
    light: { bg: '#FFF9F2', fg: '#A83C60', name: 'qr-hati-rose-cream' },
    dark:  { bg: '#3A1022', fg: '#FFC2D4', name: 'qr-hati-babypink-plum' }
  };

  var $ = function (s) { return document.querySelector(s); };
  var lightCanvas = $('#qrLight');
  var darkCanvas = $('#qrDark');
  var input = $('#url');
  var toastEl = $('#toast');
  var latestUrl = '';

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 3500);
  }

  function makeModel(text) {
    if (typeof window.qrcode !== 'function') {
      throw new Error('Library QR belum termuat.');
    }
    var qr = window.qrcode(0, 'H'); // 0 = pilih versi otomatis, EC H
    qr.addData(text);
    qr.make();
    return qr;
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHeartQR(canvas, url, theme) {
    var qr = makeModel(url);
    var count = qr.getModuleCount();
    var total = count + MARGIN * 2;
    var m = QR_SIDE / total;
    var ctx = canvas.getContext('2d');

    canvas.width = SIZE;
    canvas.height = SIZE;

    /* latar */
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, SIZE, SIZE);

    /* --- QR asli, diputar 45° --- */
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = theme.fg;

    var origin = -(total / 2) * m;
    var pad = 0.28; // sedikit overlap agar tidak ada celah antar modul
    for (var row = 0; row < count; row++) {
      for (var col = 0; col < count; col++) {
        if (qr.isDark(row, col)) {
          ctx.fillRect(
            origin + (col + MARGIN) * m,
            origin + (row + MARGIN) * m,
            m + pad,
            m + pad
          );
        }
      }
    }
    ctx.restore();

    /* --- dua cuping setengah lingkaran (dekoratif, di luar quiet zone) --- */
    var halfFlat = U * Math.SQRT2;

    function lobe(sign) {
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(sign === -1 ? Math.PI / 4 : -Math.PI / 4);

      var flat = sign === -1 ? -halfFlat : halfFlat;

      /* clip setengah bidang yang menjauhi QR */
      ctx.beginPath();
      if (sign === -1) {
        ctx.rect(-SIZE * 2, -SIZE * 2, flat + SIZE * 2, SIZE * 4);
      } else {
        ctx.rect(flat, -SIZE * 2, SIZE * 2, SIZE * 4);
      }
      ctx.clip();

      /* piringan setengah */
      ctx.beginPath();
      ctx.arc(flat, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = theme.fg;
      ctx.fill();

      /* pola modul dekoratif di dalam cuping (lubang warna latar) */
      ctx.save();
      ctx.beginPath();
      ctx.arc(flat, 0, R, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = theme.bg;
      var step = m * 1.18;
      var dot = m * 0.66;
      var inset = m * 0.85;
      var startX = sign === -1 ? flat - R + inset : flat + inset;
      var endX = sign === -1 ? flat - inset : flat + R - inset;

      for (var x = startX; x <= endX; x += step) {
        for (var y = -R + inset; y <= R - inset; y += step) {
          var dx = x - flat;
          var dy = y;
          /* sisakan ruang manis di tepi lengkung */
          if (Math.sqrt(dx * dx + dy * dy) > R - m * 1.1) continue;
          /* variasi kecil supaya terasa "modul" */
          var scale = 1;
          if (Math.abs(dy) > R * 0.6 && Math.abs(dx) > R * 0.55) scale = 0.78;
          roundRect(ctx, x - (dot * scale) / 2, y - (dot * scale) / 2, dot * scale, dot * scale, m * 0.12);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.restore();
    }

    lobe(-1);
    lobe(1);
  }

  function getUrl() {
    var v = (input.value || '').trim();
    if (!v) return '';
    return v;
  }

  function refresh() {
    var url = getUrl();
    if (!url) {
      toast('Isi link dulu, ya.');
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url.replace(/^\/+/, '');
    }
    latestUrl = url;

    try {
      drawHeartQR(lightCanvas, url, THEMES.light);
      drawHeartQR(darkCanvas, url, THEMES.dark);
    } catch (err) {
      console.error(err);
      toast('Gagal membuat QR: ' + (err && err.message ? err.message : 'link terlalu panjang?'));
    }
  }

  function download(which) {
    var canvas = which === 'dark' ? darkCanvas : lightCanvas;
    var theme = THEMES[which] || THEMES.light;
    if (!latestUrl) { refresh(); }
    if (!latestUrl) return;
    canvas.toBlob(function (blob) {
      if (!blob) { toast('Browser tidak mendukung unduh PNG.'); return; }
      var a = document.createElement('a');
      var url = URL.createObjectURL(blob);
      a.href = url;
      a.download = theme.name + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
      toast('PNG tersimpan · cek folder Download ♡');
    }, 'image/png');
  }

  $('#generate').addEventListener('click', refresh);

  var debounce;
  input.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(refresh, 450);
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); refresh(); }
  });

  document.querySelectorAll('[data-dl]').forEach(function (btn) {
    btn.addEventListener('click', function () { download(btn.getAttribute('data-dl')); });
  });

  /* link bisa diisi lewat ?url=https://... */
  try {
    var qp = new URLSearchParams(location.search).get('url');
    if (qp) input.value = qp;
  } catch (err) {}

  /* render awal */
  refresh();
})();
