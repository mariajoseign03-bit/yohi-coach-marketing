/* Mi cuerpo: silueta de frente y espalda. Al tocar una zona se ven los ejercicios
   que Yohi dejó para esa zona. La silueta es un dibujo propio hecho con formas simples:
   no usa imágenes ni modelos externos, así que carga al instante en cualquier celular. */
(function () {
  // Silueta: media figura (lado derecho) de la cabeza a la entrepierna; la otra mitad es su espejo.
  // Se suaviza con curvas, así que el cuerpo se ve humano y no armado con cuadrados.
  const MEDIA = [[100, 8], [114, 24], [112, 46], [104, 56], [106, 62], [120, 67], [132, 82],
    [138, 104], [139, 132], [136, 170], [133, 200], [130, 214],
    [122, 212], [124, 186], [125, 152], [124, 122], [122, 96],
    [119, 120], [114, 150], [119, 172], [128, 198],
    [126, 222], [122, 252], [116, 292], [114, 308], [113, 334], [107, 372], [106, 392],
    [113, 402], [96, 404], [94, 392], [93, 340], [95, 300], [96, 252], [100, 220]];
  // Curva suave que pasa por todos los puntos (Catmull-Rom convertido a Bézier).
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
  const CUERPO = suave(MEDIA.concat(MEDIA.slice(1, -1).reverse().map(([x, y]) => [200 - x, y])));

  // Zonas tocables. Van recortadas dentro de la silueta, así que pueden ser formas simples.
  // r = rectángulo redondeado [x, y, ancho, alto, radio] · e = elipse [cx, cy, rx, ry]
  const FRENTE = {
    hombros: [['e', 72, 84, 18, 16], ['e', 128, 84, 18, 16]],
    pecho: [['r', 76, 76, 48, 42, 17]],
    biceps: [['e', 68, 120, 15, 32], ['e', 132, 120, 15, 32]],
    core: [['r', 82, 122, 36, 62, 15]],
    cuadriceps: [['e', 87, 254, 16, 46], ['e', 113, 254, 16, 46]],
    aductores: [['r', 93, 224, 14, 56, 7]],
  };
  const ESPALDA = {
    espalda: [['r', 76, 72, 48, 64, 18]],
    triceps: [['e', 68, 120, 15, 32], ['e', 132, 120, 15, 32]],
    gluteos: [['e', 100, 200, 28, 24]],
    isquios: [['e', 87, 258, 16, 44], ['e', 113, 258, 16, 44]],
    gemelos: [['e', 89, 340, 11, 32], ['e', 111, 340, 11, 32]],
  };

  const SVGNS = 'http://www.w3.org/2000/svg';
  function node(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  }
  function shape(s) {
    return s[0] === 'e'
      ? node('ellipse', { cx: s[1], cy: s[2], rx: s[3], ry: s[4] })
      : node('rect', { x: s[1], y: s[2], width: s[3], height: s[4], rx: s[5] });
  }

  /* Dibuja una vista. onPick(key) se llama al tocar una zona. */
  let clipN = 0;
  function view(parts, groups, state, onPick) {
    const svg = node('svg', { viewBox: '0 0 200 440', class: 'bd-svg', 'aria-hidden': 'true' });
    const id = 'bdclip' + (++clipN);
    const defs = node('defs', {}), cp = node('clipPath', { id });
    cp.append(node('path', { d: CUERPO })); defs.append(cp); svg.append(defs);
    svg.append(node('path', { d: CUERPO, class: 'bd-n' }));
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
      grp.append(...list.map(shape));
      grp.addEventListener('click', () => onPick(key));
      grp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(key); } });
      zonas.append(grp);
    }
    svg.append(node('path', { d: CUERPO, class: 'bd-edge' }));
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
