// =========================================================================
// ACE · GEOVISOR: CAPAS HEREDADAS (solo consulta y análisis)
// El Geovisor muestra EXACTAMENTE y EXCLUSIVAMENTE lo que el usuario hizo:
//  - Del Portafolio: las plantas y la variable elegida en el Climate Data Panel.
//  - Del Climate VaR: los climas seleccionados (niveles de calentamiento y escenarios NGFS + años).
//  - Del cálculo, si ya se hizo: el riesgo por activo de cada clima calculado.
// Desde aquí nunca se crea ni se cambia nada del portafolio ni del Climate VaR: solo se
// encienden o apagan capas (una o varias) y se muestran u ocultan plantas en el mapa.
// =========================================================================

const GV = {
  activas: new Set(), clave: '', primera: true,
  grillas: new Map(),   // id de clima -> grilla CIE (buildGrid)
  giri: new Map(),      // id de clima -> ventanas GIRI alrededor de las plantas
  cargando: new Set(), errores: new Set(),
  token: 0, dibujo: 0,
  capa2D: null, capas3D: [], ds: null,
  swipe: { on: false, a: null, b: null, pos: 0.5 }   // comparación con cortina: capa izquierda (a) y derecha (b)
};
state.gridOpacity = 1;   // la capa climática se ve al 100 % por defecto
const GV_RADIO_KM = 25;   // ventana GIRI alrededor de cada planta (vista, no cambia datos)

const GV_TXT = {
  en: {
    capas: 'Climate VaR layers', resultados: 'Calculation results', variable: 'Variable from the Portfolio',
    sin_climas: 'No climates selected yet. Choose them in Calculate Climate VaR and they will appear here.',
    sin_activos: 'No assets yet. Add them in the Portfolio tab.',
    riesgo: 'Risk', riesgo_t: "Contribution to the loss in bad years", prof: 'Water depth (cm)',
    sin_datos: 'Without data for this climate right now.', cargando: 'Loading…',
    nota: 'Only the climates you selected in Climate VaR and the variable of the Portfolio are shown. To see something else, change it there.',
    menor: 'lower risk', mayor: 'higher risk', seco: 'dry', punto: 'Analysis point',
    eal: 'Expected annual loss', cola: 'Contribution to bad years', ninguna: 'Turn on a layer to see its values here.'
  },
  es: {
    capas: 'Capas del Climate VaR', resultados: 'Resultados del cálculo', variable: 'Variable del Portafolio',
    sin_climas: 'Aún no hay climas seleccionados. Elíjalos en Calcular Climate VaR y aparecerán aquí.',
    sin_activos: 'Aún no hay activos. Agréguelos en la pestaña Portafolio.',
    riesgo: 'Riesgo', riesgo_t: 'Aporte a la pérdida en años malos', prof: 'Profundidad del agua (cm)',
    sin_datos: 'Sin datos para este clima en este momento.', cargando: 'Cargando…',
    nota: 'Solo se muestran los climas que seleccionó en el Climate VaR y la variable del Portafolio. Para ver algo distinto, cámbielo allí.',
    menor: 'menor riesgo', mayor: 'mayor riesgo', seco: 'seco', punto: 'Punto de análisis',
    eal: 'Pérdida esperada anual', cola: 'Aporte a años malos', ninguna: 'Encienda una capa para ver aquí sus valores.'
  },
  pt: {
    capas: 'Camadas do Climate VaR', resultados: 'Resultados do cálculo', variable: 'Variável do Portfólio',
    sin_climas: 'Ainda não há climas selecionados. Escolha-os em Calcular o Climate VaR e eles aparecerão aqui.',
    sin_activos: 'Ainda não há ativos. Adicione-os na aba Portfólio.',
    riesgo: 'Risco', riesgo_t: 'Contribuição para a perda nos anos ruins', prof: 'Profundidade da água (cm)',
    sin_datos: 'Sem dados para este clima no momento.', cargando: 'Carregando…',
    nota: 'Só aparecem os climas que você selecionou no Climate VaR e a variável do Portfólio. Para ver outra coisa, altere lá.',
    menor: 'menor risco', mayor: 'maior risco', seco: 'seco', punto: 'Ponto de análise',
    eal: 'Perda anual esperada', cola: 'Contribuição para anos ruins', ninguna: 'Ative uma camada para ver aqui os seus valores.'
  }
};
const gvT = k => (GV_TXT[currentLang] || GV_TXT.en)[k] ?? GV_TXT.en[k] ?? k;

// -------------------------------------------------------------------------
// Catálogo: lo que el usuario hizo (y nada más)
// -------------------------------------------------------------------------
/** Nombre del clima en el Geovisor: "NGFS cero neto 2050" + año se acorta a "NGFS cero neto" + año (un solo año) */
function gvNombreClima(estado, etiqueta) {
  const i = estado.lastIndexOf('_'), esc = estado.slice(0, i), anio = estado.slice(i + 1);
  if (!/^\d{4}$/.test(anio) || typeof escNombre !== 'function') return etiqueta;
  return `${escNombre(esc).replace(/\s+2050$/, '')} ${anio}`;
}

function gvCatalogo() {
  const variable = state.variable;
  const climas = emEstados().map(e => ({ ...e, id: 'c:' + e.id, estado: e.id, label: e.tipo === 'wl' ? e.label : gvNombreClima(e.id, e.label) }));
  const res = cvState.result;
  const r = res?.results;
  // Resultados: solo los climas que se calcularon y solo si el cálculo es de este portafolio
  const resultados = r ? rsFilas(r.estados).map(e => ({ id: 'r:' + e.estado, estado: e.estado, label: gvNombreClima(e.estado, rsEstado(e.estado, r)) })) : [];
  return { variable, meta: getVarMeta(variable), giri: emEsGiri(variable), climas, resultados };
}

function gvClave(cat) {
  return JSON.stringify([cat.variable, cvState.params.agg, cat.climas.map(c => c.id + c.rcp), cat.resultados.map(c => c.id),
    emActivos().map(a => [a.id, (+a.lat).toFixed(4), (+a.lng).toFixed(4)])]);
}

/** Se llama ante cualquier cambio del portafolio, de la variable o del Climate VaR */
function gvSincronizar(forzar = false) {
  const cat = gvCatalogo();
  const clave = gvClave(cat);
  const cambio = clave !== GV.clave;
  if (cambio) {
    const viejo = GV.clave ? JSON.parse(GV.clave) : null, nuevo = JSON.parse(clave);
    const cambioDatos = !viejo || viejo[0] !== nuevo[0] || viejo[1] !== nuevo[1] || JSON.stringify(viejo[4]) !== JSON.stringify(nuevo[4]);
    GV.clave = clave;
    if (cambioDatos) { GV.grillas.clear(); GV.giri.clear(); GV.errores.clear(); }
    // Solo quedan encendidas las capas que siguen existiendo; si no queda ninguna, se enciende el primer clima
    const ids = new Set([...cat.climas, ...cat.resultados].map(c => c.id));
    GV.activas = new Set([...GV.activas].filter(id => ids.has(id)));
    if (!GV.activas.size && cat.climas.length) GV.activas.add(cat.climas[0].id);
  }
  gvPanel(cat);
  if (cambio || forzar) gvCargar(cat);   // solo se vuelve a dibujar si algo cambió
}

function gvAlternar(id, on) {
  if (on) GV.activas.add(id); else GV.activas.delete(id);
  gvSincronizar(true);
}

// -------------------------------------------------------------------------
// Datos
// -------------------------------------------------------------------------
async function gvPuntosCie(variable, e) {
  try { return await fetchPoints(emUrlCie(variable, e), parseCieWideCSV); }
  catch (err) {
    const code = e.wl === '1.5' ? 'wl1p5' : e.wl === '3.0' ? 'wl3p0' : null;   // respaldo oculto (GitHub)
    if (!code) throw err;
    return fetchPoints(SOURCES.github.url(variable, { code }), SOURCES.github.parse);
  }
}

async function gvCargar(cat) {
  const token = ++GV.token;
  const pend = gvActivas(cat).climas.filter(c => !(cat.giri ? GV.giri.has(c.id) : GV.grillas.has(c.id)) && !GV.errores.has(c.id));
  if (!pend.length) return gvDibujar(cat);
  pend.forEach(c => GV.cargando.add(c.id));
  gvPanel(cat);
  await Promise.all(pend.map(async c => {
    try {
      if (cat.giri) {
        const puntos = emActivos().map(a => ({ lat: +a.lat, lon: +a.lng }));
        const capas = puntos.length ? await mpCapasGiri({ rcp: c.rcp, w85: null }, VARIABLES[cat.variable].rp || 100, GV_RADIO_KM, 'auto', puntos) : [];
        GV.giri.set(c.id, (capas || []).filter(Boolean));
      } else {
        GV.grillas.set(c.id, buildGrid(await gvPuntosCie(cat.variable, c)));
      }
    } catch (err) {
      console.error(err);
      GV.errores.add(c.id);
    }
    GV.cargando.delete(c.id);
  }));
  if (token !== GV.token) return;
  gvPanel(cat);
  gvDibujar(cat);
}

// -------------------------------------------------------------------------
// Panel "Capas y activos" (dentro del mapa)
// -------------------------------------------------------------------------
function gvPanel(cat = gvCatalogo()) {
  const box = document.getElementById('gv-capas');
  if (!box) return;
  const fila = c => {
    const on = GV.activas.has(c.id), err = GV.errores.has(c.id), carg = GV.cargando.has(c.id);
    return `<label class="gv-capa${on ? ' on' : ''}" title="${escapeHtml(err ? gvT('sin_datos') : c.label)}">
      <input type="checkbox" ${on ? 'checked' : ''} onchange="gvAlternar('${c.id}', this.checked)" class="rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-0">
      <span>${escapeHtml(c.label)}</span>${carg ? '<i class="fa-solid fa-spinner fa-spin"></i>' : err ? '<i class="fa-solid fa-triangle-exclamation text-amber-400 ml-auto text-[10px]"></i>' : ''}</label>`;
  };
  const meta = cat.meta;
  let html = `<div class="gv-grupo-h"><i class="fa-solid fa-layer-group text-blue-400"></i><span>${gvT('capas')}</span></div>
    <div class="gv-var">${gvT('variable')}: ${escapeHtml(meta.name)}${meta.unit ? ` (${escapeHtml(meta.unit)})` : ''}</div>`;
  html += cat.climas.length ? `<div class="gv-lista">${cat.climas.map(fila).join('')}</div>` : `<p class="gv-nota">${gvT('sin_climas')}</p>`;
  if (cat.resultados.length) {
    html += `<div class="gv-grupo-h pt-1"><i class="fa-solid fa-chart-column text-blue-400"></i><span>${gvT('resultados')} · ${gvT('riesgo_t')}</span></div>
      <div class="gv-lista">${cat.resultados.map(c => fila({ ...c, label: `${gvT('riesgo')} · ${c.label}` })).join('')}</div>`;
  }
  html += `<p class="gv-nota">${gvT('nota')}</p>`;
  box.innerHTML = html;
}

// -------------------------------------------------------------------------
// Dibujo en el mapa (2D Leaflet y 3D Cesium)
// -------------------------------------------------------------------------
function gvLimpiar() {
  if (GV.capa2D) GV.capa2D.clearLayers();
  if (cesiumViewer) GV.capas3D.forEach(l => cesiumViewer.imageryLayers.remove(l, true));
  GV.capas3D = [];
  if (GV.ds) GV.ds.entities.removeAll();
}

function gvAsegurarCapas() {
  if (!GV.capa2D && leafletMap) GV.capa2D = L.layerGroup().addTo(leafletMap);
  if (!GV.ds && cesiumViewer) { GV.ds = new Cesium.CustomDataSource('geovisor'); cesiumViewer.dataSources.add(GV.ds); }
}

/** Climas encendidos con sus datos, en el orden del catálogo. Con la comparación activa: solo las dos capas comparadas */
function gvActivas(cat) {
  if (GV.swipe.on) {
    const a = cat.climas.find(c => c.id === GV.swipe.a), b = cat.climas.find(c => c.id === GV.swipe.b);
    return { climas: [a, b].filter(Boolean), resultados: [] };
  }
  return {
    climas: cat.climas.filter(c => GV.activas.has(c.id)),
    resultados: cat.resultados.filter(c => GV.activas.has(c.id))
  };
}

async function gvDibujar(cat = gvCatalogo()) {
  const n = ++GV.dibujo;
  gvAsegurarCapas();
  gvLimpiar();
  const { climas, resultados } = gvActivas(cat);
  const meta = cat.meta;
  const leyendas = [];

  if (!cat.giri) {
    // Grillas CIE: misma escala para todos los climas encendidos (comparables entre sí)
    const conGrilla = climas.filter(c => GV.grillas.get(c.id));
    if (conGrilla.length && state.gridVisible) {
      const vals = conGrilla.flatMap(c => GV.grillas.get(c.id).points.map(p => p.value));
      const esc = makeScale(vals, meta.worse);
      GV.escala = esc;
      for (const c of conGrilla) {
        const g = GV.grillas.get(c.id);
        const lado = gvLado(c.id);
        if (GV.capa2D) {
          const img = gvCanvasGrilla(g, esc, 'merc');
          L.imageOverlay(img.url, [[img.south, img.west], [img.north, img.east]], { opacity: state.gridOpacity, interactive: false, className: 'climate-grid-overlay', ...(lado ? { pane: gvPane(lado) } : {}) }).addTo(GV.capa2D);
        }
        if (cesiumViewer) {
          const img = gvCanvasGrilla(g, esc, 'geo');
          if (!await gvImagen3D(img.url, img.west, img.south, img.east, img.north, lado, n, gvSuavizado() === 'none')) return;
        }
      }
      if (cesiumLabelsLayer) cesiumViewer.imageryLayers.raiseToTop(cesiumLabelsLayer);
      const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => esc.min + (esc.max - esc.min) * f);
      leyendas.push(`<div class="gv-ley">
        <div class="gv-ley-t">${escapeHtml(meta.name)}${meta.unit ? ` (${escapeHtml(meta.unit)})` : ''}</div>
        <div class="gv-ley-s">${conGrilla.map(c => escapeHtml(c.label)).join(' · ')}</div>
        <div class="gv-ley-bar" style="background:linear-gradient(to right, ${esc.ramp.join(',')})"></div>
        <div class="gv-ley-ticks">${ticks.map((v, i) => `<span>${i === 0 ? '≤' : i === 4 ? '≥' : ''}${fmtNum(v)}</span>`).join('')}</div>
        <div class="gv-ley-pie"><span>${gvT(meta.worse === 'high' ? 'menor' : 'mayor')}</span><span>${gvT(meta.worse === 'high' ? 'mayor' : 'menor')}</span></div></div>`);
    }
  } else {
    // Inundación GIRI: ventanas alrededor de cada planta, en cm (misma unidad que el Portafolio)
    const conCapas = climas.filter(c => GV.giri.get(c.id));
    const mx = Math.max(1, ...conCapas.flatMap(c => GV.giri.get(c.id).map(v => v.max_m * 100)),
      ...conCapas.flatMap(c => [...(EM.valores.get(c.estado)?.values() || [])].filter(Number.isFinite)));
    const pal = mpPaleta(['#E0F3FF', '#6BAED6', '#08306B'], 0, mx);
    if (conCapas.length && state.gridVisible) {
      for (const c of conCapas) {
        const lado = gvLado(c.id);
        for (const v of GV.giri.get(c.id)) {
          const url = gvCanvasGiri(v, pal).toDataURL();
          if (GV.capa2D) L.imageOverlay(url, [[v.south, v.west], [v.north, v.east]], { opacity: state.gridOpacity, interactive: false, ...(lado ? { pane: gvPane(lado) } : {}) }).addTo(GV.capa2D);
          if (cesiumViewer && !await gvImagen3D(url, v.west, v.south, v.east, v.north, lado, n, false)) return;
        }
      }
      if (cesiumLabelsLayer && cesiumViewer) cesiumViewer.imageryLayers.raiseToTop(cesiumLabelsLayer);
      leyendas.push(`<div class="gv-ley">
        <div class="gv-ley-t">${escapeHtml(meta.name)} · ${gvT('prof')}</div>
        <div class="gv-ley-s">${conCapas.map(c => escapeHtml(c.label)).join(' · ')}</div>
        <div class="gv-ley-bar" style="background:linear-gradient(to right, #E0F3FF, #6BAED6, #08306B)"></div>
        <div class="gv-ley-ticks"><span>0</span><span>${fmtNum(mx / 2)}</span><span>${fmtNum(mx)}</span></div>
        <div class="gv-ley-pie"><span>${gvT('seco')}</span><span>${gvT('mayor')}</span></div></div>`);
    }
    GV.paletaGiri = pal;
  }

  // Resultados del cálculo: riesgo por activo (tamaño y color = aporte a los años malos)
  const r = cvState.result?.results;
  if (r && resultados.length) {
    const coords = new Map(emActivos().map(a => [String(a.name).trim(), a]));
    const filas = rsFilas(r.por_activo).filter(f => resultados.some(c => c.estado === f.estado) && coords.has(f.activo));
    const vals = filas.map(f => f.Cola_aporte).filter(Number.isFinite);
    if (vals.length) {
      const pal = mpPaleta(['#2A9D8F', '#E9C46A', '#D1495B'], Math.min(...vals), Math.max(...vals));
      const mxv = Math.max(...vals) || 1;
      filas.forEach(f => {
        const a = coords.get(f.activo);
        if (a.gvOculto) return;
        const rgb = pal.rgb(f.Cola_aporte), radio = 8 + 18 * f.Cola_aporte / mxv;
        const html = `<b>${escapeHtml(f.activo)}</b><br>${escapeHtml(rsEstado(f.estado, r))}<br>${gvT('eal')}: ${rsFmt(f.EAL)}<br>${gvT('cola')}: ${rsFmt(f.Cola_aporte)}`;
        if (GV.capa2D) L.circleMarker([+a.lat, +a.lng], { radius: radio, color: '#ffffff', weight: 1.5, fillColor: `rgb(${rgb.join(',')})`, fillOpacity: 0.85 }).bindPopup(html).addTo(GV.capa2D);
        if (GV.ds) GV.ds.entities.add({ position: Cesium.Cartesian3.fromDegrees(+a.lng, +a.lat), mpHtml: html,
          point: { pixelSize: radio * 2, color: Cesium.Color.fromBytes(rgb[0], rgb[1], rgb[2], 215), outlineColor: Cesium.Color.WHITE, outlineWidth: 1.5,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY } });
      });
      const mnv = Math.min(...vals);
      leyendas.push(`<div class="gv-ley">
        <div class="gv-ley-t">${gvT('riesgo')} · ${escapeHtml(gvT('riesgo_t'))}</div>
        <div class="gv-ley-s">${resultados.map(c => escapeHtml(c.label)).join(' · ')}</div>
        <div class="gv-ley-bar" style="background:linear-gradient(to right, #2A9D8F, #E9C46A, #D1495B)"></div>
        <div class="gv-ley-ticks"><span>${rsFmt(mnv)}</span><span>${rsFmt((mnv + mxv) / 2)}</span><span>${rsFmt(mxv)}</span></div>
        <div class="gv-ley-pie"><span>${gvT('menor')}</span><span>${gvT('mayor')}</span></div></div>`);
    }
  }

  const caja = document.getElementById('gv-leyendas');
  if (caja) caja.innerHTML = leyendas.join('');
  document.getElementById('gv-ley-panel')?.classList.toggle('hidden', !leyendas.length);
  gvSwipeAplicar();
  gvEstiloActivos();
}

/** Ventana GIRI (cm, uint16) en un canvas con la paleta de profundidad en cm */
function gvCanvasGiri(v, pal) {
  const c = document.createElement('canvas');
  c.width = v.ncol; c.height = v.nrow;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(v.ncol, v.nrow);
  for (let i = 0; i < v.cm.length; i++) {
    if (!v.cm[i]) continue;
    const rgb = pal.rgb(v.cm[i]);
    img.data.set([rgb[0], rgb[1], rgb[2], 220], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// -------------------------------------------------------------------------
// Plantas en el mapa: un solo color neutro (los colores de riesgo vienen de las capas encendidas)
// -------------------------------------------------------------------------
const GV_COLOR_ACTIVO = '#3b82f6';
function gvEstiloActivos() {
  state.assets.forEach(a => {
    if (a.marker2D) a.marker2D.setStyle({ fillColor: GV_COLOR_ACTIVO });
    if (a.entity3D) a.entity3D.point.color = Cesium.Color.fromCssColorString(GV_COLOR_ACTIVO);
  });
  if (cesiumPopupAssetId) {
    const a = state.assets.find(x => x.id === cesiumPopupAssetId);
    const el = document.getElementById('cesium-popup-content');
    if (a && el) el.innerHTML = assetPopupHTML(a);
  }
}

/** Valores de las capas encendidas en un lugar (para la ficha de celda, el punto de análisis y el cursor) */
function gvValoresEn(lat, lon) {
  const cat = gvCatalogo(), meta = cat.meta;
  const { climas } = gvActivas(cat);
  return climas.map(c => {
    if (cat.giri) return { label: c.label, txt: '' };
    const g = GV.grillas.get(c.id);
    const cel = g ? cellAt(g, lat, lon) : null;
    return { label: c.label, v: cel?.value, txt: cel ? fmtVal(cel.value, meta) : '—' };
  }).filter(x => x.txt);
}

function gvPuntoAnalisisHTML(lat, lon) {
  const cat = gvCatalogo();
  const vals = gvValoresEn(lat, lon);
  return `<div class="font-sans text-slate-900 min-w-[200px]"><b>${gvT('punto')}</b>
    <div class="text-[10px] text-slate-500">${escapeHtml(cat.meta.name)}</div>
    <div class="text-[11px] text-slate-700 border-t border-slate-200 pt-1 mt-1">
      ${vals.length ? vals.map(x => `<div><b>${escapeHtml(x.label)}:</b> ${x.txt}</div>`).join('') : `<div class="text-slate-500">${gvT('ninguna')}</div>`}
      <div class="text-[10px] text-slate-400 mt-1">Lat/Lon: ${lat.toFixed(5)}, ${lon.toFixed(5)}</div></div></div>`;
}

// -------------------------------------------------------------------------
// Reemplazos de las funciones del mapa antiguo (comparación interna A/B del Portafolio)
// -------------------------------------------------------------------------
window.renderClimateLayer = function () { ocultarHoverChip(); gvSincronizar(true); };
window.renderLegend = function () {};
window.actualizarEstiloActivos = gvEstiloActivos;
window.setGridOpacity = function (v) {
  state.gridOpacity = v;
  GV.capas3D.forEach(l => { l.alpha = v; });
  if (GV.capa2D) GV.capa2D.eachLayer(l => l.setOpacity && l.setOpacity(v));
  if (GV.ds && gvCatalogo().giri) gvDibujar();   // en 3D la transparencia de GIRI va en el material
};
/** Primera grilla encendida (zoom a la capa, clic y cursor) */
window.displayGrid = function () {
  const cat = gvCatalogo();
  const c = gvActivas(cat).climas.find(x => GV.grillas.get(x.id));
  return c ? GV.grillas.get(c.id) : null;
};
window.cellPopupHTML = function (lat, lon) {
  const vals = gvValoresEn(lat, lon);
  if (!vals.length) return null;
  const meta = getVarMeta();
  return `<div class="font-sans pr-4 text-slate-900 min-w-[200px]"><h4 class="font-bold text-xs text-slate-800 m-0">${escapeHtml(meta.name)}</h4>
    <div class="text-[11px] text-slate-600 space-y-0.5 border-t border-slate-200 pt-1 mt-1">
      ${vals.map(x => `<p class="m-0"><b>${escapeHtml(x.label)}:</b> ${x.txt}</p>`).join('')}
      <p class="m-0 text-[10px] text-slate-400">Lat/Lon: ${lat.toFixed(2)}, ${lon.toFixed(2)}</p></div></div>`;
};
window.actualizarHoverChip = function (lat, lon, x, y) {
  const chip = document.getElementById('grid-hover-chip');
  if (!chip || !state.gridVisible || activeDrawTool) { ocultarHoverChip(); return; }
  const vals = gvValoresEn(lat, lon).filter(v => v.v != null);
  if (!vals.length) { ocultarHoverChip(); return; }
  chip.innerHTML = vals.slice(0, 4).map(v => `<div><span class="inline-block w-2 h-2 rounded-sm mr-1 align-middle" style="background:${GV.escala ? GV.escala.css(v.v) : '#94a3b8'}"></span>${escapeHtml(v.label)}: ${v.txt}</div>`).join('');
  chip.style.left = `${x + 14}px`; chip.style.top = `${y + 14}px`;
  chip.classList.remove('hidden');
};
window.estadisticaZonal = function (poly) {
  const cat = gvCatalogo();
  return gvActivas(cat).climas.map(c => {
    const g = GV.grillas.get(c.id);
    if (!g) return null;
    const v = g.points.filter(p => puntoEnPoligono(p.lat, p.lon, poly)).map(p => p.value);
    return { label: c.label, n: v.length, mean: v.length ? v.reduce((s, x) => s + x, 0) / v.length : null, min: Math.min(...v), max: Math.max(...v) };
  }).filter(Boolean);
};
window.zonalHTML = function (lista) {
  if (!lista || !lista.length) return '';
  const meta = getVarMeta();
  return `<hr style="margin:4px 0"><b>${escapeHtml(meta.name)}</b>` + lista.map(z => z.n
    ? `<br>${escapeHtml(z.label)}: ${t('Mean')} <b>${fmtVal(z.mean, meta)}</b> · ${t('Cells')}: ${z.n} · Min/Max: ${fmtNum(z.min)} / ${fmtNum(z.max)}`
    : `<br>${escapeHtml(z.label)}: <span style="color:#64748b">${t('No grid cells inside the area')}</span>`).join('');
};
window.assetPopupHTML = function (asset) {
  const cat = gvCatalogo(), meta = cat.meta;
  const { climas, resultados } = gvActivas(cat);
  const r = cvState.result?.results;
  const lineas = climas.map(c => {
    const v = EM.valores.get(c.estado)?.get(asset.id);
    return `<p class="m-0"><b>${escapeHtml(c.label)}:</b> ${fmtVal(v, meta)}</p>`;
  });
  if (r) resultados.forEach(c => {
    const f = rsFilas(r.por_activo).find(x => x.estado === c.estado && x.activo === String(asset.name).trim());
    if (f) lineas.push(`<p class="m-0"><b>${gvT('riesgo')} · ${escapeHtml(c.label)}:</b> ${gvT('cola')} ${rsFmt(f.Cola_aporte)} · ${gvT('eal')} ${rsFmt(f.EAL)}</p>`);
  });
  return `<div class="font-sans pr-4 text-slate-900 min-w-[220px]">
    <div class="flex items-center gap-1.5 mb-1"><i class="fa-solid fa-industry text-blue-600 text-xs"></i><h4 class="font-bold text-xs text-slate-800 m-0">${escapeHtml(asset.name)}</h4></div>
    <div class="text-[10px] text-slate-500 mb-1">${escapeHtml(meta.name)}${meta.unit ? ` (${escapeHtml(meta.unit)})` : ''}</div>
    <div class="text-[11px] text-slate-600 space-y-0.5 border-t border-slate-200 pt-1">
      ${lineas.length ? lineas.join('') : `<p class="m-0 text-slate-500">${gvT('ninguna')}</p>`}
      <p class="m-0 text-[10px] text-slate-400">Lat/Lon: ${(+asset.lat).toFixed(5)}, ${(+asset.lng).toFixed(5)}</p>
      ${asset.attrs && asset.attrs.tipologia ? `<p class="m-0 text-[10px] text-slate-500"><b>${t('Typology')}:</b> ${escapeHtml(tipNombre(asset.attrs.tipologia))}</p>` : ''}
    </div></div>`;
};
// Las vistas antiguas de maps.js (con sus propios controles) ya no se usan: el Geovisor hereda todo
window.mpAlMostrar = function () { gvSincronizar(true); };

// Cambio 2D / 3D: el mapa nuevo abre en el mismo lugar que el anterior
(function () {
  const original = window.switchView;
  window.switchView = async function (mode) {
    const antes = currentMode;
    let vista = null;
    try {
      if (antes === '3d' && mode === '2d' && cesiumViewer) {
        const c = cesiumViewer.camera.positionCartographic;
        vista = { lat: Cesium.Math.toDegrees(c.latitude), lon: Cesium.Math.toDegrees(c.longitude), h: c.height };
      } else if (antes === '2d' && mode === '3d' && leafletMap) {
        const c = leafletMap.getCenter();
        vista = { lat: c.lat, lon: c.lng, z: leafletMap.getZoom() };
      }
    } catch (e) { vista = null; }
    const r = await original.apply(this, arguments);
    try {
      if (vista && mode === '2d' && leafletMap) {
        const z = Math.max(2, Math.min(18, Math.round(Math.log2(591657550 / Math.max(vista.h, 1)))));
        leafletMap.setView([Math.max(-85, Math.min(85, vista.lat)), vista.lon], z, { animate: false });
      } else if (vista && mode === '3d' && cesiumViewer) {
        cesiumViewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(vista.lon, vista.lat, 591657550 / Math.pow(2, vista.z)) });
      }
    } catch (e) { /* sin vista previa */ }
    if (!GV.ds && cesiumViewer) gvSincronizar(true);   // el globo 3D se crea la primera vez que se muestra
    return r;
  };
})();

// Cambios del Portafolio (renderPortfolio) y del Climate VaR (renderCvStatus) llegan aquí también
(function () {
  const rp = window.renderPortfolio;
  window.renderPortfolio = function () { const x = rp.apply(this, arguments); gvProgramar(); return x; };
  const rc = window.renderCvStatus;
  window.renderCvStatus = function () { const x = rc.apply(this, arguments); gvProgramar(); return x; };
  const ra = window.renderActiveLayers;
  if (typeof ra === 'function') window.renderActiveLayers = function () { const x = ra.apply(this, arguments); gvProgramar(); return x; };
})();
let gvTimer = 0;
function gvProgramar() { clearTimeout(gvTimer); gvTimer = setTimeout(gvSincronizar, 300); }
// Idioma: se vuelven a escribir el panel y las leyendas
(function () {
  const sl = window.setLanguage;
  if (typeof sl === 'function') window.setLanguage = function () { const x = sl.apply(this, arguments); clearTimeout(gvTimer); gvTimer = setTimeout(() => gvSincronizar(true), 300); return x; };
})();
// Mostrar u ocultar una planta en el mapa también quita o pone sus círculos de riesgo
(function () {
  const tl = window.toggleLocationVisibility;
  if (typeof tl === 'function') window.toggleLocationVisibility = function () { const x = tl.apply(this, arguments); gvSincronizar(true); return x; };
})();
// Paneles del Geovisor separados (sin pestañas): cada uno se pliega con su flecha
window.pintarPestanasMapa = function () {};
function gvPlegar(idCuerpo, btn) {
  const panel = document.getElementById(idCuerpo)?.closest('.gv-panel');
  if (!panel) return;
  const plegado = panel.classList.toggle('gv-plegado');
  if (btn) btn.title = t(plegado ? 'Expand' : 'Collapse');
}

// =========================================================================
// COMPARACIÓN CON CORTINA (SWIPE): una línea divisoria sobre el mapa 2D y 3D
// A la izquierda una capa y a la derecha otra, ambas heredadas (climas del Climate VaR con la variable
// del Portafolio). Se arrastra la línea para comparar. No cambia nada del portafolio.
// =========================================================================
Object.assign(GV_TXT.en, { comparar: 'Compare (swipe)', izq: 'Left', der: 'Right', cerrar_cmp: 'Close comparison',
  faltan: 'To compare you need at least two climates selected in Calculate Climate VaR.', arrastre: 'Drag the line to compare' });
Object.assign(GV_TXT.es, { comparar: 'Comparar (swipe)', izq: 'Izquierda', der: 'Derecha', cerrar_cmp: 'Cerrar comparación',
  faltan: 'Para comparar necesita al menos dos climas seleccionados en Calcular Climate VaR.', arrastre: 'Arrastre la línea para comparar' });
Object.assign(GV_TXT.pt, { comparar: 'Comparar (swipe)', izq: 'Esquerda', der: 'Direita', cerrar_cmp: 'Fechar comparação',
  faltan: 'Para comparar, você precisa de pelo menos dois climas selecionados em Calcular o Climate VaR.', arrastre: 'Arraste a linha para comparar' });

/** Lado de la cortina de una capa ('a' izquierda, 'b' derecha) o null sin comparación */
function gvLado(id) {
  if (!GV.swipe.on) return null;
  return id === GV.swipe.a ? 'a' : id === GV.swipe.b ? 'b' : null;
}

/** Panel de Leaflet para cada lado (se recorta con la línea) */
function gvPane(lado) {
  const nombre = lado === 'a' ? 'gvSwipeA' : 'gvSwipeB';
  if (leafletMap && !leafletMap.getPane(nombre)) {
    const p = leafletMap.createPane(nombre);
    p.style.zIndex = 390;
  }
  return nombre;
}

/** Imagen sobre el globo 3D como capa de imágenes (así puede ir a un lado de la cortina) */
async function gvImagen3D(url, w, s_, e, n_, lado, n, nearest) {
  const rect = Cesium.Rectangle.fromDegrees(w, s_, e, n_);
  try {
    const prov = Cesium.SingleTileImageryProvider.fromUrl ? await Cesium.SingleTileImageryProvider.fromUrl(url, { rectangle: rect })
      : new Cesium.SingleTileImageryProvider({ url, rectangle: rect });
    if (n !== GV.dibujo) return false;
    const capa = cesiumViewer.imageryLayers.addImageryProvider(prov);
    capa.alpha = state.gridOpacity;
    if (nearest) capa.magnificationFilter = Cesium.TextureMagnificationFilter.NEAREST;
    if (lado && Cesium.SplitDirection) capa.splitDirection = lado === 'a' ? Cesium.SplitDirection.LEFT : Cesium.SplitDirection.RIGHT;
    GV.capas3D.push(capa);
  } catch (err) { console.error(err); }
  return true;
}

function gvSwipeAlternar() {
  const cat = gvCatalogo();
  if (GV.swipe.on) return gvSwipeCerrar();
  if (cat.climas.length < 2) {
    setStatusDibujo(gvT('faltan'), 'text-[10px] text-amber-400 px-1 leading-snug');
    return;
  }
  desactivarHerramientasActuales();
  const act = cat.climas.filter(c => GV.activas.has(c.id));
  GV.swipe.a = (act[0] || cat.climas[0]).id;
  GV.swipe.b = (act[1] || cat.climas.find(c => c.id !== GV.swipe.a)).id;
  GV.swipe.on = true;
  GV.swipe.pos = 0.5;
  setStatusDibujo(gvT('arrastre'), 'text-[10px] text-blue-400 font-semibold px-1');
  gvSwipeControles();
  gvSincronizar(true);
}

function gvSwipeCerrar() {
  GV.swipe.on = false;
  document.getElementById('gv-swipe')?.classList.add('hidden');
  document.getElementById('gv-swipe-ctl')?.classList.add('hidden');
  document.getElementById('btn-swipe')?.classList.remove('border-blue-500');
  setStatusDibujo(t('No active analysis tools'), 'text-[9px] text-slate-400 italic px-1');
  gvSwipeAplicar();
  gvSincronizar(true);
}

function gvSwipeElegir(lado, id) {
  if (lado === 'a') { if (id === GV.swipe.b) GV.swipe.b = GV.swipe.a; GV.swipe.a = id; }
  else { if (id === GV.swipe.a) GV.swipe.a = GV.swipe.b; GV.swipe.b = id; }
  gvSwipeControles();
  gvSincronizar(true);
}

/** Selección de las dos capas, solo entre las heredadas */
function gvSwipeControles() {
  const box = document.getElementById('gv-swipe-ctl');
  if (!box) return;
  if (!GV.swipe.on) { box.classList.add('hidden'); return; }
  const cat = gvCatalogo();
  if (!cat.climas.some(c => c.id === GV.swipe.a) || !cat.climas.some(c => c.id === GV.swipe.b)) {
    if (cat.climas.length < 2) return gvSwipeCerrar();
    GV.swipe.a = cat.climas[0].id; GV.swipe.b = cat.climas[1].id;
  }
  const sel = (lado, val) => `<label class="gv-swipe-sel"><span>${gvT(lado === 'a' ? 'izq' : 'der')}</span>
    <select onchange="gvSwipeElegir('${lado}', this.value)">${cat.climas.map(c => `<option value="${c.id}" ${c.id === val ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}</select></label>`;
  box.innerHTML = `${sel('a', GV.swipe.a)}${sel('b', GV.swipe.b)}
    <button type="button" class="gv-swipe-cerrar" onclick="gvSwipeCerrar()"><i class="fa-solid fa-xmark"></i> ${gvT('cerrar_cmp')}</button>`;
  box.classList.remove('hidden');
  document.getElementById('btn-swipe')?.classList.add('border-blue-500');
}

/** Pone la línea y recorta las dos capas en 2D (Leaflet) y en 3D (Cesium) */
function gvSwipeAplicar() {
  const linea = document.getElementById('gv-swipe');
  const on = GV.swipe.on;
  if (linea) linea.classList.toggle('hidden', !on);
  if (cesiumViewer) cesiumViewer.scene.splitPosition = on ? GV.swipe.pos : 0.5;
  if (!on) {
    ['gvSwipeA', 'gvSwipeB'].forEach(n => { const p = leafletMap?.getPane(n); if (p) p.style.clip = ''; });
    return;
  }
  const cat = gvCatalogo();
  const et = id => cat.climas.find(c => c.id === id)?.label || '';
  const ea = document.getElementById('gv-swipe-a'), eb = document.getElementById('gv-swipe-b');
  if (ea) ea.textContent = et(GV.swipe.a);
  if (eb) eb.textContent = et(GV.swipe.b);
  if (linea) linea.style.left = `${GV.swipe.pos * 100}%`;
  gvSwipeRecorte2D();
}

function gvSwipeRecorte2D() {
  if (!leafletMap || !GV.swipe.on) return;
  const pa = leafletMap.getPane('gvSwipeA'), pb = leafletMap.getPane('gvSwipeB');
  const tam = leafletMap.getSize();
  const nw = leafletMap.containerPointToLayerPoint([0, 0]), se = leafletMap.containerPointToLayerPoint(tam);
  const x = nw.x + tam.x * GV.swipe.pos;
  if (pa) pa.style.clip = `rect(${nw.y}px, ${x}px, ${se.y}px, ${nw.x}px)`;
  if (pb) pb.style.clip = `rect(${nw.y}px, ${se.x}px, ${se.y}px, ${x}px)`;
}

// Arrastre de la línea (mismo lugar en 2D y 3D)
(function () {
  let arrastrando = false;
  const mover = e => {
    if (!arrastrando) return;
    const caja = document.getElementById('maps-col')?.getBoundingClientRect();
    if (!caja) return;
    GV.swipe.pos = Math.min(0.98, Math.max(0.02, (e.clientX - caja.left) / caja.width));
    gvSwipeAplicar();
  };
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest || !e.target.closest('#gv-swipe .gv-swipe-mango, #gv-swipe .gv-swipe-linea')) return;
    arrastrando = true;
    e.preventDefault();
    document.getElementById('gv-swipe')?.classList.add('gv-arrastre');
  });
  document.addEventListener('pointermove', mover);
  document.addEventListener('pointerup', () => { arrastrando = false; document.getElementById('gv-swipe')?.classList.remove('gv-arrastre'); });
})();
// En 2D el recorte sigue al mapa cuando se mueve o se acerca
document.addEventListener('DOMContentLoaded', () => setTimeout(function enlazar() {
  if (!leafletMap) return setTimeout(enlazar, 500);
  leafletMap.on('move zoom resize viewreset zoomend moveend', gvSwipeRecorte2D);
}, 500));
// Al cambiar de idioma o de selección en el Climate VaR, se rehacen los selectores
(function () {
  const sinc = window.gvSincronizar;
  window.gvSincronizar = function () { const x = sinc.apply(this, arguments); if (GV.swipe.on) gvSwipeControles(); return x; };
})();

// =========================================================================
// SUAVIZADO DE LA CAPA CLIMÁTICA (remuestreo, como en ArcGIS): celdas, bilineal o bicúbico
// Se interpolan los VALORES (no los colores) entre los centros de las celdas; los bordes de la capa
// se difuminan según cuántas celdas vecinas tienen dato. Solo cambia la vista, no los datos.
// =========================================================================
function gvSuavizado() {
  const on = document.getElementById('climate-grid-smooth-on');
  if (on && !on.checked) return 'none';
  return document.getElementById('climate-grid-smooth')?.value || 'bilinear';
}

function gvCanvasGrilla(g, esc, proyeccion) {
  const modo = gvSuavizado();
  if (modo === 'none') return renderGridCanvas(g, esc, proyeccion);
  const nc = Math.round((g.lonMax - g.lonMin) / g.resLon) + 1, nr = Math.round((g.latMax - g.latMin) / g.resLat) + 1;
  const V = new Float64Array(nc * nr).fill(NaN);
  g.points.forEach(p => {
    const c = Math.round((p.lon - g.lonMin) / g.resLon), f = Math.round((p.lat - g.latMin) / g.resLat);
    if (c >= 0 && c < nc && f >= 0 && f < nr) V[f * nc + c] = p.value;
  });
  const val = (c, f) => (c < 0 || f < 0 || c >= nc || f >= nr) ? NaN : V[f * nc + c];
  const west = g.lonMin - g.resLon * 1.5, east = g.lonMax + g.resLon * 1.5;
  const south = Math.max(-89.9, g.latMin - g.resLat * 1.5), north = Math.min(89.9, g.latMax + g.resLat * 1.5);
  const W = Math.min(1400, Math.max(256, Math.round(nc * 24)));
  let H, latDe;
  if (proyeccion === 'merc') {
    const yN = mercY(north), yS = mercY(south);
    H = Math.max(1, Math.round(W * (yN - yS) / ((east - west) * Math.PI / 180)));
    latDe = y => { const m = yN - (y / H) * (yN - yS); return (2 * Math.atan(Math.exp(m)) - Math.PI / 2) * 180 / Math.PI; };
  } else {
    H = Math.max(1, Math.round(W * (north - south) / (east - west)));
    latDe = y => north - (y / H) * (north - south);
  }
  const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const fy = (latDe(y + 0.5) - g.latMin) / g.resLat;
    const f0 = Math.floor(fy), ty = fy - f0;
    for (let x = 0; x < W; x++) {
      const fx = ((west + (x + 0.5) / W * (east - west)) - g.lonMin) / g.resLon;
      const c0 = Math.floor(fx), tx = fx - c0;
      // Bilineal con pesos solo de las celdas que tienen dato; la suma de pesos da la transparencia del borde
      const q = [[c0, f0, (1 - tx) * (1 - ty)], [c0 + 1, f0, tx * (1 - ty)], [c0, f0 + 1, (1 - tx) * ty], [c0 + 1, f0 + 1, tx * ty]];
      let suma = 0, peso = 0;
      for (const [c, f, w] of q) { const v = val(c, f); if (!Number.isNaN(v)) { suma += v * w; peso += w; } }
      if (peso < 0.25) continue;
      let v = suma / peso;
      if (modo === 'bicubic') {   // Catmull-Rom 4x4 cuando las 16 celdas tienen dato
        const filas = [];
        let completo = true;
        for (let j = -1; j <= 2 && completo; j++) {
          const p = [-1, 0, 1, 2].map(i => val(c0 + i, f0 + j));
          if (p.some(Number.isNaN)) completo = false; else filas.push(cr(p[0], p[1], p[2], p[3], tx));
        }
        if (completo) v = cr(filas[0], filas[1], filas[2], filas[3], ty);
      }
      const rgb = esc.rgb(v);
      const k = (y * W + x) * 4;
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2];
      img.data[k + 3] = Math.round(255 * Math.min(1, peso * 1.6));
    }
  }
  ctx.putImageData(img, 0, 0);
  return { url: canvas.toDataURL('image/png'), west, east, south, north };
}
document.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('climate-grid-smooth'), on = document.getElementById('climate-grid-smooth-on');
  // Con el suavizado activo aparecen sus dos opciones; los bordes de celda solo tienen sentido sin suavizado
  const pintar = () => {
    const activo = gvSuavizado() !== 'none';
    sel?.classList.toggle('hidden', !activo);
    const b = document.getElementById('climate-grid-borders');
    if (b) { b.disabled = activo; b.closest('label')?.classList.toggle('opacity-40', activo); }
  };
  sel?.addEventListener('change', () => { pintar(); gvSincronizar(true); });
  on?.addEventListener('change', () => { pintar(); gvSincronizar(true); });
  pintar();
});
