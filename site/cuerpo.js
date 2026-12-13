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

  // Cada músculo con su forma anatómica y la dirección de sus fibras (ang, en grados: 90 = vertical).
  // m:1 dibuja también el del otro lado. Todo está calculado aquí, no hay imágenes de atlas.
  const M = (pts, m, ang) => ({ pts, d: suave(pts), mpts: m ? esp(pts) : null, m: m ? suave(esp(pts)) : null, ang: ang == null ? 90 : ang });
  const BLOQUE = (x, y, w, h, r) => ({ r: [x, y, w, h, r] });
  const DET = (pts, m) => ({ d: suave(pts), m: m ? suave(esp(pts)) : null });

  const FRENTE = {
    // Deltoides: nace en la clavícula y el acromion y baja a la tuberosidad del húmero.
    hombros: [M([[116, 73], [129, 77], [138, 89], [138, 107], [130, 119], [125, 101], [119, 83]], 1, 78)],
    // Pectoral mayor: abanico desde el esternón y la clavícula que se angosta hacia el brazo.
    pecho: [M([[101, 84], [113, 82], [123, 90], [128, 101], [120, 111], [109, 118], [101, 116]], 1, 18)],
    // Bíceps braquial, con el braquial asomando por el borde.
    biceps: [M([[126, 118], [135, 122], [139, 142], [135, 162], [128, 158], [125, 136]], 1, 82)],
    // Recto del abdomen (sus porciones) y oblicuo externo a los lados.
    core: [BLOQUE(89.6, 122, 9.7, 15, 3.5), BLOQUE(100.7, 122, 9.7, 15, 3.5),
      BLOQUE(90.3, 139, 9, 15, 3.5), BLOQUE(100.7, 139, 9, 15, 3.5),
      BLOQUE(91, 156, 8.3, 16, 3.5), BLOQUE(100.7, 156, 8.3, 16, 3.5),
      BLOQUE(92, 174, 7.3, 14, 3.5), BLOQUE(100.7, 174, 7.3, 14, 3.5),
      M([[110, 142], [118, 152], [119, 174], [113, 188], [109, 176], [108, 154]], 1, 62)],
    // Cuádriceps: recto femoral al centro, vasto lateral por fuera y vasto medial sobre la rodilla.
    cuadriceps: [M([[107, 222], [115, 230], [117, 262], [114, 292], [108, 300], [105, 268], [104, 240]], 1, 90),
      M([[117, 226], [126, 242], [126, 272], [120, 292], [115, 282], [116, 250]], 1, 76),
      M([[104, 272], [112, 282], [113, 302], [105, 305], [101, 290]], 1, 62)],
    // Aductores, en la cara interna del muslo.
    aductores: [M([[101, 220], [107, 232], [108, 262], [103, 284], [100, 262], [100, 230]], 1, 84)],
  };
  // Detalles anatómicos que no se tocan: dan contexto (serrato, sartorio, tibial anterior).
  FRENTE._det = [DET([[118, 124], [123, 128], [123, 134], [117, 132]], 1), DET([[119, 136], [124, 140], [124, 146], [118, 143]], 1),
    DET([[119, 198], [123, 204], [112, 250], [104, 292], [100, 302], [103, 290], [110, 248]], 1),
    DET([[106, 318], [112, 326], [114, 352], [110, 376], [106, 366], [105, 338]], 1)];

  const ESPALDA = {
    hombros: [M([[120, 75], [132, 80], [138, 102], [130, 120], [126, 102], [123, 84]], 1, 78)],
    // Espalda: trapecio (hasta media espalda), dorsal ancho, infraespinoso y lumbares.
    espalda: [M([[100, 56], [113, 62], [129, 80], [120, 96], [110, 120], [100, 138]], 1, 48),
      M([[100, 186], [117, 176], [127, 150], [129, 118], [123, 110], [115, 132], [106, 158], [100, 172]], 1, 52),
      M([[106, 106], [119, 108], [122, 120], [110, 123], [103, 114]], 1, 20),
      M([[101, 150], [110, 152], [113, 184], [101, 192]], 1, 90)],
    // Tríceps: cabeza larga y lateral.
    triceps: [M([[126, 112], [136, 116], [140, 140], [136, 162], [128, 157], [125, 132]], 1, 84)],
    // Glúteo mayor y, por arriba y afuera, el glúteo medio.
    gluteos: [M([[100, 190], [116, 192], [128, 209], [124, 229], [108, 233], [100, 221]], 1, 42),
      M([[117, 184], [127, 191], [130, 206], [120, 203], [115, 192]], 1, 70)],
    // Isquiotibiales: bíceps femoral por fuera, semitendinoso y semimembranoso por dentro.
    isquios: [M([[114, 230], [124, 240], [126, 268], [120, 294], [115, 288], [113, 256]], 1, 86),
      M([[104, 230], [112, 238], [112, 268], [108, 296], [103, 286], [102, 254]], 1, 86)],
    // Gemelos: las dos cabezas del gastrocnemio.
    gemelos: [M([[107, 316], [118, 323], [120, 347], [114, 365], [109, 353], [106, 333]], 1, 86),
      M([[102, 318], [108, 325], [109, 351], [104, 367], [100, 349], [100, 331]], 1, 86)],
  };
  // Detalles: surco de la columna, sóleo y tendón de Aquiles.
  ESPALDA._det = [DET([[99, 60], [101, 60], [101, 190], [99, 190]]),
    DET([[106, 352], [116, 350], [117, 372], [110, 382], [105, 374]], 1),
    DET([[106, 374], [111, 374], [112, 392], [107, 392]], 1)];

  const SVGNS = 'http://www.w3.org/2000/svg';
  function node(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  }
  // Fibras: líneas paralelas dentro de cada músculo, en la dirección en que corre.
  let uid = 0;
  function fibras(pts, ang, svg) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + 2;
    const g = node('g', { class: 'bd-fib', transform: 'rotate(' + (90 - ang).toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')' });
    for (let x = cx - r; x <= cx + r; x += 2.7) g.append(node('line', { x1: x.toFixed(1), y1: (cy - r).toFixed(1), x2: x.toFixed(1), y2: (cy + r).toFixed(1) }));
    return g;
  }
  function pieza(d, pts, ang, defs) {
    const id = 'bdm' + (++uid);
    const cp = node('clipPath', { id }); cp.append(node('path', { d })); defs.append(cp);
    const g = node('g', {});
    g.append(node('path', { d }));
    const fg = node('g', { 'clip-path': 'url(#' + id + ')' }); fg.append(fibras(pts, ang)); g.append(fg);
    return g;
  }
  function formas(list, defs) {
    const out = [];
    for (const f of list) {
      if (f.r) out.push(node('rect', { x: f.r[0], y: f.r[1], width: f.r[2], height: f.r[3], rx: f.r[4] }));
      else {
        out.push(pieza(f.d, f.pts, f.ang, defs));
        if (f.m) out.push(pieza(f.m, f.mpts, 180 - f.ang, defs));
      }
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
      if (key === '_det') {
        const dg = node('g', { class: 'bd-det' });
        for (const f of list) { dg.append(node('path', { d: f.d })); if (f.m) dg.append(node('path', { d: f.m })); }
        zonas.append(dg); continue;
      }
      const g = groups.find((x) => x.key === key);
      const n = (g ? g.week : 0), tiene = n > 0;
      const grp = node('g', {
        class: 'bd-z' + (tiene ? ' has' : '') + (state.sel === key ? ' sel' : ''),
        tabindex: '0', role: 'button',
        'aria-label': (g ? g.label : key) + ': ' + (n ? n + (n === 1 ? ' ejercicio esta semana' : ' ejercicios esta semana') : 'sin ejercicios esta semana'),
        'aria-pressed': state.sel === key ? 'true' : 'false',
      });
      grp.append(...formas(list, defs));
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
