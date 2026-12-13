/* Resumen diario compartible.
   Dibuja en el teléfono de la alumna una imagen 1080×1920 (formato historia) con lo que entrenó ese día.
   No se sube nada a ningún servidor: la imagen existe solo si ella toca «Compartir» o «Guardar».
   Solo lleva datos de entrenamiento (series, kilos, récords); nunca medidas del cuerpo ni datos de salud. */
(function () {
  const W = 1080, H = 1920, M = 80; // lienzo y margen lateral
  // Guardado hasta que Yohi lo autorice. Poner los dos en true para encenderlo:
  // resumenCardActivo muestra la tarjeta; FOTO agrega el poner una foto propia.
  window.resumenCardActivo = false;
  const FOTO = false;
  const DIAS = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
  const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const ANTON = 'Anton, Impact, "Arial Narrow", sans-serif', MONT = 'Montserrat, system-ui, -apple-system, sans-serif', SCRIPT = 'Yellowtail, cursive';

  // Estilos que puede elegir la alumna. Todos mantienen la estructura y el logo de la marca;
  // cambia el fondo y el color de acento. ORDEN es el que se ve en el portal.
  const THEMES = {
    negro: { name: 'Negro', bg: '#0B0B0B', fg: '#FFF9FC', muted: '#A7A7A7', accent: '#FF4FA3', accentText: '#FF6DB4', head: '#FF4FA3', accentRGB: '255,79,163', bgRGB: '11,11,11', shadow: 'rgba(0,0,0,.6)', fadeMid: 'rgba(104,16,60,.9)', line: 'rgba(255,214,232,.18)', dot: 'rgba(255,214,232,.22)', onAccent: '#0B0B0B', pillBg: '#F2C76E', pillInk: '#0B0B0B', spark: '#FF6DB4' },
    rosa: { name: 'Rosa', light: true, bg: '#FFD9EA', bgTop: '#FFE6F1', bgBot: '#FFCCE3', fg: '#0B0B0B', muted: 'rgba(11,11,11,.58)', accent: '#FF4FA3', accentText: '#D1146F', kickInk: '#A30E55', head: '#0B0B0B', accentRGB: '255,79,163', bgRGB: '255,216,233', shadow: 'rgba(255,255,255,.85)', fadeMid: 'rgba(255,145,197,.86)', line: 'rgba(11,11,11,.16)', dot: 'rgba(11,11,11,.2)', onAccent: '#0B0B0B', pillBg: '#0B0B0B', pillInk: '#F2C76E', spark: '#FF4FA3' },
    azul: { name: 'Azul', bg: '#08122B', fg: '#F2F7FF', muted: '#9DB0D0', accent: '#4FA8FF', accentText: '#7FC2FF', head: '#4FA8FF', accentRGB: '79,168,255', bgRGB: '8,18,43', shadow: 'rgba(0,0,0,.6)', fadeMid: 'rgba(16,58,120,.9)', line: 'rgba(214,232,255,.18)', dot: 'rgba(214,232,255,.22)', onAccent: '#08122B', pillBg: '#F2C76E', pillInk: '#0B0B0B', spark: '#7FC2FF' },
    verde: { name: 'Verde', bg: '#06160F', fg: '#F2FFF8', muted: '#9BC2AE', accent: '#3DDC97', accentText: '#6FE9B6', head: '#3DDC97', accentRGB: '61,220,151', bgRGB: '6,22,15', shadow: 'rgba(0,0,0,.6)', fadeMid: 'rgba(12,82,56,.9)', line: 'rgba(214,255,235,.18)', dot: 'rgba(214,255,235,.22)', onAccent: '#06160F', pillBg: '#F2C76E', pillInk: '#0B0B0B', spark: '#6FE9B6' },
    morado: { name: 'Morado', bg: '#140A26', fg: '#F8F2FF', muted: '#B2A2CC', accent: '#A86BFF', accentText: '#C79BFF', head: '#A86BFF', accentRGB: '168,107,255', bgRGB: '20,10,38', shadow: 'rgba(0,0,0,.6)', fadeMid: 'rgba(66,26,124,.9)', line: 'rgba(235,214,255,.18)', dot: 'rgba(235,214,255,.22)', onAccent: '#140A26', pillBg: '#F2C76E', pillInk: '#0B0B0B', spark: '#C79BFF' },
  };
  const ORDEN = ['negro', 'rosa', 'azul', 'verde', 'morado'];
  const nfmt = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });
  const rcN = (v) => nfmt.format(v);

  function loadImg(src) {
    return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  }
  async function loadFonts() {
    const sample = 'ÁÉÍÓÚÑáéíóúñ¡·×0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    try {
      await Promise.all(['400 100px Anton', '600 30px Montserrat', '700 30px Montserrat', '800 30px Montserrat', '400 100px Yellowtail'].map((f) => document.fonts.load(f, sample)));
    } catch { /* si una fuente no carga, se usa la de respaldo */ }
  }
  let assets = null;
  async function getAssets() {
    if (!assets) assets = Promise.all([loadImg('/yohi-timer.webp'), loadImg('/logo-yohi.webp'), loadFonts()]).then(([char, logo]) => ({ char, logo }));
    return assets;
  }

  // ---- utilidades de dibujo ----
  function spark(ctx, x, y, r, color, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); const b = a + Math.PI / 4; ctx.lineTo(Math.cos(b) * r * 0.28, Math.sin(b) * r * 0.28); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function star(ctx, x, y, r, color) {
    ctx.save(); ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function glow(ctx, x, y, r, rgb, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // Texto con espacio entre letras (no todos los celulares soportan ctx.letterSpacing).
  function spaced(ctx, text, x, y, sp, align) {
    const chars = [...text], widths = chars.map((c) => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + sp * (chars.length - 1);
    let cx = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
    const prev = ctx.textAlign; ctx.textAlign = 'left';
    chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + sp; });
    ctx.textAlign = prev; return total;
  }
  function fitText(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text; while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t.trim() + '…';
  }
  // Foto de la alumna: ocupa la parte de arriba y se funde con el fondo, para que el texto se lea siempre.
  const PH = 980; // alto del área de la foto
  function drawPhoto(ctx, im, pos, T) {
    const sc = Math.max(W / im.width, PH / im.height), dw = im.width * sc, dh = im.height * sc;
    const overX = dw - W, overY = dh - PH, f = Math.min(1, Math.max(0, pos == null ? 0.5 : pos));
    // La barra «Mover la foto» corre el lado que sobra (arriba-abajo o lado a lado).
    const dx = overX > overY ? -overX * f : -overX / 2, dy = overX > overY ? -overY / 2 : -overY * f;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, PH); ctx.clip();
    ctx.drawImage(im, dx, dy, dw, dh);
    // Un velo del color del estilo, para que la foto combine y no quede fría.
    ctx.fillStyle = 'rgba(' + T.accentRGB + ',.14)'; ctx.fillRect(0, 0, W, PH);
    // Velo oscuro arriba: así el encabezado, que va en blanco, se lee sobre cualquier foto.
    let g = ctx.createLinearGradient(0, 0, 0, 400);
    g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.6, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 400);
    // El difuminado de abajo pasa por el color del estilo antes de llegar al fondo.
    g = ctx.createLinearGradient(0, 430, 0, PH);
    g.addColorStop(0, 'rgba(' + T.accentRGB + ',0)'); g.addColorStop(0.36, 'rgba(' + T.accentRGB + ',.34)'); g.addColorStop(0.7, T.fadeMid); g.addColorStop(1, 'rgba(' + T.bgRGB + ',1)');
    ctx.fillStyle = g; ctx.fillRect(0, 430, W, PH - 430);
    ctx.restore();
  }
  const dateLabel = (iso) => { const [y, m, d] = iso.split('-').map(Number); return DIAS[new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay()] + ' ' + d + ' DE ' + MESES[m - 1]; };

  /* Dibuja la tarjeta. s = resumen del día (/api/day-summary); o = { name, theme, photo, photoPos } */
  async function render(s, o) {
    const { char, logo } = await getAssets();
    const T = THEMES[o.theme] || THEMES.negro;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.textBaseline = 'alphabetic';

    // fondo
    if (T.light) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.bgTop); g.addColorStop(1, T.bgBot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      glow(ctx, 540, -80, 900, '255,255,255', 0.5); glow(ctx, 1150, 1960, 820, T.accentRGB, 0.2);
    } else {
      ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
      glow(ctx, 540, -60, 1000, T.accentRGB, 0.26); glow(ctx, 1160, 1960, 820, T.accentRGB, 0.18); glow(ctx, -140, 980, 640, T.accentRGB, 0.1);
    }
    const photo = o.photo || null;
    [[1000, 318, 16, 0.7], [40, 690, 12, 0.5], [1040, 960, 24, 0.8], [1044, 1500, 14, 0.5], [560, 1870, 12, 0.5]]
      .filter(([, py]) => !photo || py > PH + 40).forEach(([x, y, r, a]) => spark(ctx, x, y, r, T.spark, a));

    // Con foto, la foto es la protagonista; sin foto, el personaje de YOHI.
    if (photo) drawPhoto(ctx, photo, o.photoPos, T);
    else if (char) { const ch = 470, cw = ch * char.width / char.height; ctx.drawImage(char, W - cw - 28, 392, cw, ch); }

    // cabecera: logo redondo + marca. Sobre una foto lleva un halo para que se lea igual.
    let y = 250;
    const halo = (col) => { ctx.shadowColor = col || 'transparent'; ctx.shadowBlur = col ? 22 : 0; };
    halo(photo ? 'rgba(0,0,0,.7)' : null);
    if (logo) {
      ctx.save(); ctx.beginPath(); ctx.arc(M + 52, y + 52, 52, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(logo, M - 2, y - 2, 108, 108); ctx.restore();
      ctx.lineWidth = 4; ctx.strokeStyle = T.accent; ctx.beginPath(); ctx.arc(M + 52, y + 52, 52, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = photo ? '#FFF9FC' : T.fg; ctx.font = '400 46px ' + ANTON; ctx.textAlign = 'left'; spaced(ctx, 'YOHI COACH', M + 132, y + 58, 3, 'left');
    ctx.fillStyle = photo ? (T.light ? '#FFD6E8' : T.accentText) : (T.kickInk || T.accentText); ctx.font = '800 23px ' + MONT; spaced(ctx, 'RESUMEN DEL DÍA', M + 132, y + 96, 5, 'left');
    halo(null);

    // fecha, nombre y titular
    const who = o.name || (s.isToday ? 'Hoy' : 'Mi entreno');
    if (photo) {
      y = 862;
      halo(T.shadow);
      ctx.fillStyle = T.muted; ctx.font = '700 27px ' + MONT; spaced(ctx, dateLabel(s.day), M, y, 3, 'left');
      halo(null);
      y += 110;
      ctx.fillStyle = T.accentText; ctx.font = '400 116px ' + SCRIPT; ctx.textAlign = 'left';
      ctx.fillText(fitText(ctx, who, 720), M, y);
      y += 128;
      ctx.fillStyle = T.fg; ctx.font = '400 104px ' + ANTON; ctx.fillText('DÍA DE ', M, y);
      ctx.fillStyle = T.head; ctx.fillText('ENTRENO', M + ctx.measureText('DÍA DE ').width, y);
      y += 34;
    } else {
      y += 190;
      ctx.fillStyle = T.muted; ctx.font = '700 27px ' + MONT; spaced(ctx, dateLabel(s.day), M, y, 3, 'left');
      y += 112;
      ctx.fillStyle = T.accentText; ctx.font = '400 120px ' + SCRIPT; ctx.textAlign = 'left';
      ctx.fillText(fitText(ctx, who, 520), M, y);
      y += 168;
      ctx.fillStyle = T.fg; ctx.font = '400 132px ' + ANTON; ctx.fillText('DÍA DE', M, y);
      y += 128;
      ctx.fillStyle = T.head; ctx.fillText('ENTRENO', M, y);
      y += 40;
    }

    // récords personales
    if (s.prs > 0) {
      const txt = s.prs === 1 ? 'NUEVO RÉCORD PERSONAL' : s.prs + ' RÉCORDS PERSONALES';
      ctx.font = '400 32px ' + ANTON; const tw = spaced(ctx, txt, -9999, -9999, 2, 'left'), pw = tw + 112;
      ctx.fillStyle = T.pillBg; rrect(ctx, M, y, pw, 66, 33); ctx.fill();
      star(ctx, M + 40, y + 34, 16, T.pillInk); ctx.fillStyle = T.pillInk; ctx.font = '400 32px ' + ANTON; spaced(ctx, txt, M + 72, y + 46, 2, 'left');
      y += 66;
    }

    // tres cifras
    y += 50;
    const stats = [[String(s.totals.sets), 'SERIES'], [String(s.totals.exercises), s.totals.exercises === 1 ? 'EJERCICIO' : 'EJERCICIOS'],
      s.totals.volumeKg > 0 ? [rcN(s.totals.volumeKg), 'KG MOVIDOS'] : [rcN(s.totals.reps), 'REPETICIONES']];
    const cw3 = (W - M * 2) / 3;
    stats.forEach(([n, lab], i) => {
      const x = M + i * cw3 + (i ? 28 : 0);
      ctx.fillStyle = T.fg; ctx.font = '400 96px ' + ANTON; ctx.textAlign = 'left'; ctx.fillText(n, x, y + 90);
      ctx.fillStyle = T.muted; ctx.font = '800 22px ' + MONT; spaced(ctx, lab, x, y + 128, 4, 'left');
      if (i) { ctx.fillStyle = T.line; ctx.fillRect(M + i * cw3 - 1, y + 10, 2, 120); }
    });
    y += 160;
    ctx.fillStyle = T.line; ctx.fillRect(M, y, W - M * 2, 2);

    // ejercicios (primero los récords)
    const list = [...s.exercises].sort((a, b) => (b.pr ? 1 : 0) - (a.pr ? 1 : 0)), MAXR = photo ? 2 : 3, rowH = 74;
    y += 14;
    list.slice(0, MAXR).forEach((e) => {
      const best = e.bestKg ? rcN(e.bestKg) + ' ' + e.unit + ' x ' + e.bestReps : e.bestReps + ' reps';
      ctx.font = '400 40px ' + ANTON; ctx.textAlign = 'right'; ctx.fillStyle = T.fg; ctx.fillText(best, W - M, y + 48);
      const bw = ctx.measureText(best).width; let right = W - M - bw - 18;
      if (e.pr) {
        const cwid = 66; ctx.fillStyle = T.pillBg; rrect(ctx, right - cwid, y + 14, cwid, 40, 20); ctx.fill();
        ctx.fillStyle = T.pillInk; ctx.font = '400 26px ' + ANTON; ctx.textAlign = 'center'; ctx.fillText('PR', right - cwid / 2, y + 43); right -= cwid + 16;
      }
      ctx.textAlign = 'left'; ctx.fillStyle = T.fg; ctx.font = '700 31px ' + MONT; ctx.fillText(fitText(ctx, e.name, right - M), M, y + 38);
      ctx.fillStyle = T.muted; ctx.font = '600 22px ' + MONT; ctx.fillText(e.sets + (e.sets === 1 ? ' serie' : ' series'), M, y + 64);
      y += rowH;
    });
    if (list.length > MAXR) { ctx.fillStyle = T.muted; ctx.font = '700 24px ' + MONT; ctx.textAlign = 'left'; ctx.fillText('+ ' + (list.length - MAXR) + (list.length - MAXR === 1 ? ' ejercicio más' : ' ejercicios más'), M, y + 30); y += 44; }

    // semana: días entrenados (con foto se deja fuera, para que el pie no quede tapado por la barra de Instagram)
    y += 26;
    const dow = (new Date(s.day + 'T12:00:00Z').getUTCDay() + 6) % 7, step = (W - M * 2 - 64) / 6;
    if (!photo) 'LMMJVSD'.split('').forEach((l, i) => {
      const cx = M + 32 + i * step, cy = y + 32, on = s.weekDays.includes(i);
      ctx.beginPath(); ctx.arc(cx, cy, 31, 0, Math.PI * 2);
      if (on) { ctx.fillStyle = T.accent; ctx.fill(); ctx.strokeStyle = T.onAccent; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(cx - 12, cy + 1); ctx.lineTo(cx - 3, cy + 10); ctx.lineTo(cx + 13, cy - 9); ctx.stroke(); }
      else { ctx.lineWidth = 3; ctx.strokeStyle = T.dot; ctx.stroke(); ctx.fillStyle = T.muted; ctx.font = '800 24px ' + MONT; ctx.textAlign = 'center'; ctx.fillText(l, cx, cy + 9); }
      if (i === dow) { ctx.beginPath(); ctx.arc(cx, cy, 39, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = T.accentText; ctx.stroke(); }
    });
    y += photo ? 24 : 64 + 50;
    ctx.fillStyle = T.fg; ctx.font = '800 23px ' + MONT; ctx.textAlign = 'left';
    spaced(ctx, 'ENTRENO N.º ' + s.monthNum + ' DEL MES', M, y, 3, 'left');
    if (s.streak > 0) spaced(ctx, s.streak + (s.streak === 1 ? ' SEMANA SEGUIDA' : ' SEMANAS SEGUIDAS'), W - M, y, 3, 'right');

    // pie
    y += 70;
    ctx.fillStyle = T.accentText; ctx.font = '400 34px ' + ANTON; spaced(ctx, '@YOHI.COACH', M, y, 3, 'left');
    ctx.fillStyle = T.muted; ctx.font = '700 23px ' + MONT; spaced(ctx, 'YOHICOACH.CL', W - M, y - 2, 3, 'right');
    return cv;
  }

  const toBlob = (cv) => new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento: no pasa nada */ } },
  };

  function caption(s) {
    const bits = [s.totals.sets + ' series'];
    if (s.totals.volumeKg > 0) bits.push(rcN(s.totals.volumeKg) + ' kg movidos');
    if (s.prs > 0) bits.push(s.prs === 1 ? '1 récord personal' : s.prs + ' récords personales');
    return 'Entrenando con propósito 💗\n' + bits.join(' · ') + '\n@yohi.coach · yohicoach.cl';
  }

  // Abre la foto que eligió o sacó la alumna y la achica, para que el teléfono no se quede sin memoria.
  // La foto nunca sale del teléfono: no se sube a ningún servidor.
  async function openPhoto(file) {
    let src = null;
    if (window.createImageBitmap) { try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { src = null; } }
    if (!src) {
      const u = URL.createObjectURL(file);
      try { src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('no se pudo abrir')); i.src = u; }); }
      finally { setTimeout(() => URL.revokeObjectURL(u), 4000); }
    }
    const MAX = 1600, sc = Math.min(1, MAX / Math.max(src.width, src.height));
    if (sc === 1) return src;
    const c = document.createElement('canvas'); c.width = Math.round(src.width * sc); c.height = Math.round(src.height * sc);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    return c;
  }

  /* Tarjeta del portal: vista previa + foto + estilo + nombre + compartir/guardar. */
  window.resumenCard = function (s, firstName) {
    let theme = store.get('yohi_share_theme', 'negro'); if (!THEMES[theme]) theme = 'negro';
    let showName = store.get('yohi_share_name', '1') === '1';
    let blob = null, url = '', seq = 0, photo = null, photoPos = 0.5;
    const img = el('img', { class: 'rc-img', alt: 'Vista previa de tu resumen del día para compartir', width: '270', height: '480' });
    const status = el('p', { class: 'rc-status muted', role: 'status' }, '');
    const themeBtns = {};
    const nameBox = el('input', { type: 'checkbox', id: 'rc-name' }); nameBox.checked = showName;

    async function paint() {
      const my = ++seq; img.classList.add('busy');
      const cv = await render(s, { name: showName ? firstName : '', theme, photo, photoPos });
      const b = await toBlob(cv);
      if (my !== seq) return;
      if (url) URL.revokeObjectURL(url);
      blob = b; url = b ? URL.createObjectURL(b) : ''; if (url) img.src = url; img.classList.remove('busy');
    }
    const setTheme = (t) => { theme = t; store.set('yohi_share_theme', t); Object.entries(themeBtns).forEach(([k, b]) => b.setAttribute('aria-pressed', k === t ? 'true' : 'false')); paint(); };
    ORDEN.forEach((k) => {
      const t = THEMES[k];
      themeBtns[k] = el('button', {
        type: 'button', class: 'rc-theme', 'aria-pressed': k === theme ? 'true' : 'false', onclick: () => setTheme(k),
        style: 'background:linear-gradient(135deg,' + t.bg + ' 44%,' + t.accent + ');color:' + (t.light ? '#0B0B0B' : '#FFF9FC'),
      }, t.name);
    });
    nameBox.addEventListener('change', () => { showName = nameBox.checked; store.set('yohi_share_name', showName ? '1' : '0'); paint(); });

    // ---- foto de la alumna: opcional, de su galería o sacada en el momento ----
    // Nada de esto sale del teléfono ni se guarda en la app: la foto vive en memoria mientras ella está aquí.
    const fileIn = el('input', { type: 'file', accept: 'image/*', id: 'rc-photo', class: 'rc-file' });
    const pickLab = el('label', { class: 'btn ghost small', for: 'rc-photo' }, 'Elegir foto');
    const camBtn = el('button', { class: 'btn ghost small', type: 'button', onclick: () => openCam() }, 'Sacar foto');
    const photoBtns = el('div', { class: 'rc-row2' }, camBtn, pickLab);
    const posIn = el('input', { type: 'range', min: '0', max: '100', value: '50', class: 'rc-range', 'aria-label': 'Mover la foto' });
    const delBtn = el('button', { class: 'btn ghost small', type: 'button', onclick: () => clearPhoto() }, 'Quitar foto');
    const photoRow = el('div', { class: 'rc-row' }, el('span', { class: 'rc-lab' }, 'Mover la foto'), el('div', { class: 'rc-row2' }, posIn, delBtn));
    photoRow.hidden = true;
    // Soltar la foto anterior para no dejar memoria ocupada en el teléfono.
    function freePhoto() {
      if (!photo) return;
      if (photo.close) photo.close();
      else if (photo.tagName === 'CANVAS') { photo.width = 0; photo.height = 0; }
      photo = null;
    }
    function clearPhoto() {
      freePhoto(); photoPos = 0.5; posIn.value = '50'; photoRow.hidden = true; fileIn.value = ''; say(''); paint();
    }
    async function usePhoto(im) {
      freePhoto(); photo = im; photoPos = 0.5; posIn.value = '50'; photoRow.hidden = false; say('');
      await paint();
    }
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type) || f.size > 40 * 1024 * 1024) { say('Elige una foto (jpg o png) de menos de 40 MB.'); fileIn.value = ''; return; }
      say('Preparando tu foto…');
      try { await usePhoto(await openPhoto(f)); } catch { say('No pudimos abrir esa foto. Prueba con otra.'); }
      fileIn.value = '';
    });

    // ---- cámara redonda, como una instantánea ----
    let stream = null, facing = 'user';
    const video = el('video', { class: 'rc-cam-v', playsinline: '', muted: '', autoplay: '' });
    video.muted = true; video.playsInline = true;
    const shotBtn = el('button', { class: 'rc-shot', type: 'button', 'aria-label': 'Sacar la foto' });
    const cam = el('div', { class: 'rc-cam', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Sacar una foto' },
      el('div', { class: 'rc-ring' }, video),
      el('p', { class: 'rc-cam-hint' }, 'Acomódate dentro del círculo y toca el botón rosa.'),
      el('div', { class: 'rc-cam-bar' },
        el('button', { class: 'btn ghost small', type: 'button', onclick: () => closeCam() }, 'Cancelar'),
        shotBtn,
        el('button', { class: 'btn ghost small', type: 'button', onclick: () => { facing = facing === 'user' ? 'environment' : 'user'; startCam(); } }, 'Girar')));
    cam.hidden = true;
    function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } try { video.srcObject = null; } catch { /* nada */ } }
    // La cámara se cuelga del body: dentro de la página quedaría por debajo de la barra de abajo.
    function closeCam() { stopCam(); cam.hidden = true; if (cam.parentNode) cam.remove(); document.body.classList.remove('rc-noscroll'); }
    async function startCam() {
      stopCam();
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false }); }
      catch { return false; }
      video.srcObject = stream; video.classList.toggle('mirror', facing === 'user');
      try { await video.play(); } catch { /* algunos navegadores ya lo reproducen solos */ }
      return true;
    }
    async function openCam() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { say('Aquí no se puede abrir la cámara. Toca «Elegir foto» y saca la foto desde ahí.'); return; }
      say(''); document.body.append(cam); cam.hidden = false; document.body.classList.add('rc-noscroll');
      if (!(await startCam())) { closeCam(); say('No pudimos usar la cámara. Dale permiso al navegador, o toca «Elegir foto».'); }
    }
    shotBtn.addEventListener('click', async () => {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!stream || !vw) return;
      const src = Math.min(vw, vh), size = Math.min(src, 1200);
      const c = document.createElement('canvas'); c.width = size; c.height = size;
      const g = c.getContext('2d');
      if (facing === 'user') { g.translate(size, 0); g.scale(-1, 1); } // la cámara de adelante se ve en espejo
      g.drawImage(video, (vw - src) / 2, (vh - src) / 2, src, src, 0, 0, size, size);
      closeCam();
      await usePhoto(c);
    });
    // Si se va de la página o cambia de app, se apaga la cámara.
    const offCam = () => { if (!cam.hidden) closeCam(); };
    addEventListener('pagehide', offCam); addEventListener('hashchange', offCam);
    document.addEventListener('visibilitychange', () => { if (document.hidden) offCam(); });
    // Mientras mueve la barra solo se vuelve a dibujar cuando el dibujo anterior terminó.
    let moving = false, pending = false;
    async function repaintPos() {
      if (moving) { pending = true; return; }
      moving = true;
      do { pending = false; photoPos = Number(posIn.value) / 100; await paint(); } while (pending);
      moving = false;
    }
    posIn.addEventListener('input', repaintPos);

    const say = (t) => { status.textContent = t; };
    // Un solo botón: abre el menú de compartir del teléfono, donde salen Instagram, WhatsApp, Fotos…
    // Si el aparato no lo tiene (casi siempre, un computador), se descarga la imagen.
    async function share() {
      say('');
      if (!blob) await paint();
      if (!blob) { say('No pudimos crear la imagen. Intenta de nuevo.'); return; }
      const file = new File([blob], 'yohi-resumen-' + s.day + '.png', { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: caption(s) });
          say('¡Listo! Si subes una historia, etiqueta a @yohi.coach 💗');
          return;
        }
      } catch (e) { if (e && e.name === 'AbortError') { say(''); return; } }
      save('Aquí no se abre el menú de compartir, así que guardamos la imagen: súbela desde tus fotos.');
    }
    function save(msg) {
      if (!blob) return;
      const a = document.createElement('a'); a.href = url; a.download = 'yohi-resumen-' + s.day + '.png'; document.body.append(a); a.click(); a.remove();
      say(msg || 'Imagen guardada. Si no la ves, mantén apretada la vista previa y elige «Guardar imagen».');
    }
    async function copyText() {
      try { await navigator.clipboard.writeText(caption(s)); say('Texto copiado, con @yohi.coach. Pégalo en tu historia.'); }
      catch { say('No se pudo copiar. Escribe: @yohi.coach'); }
    }

    paint();
    const when = s.isToday ? 'Hoy' : 'Tu última sesión';
    return el('section', { class: 'card rc' },
      el('div', { class: 'rc-head' },
        el('span', { class: 'kick' }, when + ' · ' + fmtDate(s.day)),
        el('h2', { style: 'margin:2px 0 0' }, 'Tu resumen para compartir'),
        el('p', { class: 'muted', style: 'margin:6px 0 0;font-size:14px' }, s.prs > 0 ? '¡Hiciste ' + (s.prs === 1 ? 'un récord personal' : s.prs + ' récords personales') + '! Compártelo y etiqueta a @yohi.coach.' : 'Una imagen lista para tus historias, con lo que entrenaste.')),
      el('div', { class: 'rc-body' },
        el('div', { class: 'rc-frame' }, img),
        el('div', { class: 'rc-ctl' },
          el('div', { class: 'rc-row' }, el('span', { class: 'rc-lab' }, 'Estilo'), el('div', { class: 'rc-themes' }, ...ORDEN.map((k) => themeBtns[k]))),
          ...(FOTO ? [el('div', { class: 'rc-row' }, el('span', { class: 'rc-lab' }, 'Foto (opcional)'), photoBtns), fileIn, photoRow] : []),
          el('label', { class: 'rc-check', for: 'rc-name' }, nameBox, el('span', {}, 'Mostrar mi nombre')),
          el('button', { class: 'btn rc-share', type: 'button', onclick: share }, 'Compartir'),
          el('p', { class: 'rc-hint muted' }, 'Se abre el menú de tu teléfono: Instagram, WhatsApp o donde quieras.'),
          el('div', { class: 'rc-row2' },
            el('button', { class: 'btn ghost small', type: 'button', onclick: () => { if (blob) save(); else paint().then(() => save()); } }, 'Guardar imagen'),
            el('button', { class: 'btn ghost small', type: 'button', onclick: copyText }, 'Copiar texto')),
          status)),
      el('p', { class: 'muted', style: 'margin:0;font-size:12.5px' }, (FOTO ? 'La imagen y la foto se quedan en tu teléfono: no se suben a ninguna parte ni las ve Yohi. Nada se publica hasta que tú la compartas.' : 'La imagen se crea en tu teléfono y solo muestra tu entrenamiento. No se publica nada hasta que tú la compartas.')));
  };
  window.resumenCardRender = render; // para pruebas
})();
