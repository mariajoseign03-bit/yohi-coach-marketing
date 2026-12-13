/* Mi cuerpo: silueta de frente y espalda. Al tocar una zona se ven los ejercicios
   que Yohi dejó para esa zona. La silueta es un dibujo propio hecho con formas simples:
   no usa imágenes ni modelos externos, así que carga al instante en cualquier celular. */
(function () {
  /* Dibujo anatómico propio: tronco y piernas en una pieza, los brazos aparte,
     y encima cada músculo con su forma real (deltoides, pectorales, dorsal, glúteos…).
     Todo son curvas calculadas aquí: no hay imágenes ni modelos externos. */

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
  const esp = (pts) => pts.map(([x, y]) => [200 - x, y]);          // espejo
  const cerrar = (mitad) => mitad.concat(esp(mitad.slice(1, -1)).reverse()); // media figura → figura entera

  // Tronco, cabeza y piernas (mitad derecha, de la coronilla a la entrepierna).
  const TRONCO = [[100, 8], [113, 25], [111, 48], [104, 58], [108, 65], [123, 70], [133, 84],
    [130, 104], [125, 128], [120, 154], [124, 176], [129, 198],
    [128, 232], [124, 268], [121, 305], [120, 322], [120, 340], [113, 374], [112, 392],
    [118, 403], [103, 404], [104, 392], [105, 340], [104, 305], [103, 254], [100, 218]];
  // Un brazo (el derecho), de hombro a mano.
  const BRAZO = [[123, 67], [139, 86], [143, 112], [142, 142], [138, 178], [135, 206],
    [134, 220], [125, 222], [123, 208], [126, 178], [129, 144], [132, 110], [131, 86]];
  const D_TRONCO = suave(cerrar(TRONCO)), D_BRAZO_D = suave(BRAZO), D_BRAZO_I = suave(esp(BRAZO));
  const PIEZAS = [D_TRONCO, D_BRAZO_D, D_BRAZO_I];

  // Músculos. m:1 = se dibuja también su espejo. Cada uno lleva la forma real del músculo.
  const M = (pts, m) => ({ d: suave(pts), m: m ? suave(esp(pts)) : null });
  const BLOQUE = (x, y, w, h, r) => ({ r: [x, y, w, h, r] });

  const FRENTE = {
    // Deltoides: el casquete del hombro.
    hombros: [M([[121, 69], [134, 78], [141, 98], [137, 114], [129, 108], [124, 88]], 1)],
    // Pectorales: dos abanicos que nacen en el esternón.
    pecho: [M([[101, 80], [117, 81], [127, 92], [126, 110], [114, 119], [101, 118]], 1)],
    biceps: [M([[128, 116], [138, 120], [141, 140], [137, 160], [129, 155], [127, 134]], 1)],
    // Abdomen: el recto (los “cuadritos”) y los oblicuos a los lados.
    core: [BLOQUE(90, 124, 9.5, 15, 3.5), BLOQUE(100.5, 124, 9.5, 15, 3.5),
      BLOQUE(89.5, 142, 10.5, 15, 3.5), BLOQUE(100, 142, 10.5, 15, 3.5),
      BLOQUE(89, 160, 11, 17, 3.5), BLOQUE(100, 160, 11, 17, 3.5),
      M([[112, 136], [120, 146], [121, 170], [115, 186], [111, 172], [110, 146]], 1)],
    // Cuádriceps: el recto femoral y, junto a la rodilla, el vasto interno.
    cuadriceps: [M([[106, 224], [120, 232], [126, 258], [122, 288], [114, 302], [108, 276], [105, 248]], 1),
      M([[105, 276], [113, 284], [114, 302], [107, 305], [103, 292]], 1)],
    aductores: [M([[101, 224], [107, 234], [108, 266], [103, 286], [100, 266], [100, 234]], 1)],
  };
  const ESPALDA = {
    hombros: [M([[121, 69], [134, 78], [141, 98], [137, 114], [129, 108], [124, 88]], 1)],
    // Espalda: trapecio (el rombo de arriba), dorsal ancho (la V) y lumbares.
    espalda: [M([[100, 58], [120, 69], [131, 86], [118, 108], [100, 120]], 1),
      M([[129, 100], [132, 120], [126, 146], [114, 160], [109, 142], [115, 116], [122, 104]], 1),
      M([[100, 154], [112, 156], [116, 180], [100, 190]], 1)],
    triceps: [M([[128, 112], [139, 116], [142, 140], [137, 162], [129, 157], [127, 132]], 1)],
    gluteos: [M([[100, 190], [118, 193], [129, 207], [125, 225], [110, 230], [100, 218]], 1)],
    isquios: [M([[106, 228], [121, 236], [127, 262], [122, 292], [114, 300], [108, 270]], 1)],
    gemelos: [M([[107, 318], [118, 324], [120, 348], [114, 368], [108, 356], [106, 334]], 1),
      M([[103, 320], [108, 326], [109, 350], [104, 366], [101, 348], [101, 332]], 1)],
  };

  const SVGNS = 'http://www.w3.org/2000/svg';
  function node(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  }
  function formas(list) {
    const out = [];
    for (const f of list) {
      if (f.r) out.push(node('rect', { x: f.r[0], y: f.r[1], width: f.r[2], height: f.r[3], rx: f.r[4] }));
      else { out.push(node('path', { d: f.d })); if (f.m) out.push(node('path', { d: f.m })); }
    }
    return out;
  }

  let clipN = 0;
  /* Dibuja una vista. onPick(key) se llama al tocar un músculo. */
  function view(parts, groups, state, onPick) {
    const svg = node('svg', { viewBox: '0 0 200 440', class: 'bd-svg', 'aria-hidden': 'true' });
    const id = 'bdclip' + (++clipN);
    const defs = node('defs', {}), cp = node('clipPath', { id });
    PIEZAS.forEach((d) => cp.append(node('path', { d })));
    defs.append(cp); svg.append(defs);
    PIEZAS.forEach((d) => svg.append(node('path', { d, class: 'bd-n' })));
    const zonas = node('g', { 'clip-path': 'url(#' + id + ')' });
    svg.append(zonas);
    for (const [key, list] of Object.entries(parts)) {
      const g = groups.find((x) => x.key === key);
      const n = (g ? g.week : 0), tiene = n > 0;
      const grp = node('g', {
        class: 'bd-z' + (tiene ? ' has' : '') + (state.sel === key ? ' sel' : ''),
        tabindex: '0', role: 'button',
        'aria-label': (g ? g.label : key) + ': ' + (n ? n + (n === 1 ? ' ejercicio esta semana' : ' ejercicios esta semana') : 'sin ejercicios esta semana'),
        'aria-pressed': state.sel === key ? 'true' : 'false',
      });
      grp.append(...formas(list));
      grp.addEventListener('click', () => onPick(key));
      grp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(key); } });
      zonas.append(grp);
    }
    PIEZAS.forEach((d) => svg.append(node('path', { d, class: 'bd-edge' })));
    return svg;
  }

  const fmtW = (iso) => { if (!iso) return ''; const [y, m, d] = iso.split('-').map(Number); return d + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][m - 1]; };

  /* Tarjeta completa. d = respuesta de /api/body */
  window.bodyMap = function (d) {
    const state = { sel: null, back: false };
    const groups = d.groups.filter((g) => g.key !== 'otros');
    const otros = d.groups.find((g) => g.key === 'otros');
    const stage = el('div', { class: 'bd-stage' });
    const flip = el('div', { class: 'bd-flip' });
    const faceF = el('div', { class: 'bd-face' }), faceB = el('div', { class: 'bd-face bd-back' });
    flip.append(faceF, faceB); stage.append(flip);
    const chipRow = el('div', { class: 'bd-chips' });
    const panel = el('div', { class: 'bd-panel' });
    const turnBtn = el('button', { class: 'btn ghost small bd-turn', type: 'button', onclick: () => { state.back = !state.back; flip.classList.toggle('back', state.back); draw(); } }, 'Girar');
    const sideLab = el('span', { class: 'bd-side' }, 'Frente');

    function draw() {
      faceF.replaceChildren(view(FRENTE, d.groups, state, pick));
      faceB.replaceChildren(view(ESPALDA, d.groups, state, pick));
      sideLab.textContent = state.back ? 'Espalda' : 'Frente';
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
      if (state.sel && g && g.view && g.key !== 'otros' && (g.view === 'espalda') !== state.back) { state.back = g.view === 'espalda'; flip.classList.toggle('back', state.back); }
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
    return el('section', { class: 'card bd' },
      el('div', { class: 'bd-top' },
        el('div', {}, el('span', { class: 'kick' }, 'Mi cuerpo'),
          el('h2', { style: 'margin:2px 0 0' }, '¿Qué entreno hoy?'),
          el('p', { class: 'muted', style: 'margin:4px 0 0;font-size:13.5px' }, 'Toca una zona y mira lo que Yohi te dejó ahí.')),
        el('div', { class: 'bd-turnbox' }, sideLab, turnBtn)),
      stage, chipRow, panel);
  };
})();
