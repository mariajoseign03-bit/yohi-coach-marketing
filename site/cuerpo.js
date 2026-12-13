/* Mi cuerpo: silueta de frente y espalda. Al tocar una zona se ven los ejercicios
   que Yohi dejó para esa zona. La silueta es un dibujo propio hecho con formas simples:
   no usa imágenes ni modelos externos, así que carga al instante en cualquier celular. */
(function () {
  /* El cuerpo es la lámina de la marca, en ocho posiciones de giro. Encima van las zonas
     tocables de cada ángulo: al arrastrar, el cuerpo da la vuelta completa. */
  const VB = { w: 600, h: 1960, cx: 300 };
  const PASOS = [0, 45, 90, 135, 180, 225, 270, 315];
  const ARCH = { 0: '000', 45: '045', 90: '090', 135: '135', 180: '180', 225: '135', 270: '090', 315: '045' };
  const ESPEJO = { 225: 1, 270: 1, 315: 1 };
  const LADO = (a) => (a >= 135 && a <= 225 ? 'espalda' : 'frente');

  // Curva suave y cerrada que pasa por todos los puntos (Catmull-Rom convertido a Bézier).
  function suave(pts) {
    const n = pts.length, d = ['M' + pts[0][0] + ',' + pts[0][1]];
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], e = pts[(i + 2) % n];
      d.push('C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ',' + (b[1] + (c[1] - a[1]) / 6).toFixed(1)
        + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ',' + (c[1] - (e[1] - b[1]) / 6).toFixed(1)
        + ' ' + c[0] + ',' + c[1]);
    }
    return d.join(' ') + 'Z';
  }
  const SVGNS = 'http://www.w3.org/2000/svg';
  function node(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  }

  /* Una posición del giro: la foto y, encima, sus zonas. */
  function cuadro(ang, groups, state, onPick) {
    const arch = ARCH[ang], esp = !!ESPEJO[ang];
    const wrap = el('div', { class: 'bd-fr' + (esp ? ' esp' : '') }), zonas = {};
    wrap.append(el('img', { class: 'bd-img', src: '/cuerpo-' + arch + '.webp', alt: '', width: String(VB.w), height: String(VB.h), draggable: 'false' }));
    // El rosa de las zonas se recorta con la silueta de la propia foto, así no mancha el fondo.
    const recorte = 'url(/cuerpo-' + arch + '.webp)';
    const svg = node('svg', { viewBox: '0 0 ' + VB.w + ' ' + VB.h, class: 'bd-ov', 'aria-hidden': 'true',
      style: '-webkit-mask-image:' + recorte + ';mask-image:' + recorte });
    const datos = (window.CUERPO_ZONAS || {})[arch] || {};
    for (const [key, polis] of Object.entries(datos)) {
      const g = groups.find((x) => x.key === key), n = g ? g.week : 0;
      const grp = node('g', {
        class: 'bd-z' + (n ? ' has' : '') + (state.sel === key ? ' sel' : ''),
        tabindex: '0', role: 'button',
        'aria-label': (g ? g.label : key) + ': ' + (n ? n + (n === 1 ? ' ejercicio esta semana' : ' ejercicios esta semana') : 'sin ejercicios esta semana'),
        'aria-pressed': state.sel === key ? 'true' : 'false',
      });
      for (const p of polis) grp.append(node('path', { d: suave(p) }));
      grp.addEventListener('click', () => onPick(key));
      grp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(key); } });
      svg.append(grp);
      zonas[key] = grp;
    }
    wrap.append(svg);
    return { wrap, zonas };
  }

  const fmtW = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return d + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][m - 1]; };

  /* Tarjeta completa. d = respuesta de /api/body */
  window.bodyMap = function (d) {
    const state = { sel: null, back: false };
    const groups = d.groups.filter((g) => g.key !== 'otros');
    const otros = d.groups.find((g) => g.key === 'otros');
    const stage = el('div', { class: 'bd-stage' });
    const pista = el('div', { class: 'bd-tt' });
    stage.append(pista);
    const chipRow = el('div', { class: 'bd-chips' });
    const panel = el('div', { class: 'bd-panel' });
    const sideLab = el('span', { class: 'bd-side' }, 'Frente');
    const hint = el('p', { class: 'bd-hint muted' }, 'Arrastra el cuerpo para girarlo');
    const turnBtn = el('button', { class: 'btn ghost small bd-turn', type: 'button', onclick: () => anima(giro + 180) }, 'Girar');

    // Las ocho posiciones del giro, ya armadas; se muestra una a la vez.
    const cuadros = {};
    for (const a of PASOS) { cuadros[a] = cuadro(a, d.groups, state, pick); pista.append(cuadros[a].wrap); }
    let giro = 0, actual = -1, anim = null;
    const norm = (g) => ((g % 360) + 360) % 360;
    const pasoDe = (g) => PASOS[Math.round(norm(g) / 45) % 8];
    function mostrar(g) {
      giro = g;
      const a = pasoDe(g);
      if (a !== actual) {
        if (actual >= 0) cuadros[actual].wrap.classList.remove('on');
        cuadros[a].wrap.classList.add('on');
        actual = a;
        const b = LADO(a) === 'espalda';
        sideLab.textContent = a === 90 || a === 270 ? 'Perfil' : b ? 'Espalda' : 'Frente';
        if (b !== state.back) { state.back = b; draw(); }
      }
    }
    // Giro animado hasta una posición (para el botón y para saltar al otro lado).
    function anima(destino) {
      if (anim) cancelAnimationFrame(anim);
      const desde = giro, t0 = performance.now(), dur = 520;
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        mostrar(desde + (destino - desde) * e);
        anim = k < 1 ? requestAnimationFrame(paso) : null;
      };
      anim = requestAnimationFrame(paso);
    }
    // Arrastre: el cuerpo sigue el dedo y al soltar se acomoda en la posición más cercana.
    let arr = null;
    pista.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      arr = { x: e.clientX, y: e.clientY, giro, mov: false };
    });
    pista.addEventListener('pointermove', (e) => {
      if (!arr) return;
      const dx = e.clientX - arr.x;
      if (!arr.mov && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - arr.y)) { arr.mov = true; pista.setPointerCapture(e.pointerId); stage.classList.add('bd-drag'); }
      if (arr.mov) { e.preventDefault(); mostrar(arr.giro + dx * 0.75); }
    });
    const soltar = () => {
      if (!arr) return;
      const movio = arr.mov; arr = null;
      stage.classList.remove('bd-drag');
      if (movio) mostrar(Math.round(giro / 45) * 45);
    };
    pista.addEventListener('pointerup', soltar);
    pista.addEventListener('pointercancel', soltar);

    function draw() {
      for (const a of PASOS) {
        for (const [key, grp] of Object.entries(cuadros[a].zonas)) {
          const g = d.groups.find((x) => x.key === key), n = g ? g.week : 0;
          grp.setAttribute('class', 'bd-z' + (n ? ' has' : '') + (state.sel === key ? ' sel' : ''));
          grp.setAttribute('aria-pressed', state.sel === key ? 'true' : 'false');
        }
      }
      const vis = groups.filter((g) => g.view === (state.back ? 'espalda' : 'frente'));
      chipRow.replaceChildren(...vis.map((g) => el('button', {
        class: 'bd-chip' + (g.week ? ' has' : '') + (state.sel === g.key ? ' sel' : ''), type: 'button',
        'aria-pressed': state.sel === g.key ? 'true' : 'false', onclick: () => pick(g.key),
      }, g.label, g.week ? el('i', {}, String(g.week)) : '')),
      ...(otros && (otros.week || otros.hist) ? [el('button', { class: 'bd-chip' + (otros.week ? ' has' : '') + (state.sel === 'otros' ? ' sel' : ''), type: 'button', onclick: () => pick('otros') }, 'Otros', otros.week ? el('i', {}, String(otros.week)) : '')] : []));
    }

    function pick(key) {
      state.sel = state.sel === key ? null : key;
      const g = d.groups.find((x) => x.key === key);
      if (state.sel && g && g.view && g.key !== 'otros' && (g.view === 'espalda') !== state.back) {
        anima(giro + (g.view === 'espalda' ? 180 : -180));
      }
      draw(); fill();
      if (state.sel) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function exRow(e) {
      const meta = [e.sets + '×' + e.reps];
      if (e.target_load) meta.push(e.target_load + ' ' + (e.unit || 'kg'));
      if (e.target_rir != null && e.target_rir !== '') meta.push('RIR ' + e.target_rir);
      return el('div', { class: 'bd-row' },
        el('div', { style: 'min-width:0' }, el('strong', {}, e.name), e.day ? el('span', { class: 'bd-day' }, e.day) : ''),
        el('span', { class: 'bd-meta' }, meta.join(' · ')));
    }
    function histRow(h) {
      return el('div', { class: 'bd-row hist' },
        el('div', { style: 'min-width:0' }, el('strong', {}, h.name),
          el('span', { class: 'bd-day' }, 'última vez: semana del ' + fmtW(h.last_week))),
        el('span', { class: 'bd-meta' }, h.best ? String(h.best).replace('.', ',') + ' ' + h.unit : ''));
    }

    function fill() {
      if (!state.sel) {
        const n = d.week.length;
        panel.replaceChildren(el('p', { class: 'muted', style: 'margin:0' },
          n ? 'Toca una zona del cuerpo para ver qué te dejó Yohi ahí. Esta semana tienes ' + n + (n === 1 ? ' ejercicio.' : ' ejercicios.')
            : 'Toca una zona para ver los ejercicios que Yohi te ha dejado ahí.'));
        return;
      }
      const g = d.groups.find((x) => x.key === state.sel);
      const week = d.week.filter((e) => e.muscle === state.sel);
      const hist = d.history.filter((e) => e.muscle === state.sel);
      const kids = [el('div', { class: 'bd-head' }, el('h3', {}, g.label),
        el('button', { class: 'bd-x', type: 'button', 'aria-label': 'Cerrar', onclick: () => pick(state.sel) }, '✕'))];
      if (week.length) {
        kids.push(el('p', { class: 'bd-sub' }, 'En tu rutina' + (d.week_of ? ' de la semana del ' + fmtW(d.week_of) : '')));
        kids.push(el('div', { class: 'bd-list' }, ...week.map(exRow)));
      } else {
        kids.push(el('p', { class: 'bd-sub' }, 'Yohi no te dejó ejercicios de esta zona en tu rutina actual.'));
      }
      if (hist.length) {
        kids.push(el('p', { class: 'bd-sub mt' }, 'Antes has hecho'));
        kids.push(el('div', { class: 'bd-list' }, ...hist.slice(0, 12).map(histRow)));
        if (hist.length > 12) kids.push(el('p', { class: 'muted', style: 'margin:8px 0 0;font-size:12.5px' }, 'Y ' + (hist.length - 12) + ' más.'));
      }
      if (week.length) kids.push(el('a', { class: 'btn small', href: '#rutina', style: 'margin-top:12px' }, 'Ir a mi rutina'));
      panel.replaceChildren(...kids);
    }

    draw(); fill();
    mostrar(0);
    return el('section', { class: 'card bd' },
      el('div', { class: 'bd-top' },
        el('div', {}, el('span', { class: 'kick' }, 'Mi cuerpo'),
          el('h2', { style: 'margin:2px 0 0' }, '¿Qué entreno hoy?'),
          el('p', { class: 'muted', style: 'margin:4px 0 0;font-size:13.5px' }, 'Toca una zona y mira lo que Yohi te dejó ahí.')),
        el('div', { class: 'bd-turnbox' }, sideLab, turnBtn)),
      stage, hint, chipRow, panel);
  };
})();
