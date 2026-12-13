/* Mi cuerpo: silueta de frente y espalda. Al tocar una zona se ven los ejercicios
   que Yohi dejó para esa zona. La silueta es un dibujo propio hecho con formas simples:
   no usa imágenes ni modelos externos, así que carga al instante en cualquier celular. */
(function () {
  /* La lámina anatómica es de Jo (ilustración propia de la marca). Encima van las zonas
     tocables: polígonos invisibles que, cuando hay ejercicios, tiñen el músculo de rosa. */
  const IMG = { frente: '/cuerpo-frente.webp', espalda: '/cuerpo-espalda.webp' };
  const VB = { w: 600, h: 1960, cx: 300 };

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
  const esp = (pts) => pts.map(([x, y]) => [2 * VB.cx - x, y]);
  // M(puntos, 1) = también el del otro lado.
  const M = (pts, m) => (m ? [suave(pts), suave(esp(pts))] : [suave(pts)]);
  const R = (x, y, w, h, r) => ({ r: [x, y, w, h, r] });

  // Zonas medidas sobre la propia lámina (lienzo 600×1960). Se define el lado izquierdo y se espeja.
  const FRENTE = {
    hombros: M([[74, 362], [118, 350], [152, 368], [168, 414], [162, 468], [124, 500], [86, 474], [64, 416]], 1),
    pecho: M([[196, 378], [250, 366], [298, 370], [298, 522], [238, 512], [196, 470], [186, 424]], 1),
    biceps: M([[74, 520], [128, 512], [146, 560], [142, 624], [110, 658], [74, 638], [60, 578]], 1),
    core: M([[236, 554], [298, 546], [298, 814], [238, 792], [222, 712], [222, 624]], 1),
    cuadriceps: M([[132, 904], [248, 896], [262, 1004], [258, 1130], [238, 1234], [204, 1292], [168, 1258], [146, 1140], [126, 1012]], 1),
    aductores: M([[252, 900], [294, 908], [298, 1040], [286, 1146], [258, 1152], [248, 1030]], 1),
  };
  const ESPALDA = {
    hombros: M([[70, 362], [120, 348], [158, 368], [172, 414], [164, 472], [118, 506], [76, 474], [58, 414]], 1),
    espalda: M([[300, 278], [242, 292], [176, 378], [154, 502], [182, 622], [206, 760], [232, 868], [300, 884]], 1),
    triceps: M([[64, 508], [126, 500], [142, 556], [138, 628], [104, 684], [66, 654], [54, 578]], 1),
    gluteos: M([[300, 838], [222, 850], [182, 902], [180, 992], [216, 1062], [300, 1084]], 1),
    isquios: M([[138, 1096], [262, 1092], [282, 1186], [274, 1296], [246, 1378], [196, 1388], [162, 1302], [132, 1198]], 1),
    gemelos: M([[162, 1406], [250, 1402], [264, 1482], [256, 1572], [228, 1648], [186, 1646], [152, 1562], [148, 1472]], 1),
  };

  const SVGNS = 'http://www.w3.org/2000/svg';
  function node(tag, attrs) {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  }

  /* Dibuja una vista: la lámina y encima las zonas. onPick(key) se llama al tocar una. */
  function view(lado, parts, groups, state, onPick) {
    const wrap = el('div', { class: 'bd-view' }), zonas = {};
    const img = el('img', { class: 'bd-img', src: IMG[lado], alt: '', width: String(VB.w), height: String(VB.h), draggable: 'false' });
    const svg = node('svg', { viewBox: '0 0 ' + VB.w + ' ' + VB.h, class: 'bd-ov', 'aria-hidden': 'true' });
    for (const [key, list] of Object.entries(parts)) {
      const g = groups.find((x) => x.key === key);
      const n = (g ? g.week : 0);
      const grp = node('g', {
        class: 'bd-z' + (n ? ' has' : '') + (state.sel === key ? ' sel' : ''),
        tabindex: '0', role: 'button',
        'aria-label': (g ? g.label : key) + ': ' + (n ? n + (n === 1 ? ' ejercicio esta semana' : ' ejercicios esta semana') : 'sin ejercicios esta semana'),
        'aria-pressed': state.sel === key ? 'true' : 'false',
      });
      for (const f of list) grp.append(f.r ? node('rect', { x: f.r[0], y: f.r[1], width: f.r[2], height: f.r[3], rx: f.r[4] }) : node('path', { d: f }));
      grp.addEventListener('click', () => onPick(key));
      grp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(key); } });
      svg.append(grp);
      zonas[key] = grp;
    }
    wrap.append(img, svg);
    return { wrap, zonas };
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
    const host3 = el('div', { class: 'b3-host' });
    flip.append(faceF, faceB); stage.append(flip, host3);
    let tres = null;  // cuerpo en 3D; si el aparato no puede, se queda la lámina que gira.
    const chipRow = el('div', { class: 'bd-chips' });
    const panel = el('div', { class: 'bd-panel' });
    const turnBtn = el('button', { class: 'btn ghost small bd-turn', type: 'button', onclick: () => (tres ? tres.girar(Math.PI) : girar(rot + 180)) }, 'Girar');
    const sideLab = el('span', { class: 'bd-side' }, 'Frente');
    const hint = el('p', { class: 'bd-hint muted' }, 'Arrastra el cuerpo para girarlo');

    // Giro: la figura da la vuelta de verdad. Se puede arrastrar con el dedo y al soltar
    // se acomoda sola al frente o a la espalda, el que quede más cerca.
    let rot = 0;
    const caras = {
      frente: view('frente', FRENTE, d.groups, state, pick),
      espalda: view('espalda', ESPALDA, d.groups, state, pick),
    };
    faceF.append(caras.frente.wrap); faceB.append(caras.espalda.wrap);
    const esEspalda = (deg) => { const a = ((deg % 360) + 360) % 360; return a > 90 && a < 270; };
    function aplicar(deg, suaveT) {
      rot = deg;
      flip.style.transition = suaveT ? '' : 'none';
      flip.style.transform = 'rotateY(' + deg.toFixed(1) + 'deg)';
      stage.style.setProperty('--bd-giro', Math.abs(Math.sin(deg * Math.PI / 180)).toFixed(3));
      const b = esEspalda(deg);
      if (b !== state.back) { state.back = b; draw(); }
    }
    const girar = (deg) => aplicar(deg, true);
    // Arrastre con el dedo o el mouse.
    let arr = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      arr = { x: e.clientX, y: e.clientY, rot, mov: false };
    });
    stage.addEventListener('pointermove', (e) => {
      if (!arr) return;
      const dx = e.clientX - arr.x;
      if (!arr.mov && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - arr.y)) { arr.mov = true; stage.setPointerCapture(e.pointerId); stage.classList.add('bd-drag'); }
      if (arr.mov) { e.preventDefault(); aplicar(arr.rot + dx * 0.75, false); }
    });
    const soltar = () => {
      if (!arr) return;
      const movio = arr.mov; arr = null;
      stage.classList.remove('bd-drag');
      if (movio) girar(Math.round(rot / 180) * 180);
    };
    stage.addEventListener('pointerup', soltar);
    stage.addEventListener('pointercancel', soltar);

    function draw() {
      for (const lado of ['frente', 'espalda']) {
        for (const [key, grp] of Object.entries(caras[lado].zonas)) {
          const g = d.groups.find((x) => x.key === key), n = g ? g.week : 0;
          grp.setAttribute('class', 'bd-z' + (n ? ' has' : '') + (state.sel === key ? ' sel' : ''));
          grp.setAttribute('aria-pressed', state.sel === key ? 'true' : 'false');
        }
      }
      if (tres) tres.pintar(d.groups, state.sel);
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
      if (state.sel && g && g.view && g.key !== 'otros' && (g.view === 'espalda') !== state.back) {
        if (tres) tres.aLado(g.view === 'espalda'); else girar(rot + 180);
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
    // El cuerpo es la lámina de Jo. El maniquí 3D queda guardado: con USAR_3D = true se enciende.
    const USAR_3D = false;
    if (USAR_3D && window.body3D) {
      window.body3D(host3, {
        onPick: pick,
        onLado: (b) => { if (b !== state.back) { state.back = b; draw(); } },
      }).then((api) => {
        tres = api; stage.classList.add('b3-on'); hint.textContent = 'Arrastra el cuerpo para girarlo 360°';
        api.pintar(d.groups, state.sel);
      }).catch(() => { /* se queda la lámina */ });
    }
    return el('section', { class: 'card bd' },
      el('div', { class: 'bd-top' },
        el('div', {}, el('span', { class: 'kick' }, 'Mi cuerpo'),
          el('h2', { style: 'margin:2px 0 0' }, '¿Qué entreno hoy?'),
          el('p', { class: 'muted', style: 'margin:4px 0 0;font-size:13.5px' }, 'Toca una zona y mira lo que Yohi te dejó ahí.')),
        el('div', { class: 'bd-turnbox' }, sideLab, turnBtn)),
      stage, hint, chipRow, panel);
  };
})();
