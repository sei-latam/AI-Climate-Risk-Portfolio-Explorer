// =========================================================================
// AI ANALYSIS · GOBERNANZA DE LA IA (solo personal de SEI: el servidor responde staff en /api/cvar/me)
// -------------------------------------------------------------------------
// Panel al lado del chat con las vistas de /admin (Resumen, Cola de revisión, Opiniones,
// Registro, Ajustes) y la traza en vivo de los 4 agentes. Los datos son los reales del
// servidor: la lógica está en gobernanza.js, la misma que usa /admin.
// =========================================================================
var govListo = false, govGob = null;

function govInit() {
  if (govListo || !document.getElementById('gov-panel') || typeof GOB === 'undefined') return;
  govListo = true;
  function G(id) { return document.getElementById('gv-' + id); }
  function P() { return document.getElementById('gov-panel'); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }

  govGob = GOB.crear({
    G: G, raiz: P(),
    idioma: function () { return typeof currentLang !== 'undefined' ? currentLang : 'en'; },
    aviso: function (msg) { if (typeof showToast === 'function') showToast(msg); },
    correo: function () { return (typeof cvSesion !== 'undefined' && cvSesion.user && cvSesion.user.email) || ''; },
    urlAdmin: '/admin/',
    alCambiar: function () { marcarPestana(); renderLive(); },
    alIr: function () { var sc = G('scroll'); if (sc) sc.scrollTop = 0; }
  });
  var tr = govGob.tr;

  // ---------------- Traza en vivo de los 4 agentes ----------------
  function sino(v) { return v ? tr('yes') : tr('no'); }
  function chatDetalle(trace, fila) {
    var d = {};
    (trace || []).forEach(function (t) { d[t.agent] = t; });
    var a1 = d[1] && d[1].detail, a2 = d[2] && d[2].detail, a3 = d[3] && d[3].detail;
    return {
      1: a1 ? tr('lang') + ' ' + esc(String(a1.lang).toUpperCase()) + ' · ' + tr('cFollow') + ' ' + sino(a1.follow_up) + ' · ' + tr('cOwn') + ' ' + sino(a1.own_data) + ' · ' + tr('cAdvice') + ' ' + sino(a1.advice) : '',
      2: a2 ? ((a2.passages || []).length ? (a2.passages || []).map(function (p) { return '<span class="mono">' + esc(p.id) + '</span> (' + Number(p.distance).toFixed(2) + ')'; }).join(', ') : tr('cNoKb')) + ' · ' + tr('cData') + ' ' + (a2.data_chars || 0) : '',
      3: a3 ? tr('k_' + a3.kind) + ' · ' + esc(a3.model) + ' · ' + tr('cTries', { n: (a3.attempts || []).length }) +
        ((a3.attempts || []).some(function (x) { return (x.problems || []).length || x.error; }) ? ' · <span style="color:var(--amber)">' + tr('cFixed') + '</span>' : '') : '',
      4: fila ? '<span class="badge b-live">' + tr('inQueue') + '</span> <a href="#" data-open="' + esc(fila.msg_id) + '">' + tr('openItem') + '</a>' +
        (fila.useful != null ? ' · ' + (fila.useful ? tr('cUseful') : '<b style="color:var(--rose)">' + tr('fl_useful') + '</b>') : '') : ''
    };
  }

  function renderLive() {
    var box = G('live');
    if (!box) return;
    var v = typeof CHAT !== 'undefined' ? CHAT.vivo : null;
    if (!v) {
      box.innerHTML = '<div class="card gv-live"><h3><i class="fa-solid fa-satellite-dish" style="color:var(--violet)"></i> ' + tr('liveTitle') + '</h3><p class="faint" style="margin:0">' + tr('liveIdle') + '</p></div>';
      return;
    }
    var fila = v.msg_id ? govGob.fila(v.msg_id) : null;
    var det = v.trace ? chatDetalle(v.trace, fila) : {};
    var ms = {};
    (v.trace || []).forEach(function (t) { ms[t.agent] = t.ms; });
    var estado = function (n) { return v.error ? (n === 1 ? 'err' : 'wait') : v.trace ? 'done' : 'run'; };
    var icon = { done: 'fa-circle-check', run: 'fa-spinner fa-spin', wait: 'fa-hourglass', err: 'fa-triangle-exclamation' };
    box.innerHTML = '<div class="card gv-live"><h3><i class="fa-solid fa-satellite-dish" style="color:var(--violet)"></i> ' + tr('liveTitle') + '</h3>' +
      '<div class="gv-q">' + esc(v.query) + '</div><div class="gv-steps">' +
      [1, 2, 3, 4].map(function (n) {
        var e = estado(n);
        return '<div class="gv-step s' + n + ' gv-' + e + '"><span class="n">' + n + '</span><div><b>' + tr('c' + n) + '</b>' +
          (det[n] ? '<div class="faint">' + det[n] + '</div>' : '') + (e === 'err' ? '<div class="faint">' + tr('cErr') + '</div>' : '') + '</div><span class="gv-st"><i class="fa-solid ' + icon[e] + '"></i> ' +
          tr('st_' + e) + (e === 'done' && ms[n] ? ' · ' + (ms[n] >= 1000 ? (ms[n] / 1000).toFixed(1) + ' s' : ms[n] + ' ms') : '') + '</span></div>';
      }).join('') + '</div></div>';
  }

  // ---------------- Número de pendientes en la pestaña ----------------
  function marcarPestana() {
    var b = document.querySelector('.app-tab[data-tab="ai"]');
    if (!b) return;
    var dot = b.querySelector('.gv-dot');
    var n = govVisible() ? govGob.pendientes() : 0;
    if (!n) { if (dot) dot.remove(); return; }
    if (!dot) { dot = document.createElement('span'); dot.className = 'gv-dot'; b.appendChild(dot); }
    dot.textContent = n;
  }

  function govVisible() { return typeof cvSesion !== 'undefined' && !!(cvSesion.user && cvSesion.user.email && cvSesion.user.staff === true); }

  // ---------------- Ampliar el panel ----------------
  G('expand').addEventListener('click', function () {
    document.getElementById('page-ai').classList.toggle('gv-wide');
    pintarExpandir();
  });
  function pintarExpandir() {
    var ancho = document.getElementById('page-ai').classList.contains('gv-wide');
    var b = G('expand');
    b.title = tr(ancho ? 'collapse' : 'expand');
    b.innerHTML = '<i class="fa-solid ' + (ancho ? 'fa-down-left-and-up-right-to-center' : 'fa-up-right-and-down-left-from-center') + '"></i>';
  }
  // ---------------- Divisor arrastrable (ancho guardado en este navegador) ----------------
  var GV_W_KEY = 'ace-gov-w', GV_MIN = 360, CHAT_MIN = 420;
  function aplicarAncho(px, guardar) {
    var pg = document.getElementById('page-ai'), W = pg.getBoundingClientRect().width;
    if (!W) return;
    px = Math.max(GV_MIN, Math.min(px, W - CHAT_MIN - 12));
    pg.style.setProperty('--gv-w', Math.round(px) + 'px');
    if (guardar) set(GV_W_KEY, (px / W).toFixed(4));
  }
  function anchoGuardado() {
    var f = parseFloat(get(GV_W_KEY)), pg = document.getElementById('page-ai'), W = pg.getBoundingClientRect().width;
    if (f > 0 && f < 1 && W) aplicarAncho(f * W, false);
  }
  (function () {
    var sp = document.getElementById('gv-split');
    sp.title = tr('dragResize');
    sp.addEventListener('pointerdown', function (e) {
      e.preventDefault(); sp.setPointerCapture(e.pointerId);
      sp.classList.add('gv-drag'); document.body.classList.add('gv-arrastrando');
    });
    sp.addEventListener('pointermove', function (e) {
      if (!sp.classList.contains('gv-drag')) return;
      var r = document.getElementById('page-ai').getBoundingClientRect();
      aplicarAncho(r.right - e.clientX - 6, false);
    });
    function soltar(e) {
      if (!sp.classList.contains('gv-drag')) return;
      sp.classList.remove('gv-drag'); document.body.classList.remove('gv-arrastrando');
      var r = document.getElementById('page-ai').getBoundingClientRect();
      aplicarAncho(r.right - e.clientX - 6, true);
    }
    sp.addEventListener('pointerup', soltar);
    sp.addEventListener('pointercancel', soltar);
    sp.addEventListener('dblclick', function () {
      del(GV_W_KEY); document.getElementById('page-ai').style.removeProperty('--gv-w');
    });
    window.addEventListener('resize', anchoGuardado);
  })();

  // ---------------- API para la plataforma ----------------
  var ultimaCarga = 0, cargaPendiente = null;
  window.govRender = function () {
    if (!govVisible()) return;
    govGob.render(); renderLive(); pintarExpandir(); marcarPestana();
    if (currentPage === 'ai') anchoGuardado();
    var sp = document.getElementById('gv-split'); if (sp) sp.title = tr('dragResize');
  };
  /** Vuelve a leer el servidor (tras cada respuesta del chat); como mucho una vez cada 3 s */
  window.govRefrescar = function () {
    if (!govVisible()) return;
    var espera = 3000 - (Date.now() - ultimaCarga);
    if (espera > 0) { if (!cargaPendiente) cargaPendiente = setTimeout(function () { cargaPendiente = null; window.govRefrescar(); }, espera); return; }
    ultimaCarga = Date.now();
    govGob.cargar();
  };
  window.govAlMostrar = function () { if (govVisible()) { anchoGuardado(); window.govRefrescar(); } };
  window.govVivo = function () { if (govVisible()) renderLive(); };
  window.govAcceso = function () {
    var on = govVisible();
    P().classList.toggle('hidden', !on);
    document.getElementById('gv-split').classList.toggle('hidden', !on);
    document.getElementById('page-ai').classList.toggle('gv-on', on);
    if (!on) document.getElementById('page-ai').classList.remove('gv-wide');
    if (on) { window.govRender(); window.govRefrescar(); } else marcarPestana();
  };
  window.govAcceso();
}

document.addEventListener('DOMContentLoaded', govInit);
