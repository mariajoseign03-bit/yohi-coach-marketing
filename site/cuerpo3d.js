/* Cuerpo en 3D: figura con volumen que gira 360° arrastrando el dedo.
   La geometría se calcula aquí (no hay modelos descargados): el cuerpo se arma
   a partir de secciones a distintas alturas y los músculos son parches sobre esa
   misma superficie, así quedan pegados al cuerpo y se pueden tocar uno por uno. */
window.body3D = async function (host, opts) {
  const THREE = await import('/vendor/three.min.js');

  // ---------- geometría ----------
  // Cada sección es un anillo: centro (x,y,z) y radios rx, rz.
  const S = (x, y, rx, rz, z) => ({ x, y, z: z || 0, rx, rz: rz == null ? rx : rz });
  const TORSO = [S(0, .840, .142, .104), S(0, .900, .170, .118), S(0, .965, .172, .118), S(0, 1.05, .146, .108),
    S(0, 1.13, .128, .096), S(0, 1.21, .136, .100), S(0, 1.30, .162, .114), S(0, 1.38, .178, .120),
    S(0, 1.44, .180, .116), S(0, 1.48, .150, .100), S(0, 1.505, .105, .082)];
  const CUELLO = [S(0, 1.46, .058), S(0, 1.55, .050), S(0, 1.595, .052)];
  const brazo = (s) => [S(s * .212, 1.465, .060, .058), S(s * .236, 1.38, .056, .054), S(s * .258, 1.27, .048, .047),
    S(s * .274, 1.17, .043, .043), S(s * .288, 1.05, .040, .040), S(s * .300, .935, .034, .034),
    S(s * .307, .862, .030, .032), S(s * .311, .805, .024, .028)];
  const pierna = (s) => [S(s * .090, .965, .104, .104), S(s * .100, .860, .103, .102), S(s * .106, .730, .092, .096),
    S(s * .110, .620, .074, .082), S(s * .112, .520, .062, .068), S(s * .112, .430, .070, .078),
    S(s * .110, .320, .056, .064), S(s * .106, .180, .042, .050), S(s * .104, .055, .034, .040)];

  // Construye una parte del cuerpo como una sola superficie. `zona(y, ang)` dice a qué músculo
  // pertenece cada trocito; así el músculo se pinta sobre la piel y no queda una placa encima.
  function parte(secs, zona, seg) {
    seg = seg || 48;
    const pos = [], porZona = {}, cuerpo = [];
    for (const s of secs) for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pos.push(s.x + Math.sin(a) * s.rx, s.y, s.z + Math.cos(a) * s.rz);
    }
    for (let j = 0; j < secs.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a = j * seg + i, b = j * seg + (i + 1) % seg, c = (j + 1) * seg + i, d2 = (j + 1) * seg + (i + 1) % seg;
      const yc = (secs[j].y + secs[j + 1].y) / 2, ac = ((i + .5) / seg) * Math.PI * 2;
      const k = zona ? zona(yc, ac) : null;
      const dest = k ? (porZona[k] = porZona[k] || []) : cuerpo;
      dest.push(a, b, c, b, d2, c);
    }
    // tapas de los extremos
    for (const [s, base, abajo] of [[secs[0], 0, true], [secs[secs.length - 1], (secs.length - 1) * seg, false]]) {
      const cIdx = pos.length / 3; pos.push(s.x, s.y + (abajo ? -.03 : .03), s.z);
      for (let i = 0; i < seg; i++) { const a = base + i, b = base + (i + 1) % seg; cuerpo.push(abajo ? a : b, abajo ? b : a, cIdx); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const idx = [], claves = [null];
    idx.push(...cuerpo);
    g.addGroup(0, cuerpo.length, 0);
    let off = cuerpo.length;
    for (const [k, arr] of Object.entries(porZona)) {
      idx.push(...arr); g.addGroup(off, arr.length, claves.length); claves.push(k); off += arr.length;
    }
    g.setIndex(idx); g.computeVertexNormals();
    return { g, claves };
  }
  // ¿El ángulo cae dentro del arco a0..a1? (0 = al frente, π = atrás)
  function enArco(a, a0, a1) {
    const d = (x) => { const v = ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return v > Math.PI ? v - Math.PI * 2 : v; };
    const mitad = d(a1 - a0) / 2, centro = a0 + mitad;
    return Math.abs(d(a - centro)) <= Math.abs(mitad);
  }

  // ---------- escena ----------
  const cv = document.createElement('canvas');
  cv.className = 'b3-cv';
  host.append(cv);
  let ren;
  try {
    ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch { host.removeChild(cv); throw new Error('sin 3D'); }
  ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const esc3 = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, 1, .1, 20);
  cam.position.set(0, .90, 4.1); cam.lookAt(0, .90, 0);
  esc3.add(new THREE.HemisphereLight(0xfff1f7, 0x14101a, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(1.4, 2.2, 2.4); esc3.add(key);
  const rim = new THREE.DirectionalLight(0xff4fa3, 2.0); rim.position.set(-2, 1.2, -1.6); esc3.add(rim);
  const fill = new THREE.DirectionalLight(0xffd6e8, .5); fill.position.set(-1.6, .6, 2); esc3.add(fill);

  const COL = { cuerpo: 0x26262f, apagado: 0x3a3a46, activo: 0xb62c72, sel: 0xff4fa3 };
  const matCuerpo = new THREE.MeshStandardMaterial({ color: COL.cuerpo, roughness: .72, metalness: .06, side: THREE.DoubleSide });
  const raiz = new THREE.Group(); esc3.add(raiz);

  // Un material por músculo, compartido por las dos mitades del cuerpo.
  const F = Math.PI, CLAVES = ['hombros', 'pecho', 'biceps', 'core', 'cuadriceps', 'aductores', 'espalda', 'triceps', 'gluteos', 'isquios', 'gemelos'];
  const musculos = {};
  for (const k of CLAVES) musculos[k] = { mat: new THREE.MeshStandardMaterial({ color: COL.apagado, roughness: .6, metalness: .05, emissive: 0x000000, side: THREE.DoubleSide }) };
  const tocables = [];
  function armar(secs, zona, seg) {
    const { g, claves } = parte(secs, zona, seg);
    const mats = claves.map((k) => (k ? musculos[k].mat : matCuerpo));
    const o = new THREE.Mesh(g, mats);
    o.userData.claves = claves;
    raiz.add(o); tocables.push(o);
    return o;
  }
  const arcoF = [-1.18, 1.18], arcoA = [F - 1.22, F + 1.22];

  // Torso: pecho y abdomen adelante; espalda y glúteos atrás.
  armar(TORSO, (y, a) => {
    if (y >= 1.25 && y <= 1.45 && enArco(a, arcoF[0], arcoF[1])) return 'pecho';
    if (y >= 1.00 && y < 1.25 && enArco(a, -1.0, 1.0)) return 'core';
    if (y >= 1.03 && y <= 1.47 && enArco(a, arcoA[0], arcoA[1])) return 'espalda';
    if (y >= .84 && y < 1.00 && enArco(a, F - 1.4, F + 1.4)) return 'gluteos';
    return null;
  });
  armar(CUELLO, null, 28);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(.112, 36, 28), matCuerpo);
  cabeza.position.set(0, 1.695, 0); cabeza.scale.set(.86, 1.08, .95); raiz.add(cabeza);

  for (const s of [1, -1]) {
    const dentro = s > 0 ? [-F / 2 - .6, -F / 2 + .6] : [F / 2 - .6, F / 2 + .6];
    armar(brazo(s), (y, a) => {
      if (y >= 1.30) return 'hombros';
      if (y >= 1.14 && y < 1.30 && enArco(a, arcoF[0], arcoF[1])) return 'biceps';
      if (y >= 1.14 && y < 1.30 && enArco(a, arcoA[0], arcoA[1])) return 'triceps';
      return null;
    }, 40);
    armar(pierna(s), (y, a) => {
      if (y >= .56 && y <= .95 && enArco(a, arcoF[0], arcoF[1])) return 'cuadriceps';
      if (y >= .58 && y <= .95 && enArco(a, arcoA[0], arcoA[1])) return 'isquios';
      if (y >= .62 && y <= .95 && enArco(a, dentro[0], dentro[1])) return 'aductores';
      if (y >= .18 && y <= .47 && enArco(a, arcoA[0], arcoA[1])) return 'gemelos';
      return null;
    }, 44);
    const pie = new THREE.Mesh(new THREE.BoxGeometry(.085, .045, .20), matCuerpo);
    pie.position.set(s * .104, .032, .052); raiz.add(pie);
  }

  // ---------- giro y medidas ----------
  let rotY = 0, vel = 0, pedir = true, ancho = 0, alto = 0;
  function medir() {
    ancho = host.clientWidth || 300; alto = Math.round(ancho * 1.78);
    ren.setSize(ancho, alto, false);
    cam.aspect = ancho / alto; cam.updateProjectionMatrix();
    pedir = true;
  }
  const ro = new ResizeObserver(medir); ro.observe(host); medir();

  let ultimo = 0;
  function bucle(t) {
    raf = requestAnimationFrame(bucle);
    if (Math.abs(vel) > .0004) { rotY += vel; vel *= .94; pedir = true; } else vel = 0;
    if (!pedir) return;
    pedir = false;
    raiz.rotation.y = rotY;
    ren.render(esc3, cam);
    const b = detras();
    if (b !== atras) { atras = b; if (opts.onLado) opts.onLado(b); }
    ultimo = t;
  }
  let raf = requestAnimationFrame(bucle);
  const detras = () => { const a = ((rotY % (2 * F)) + 2 * F) % (2 * F); return a > F / 2 && a < 3 * F / 2; };
  let atras = false;

  // ---------- tocar y arrastrar ----------
  const ray = new THREE.Raycaster(), p2 = new THREE.Vector2();
  let arr = null;
  cv.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    arr = { x: e.clientX, y: e.clientY, rot: rotY, mov: false, t: performance.now() }; vel = 0;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!arr) return;
    const dx = e.clientX - arr.x;
    if (!arr.mov && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(e.clientY - arr.y)) { arr.mov = true; cv.setPointerCapture(e.pointerId); host.classList.add('b3-drag'); }
    if (arr.mov) {
      e.preventDefault();
      const nuevo = arr.rot + dx * .011;
      vel = (nuevo - rotY) * .5; rotY = nuevo; pedir = true;
    }
  });
  function soltar(e) {
    if (!arr) return;
    const movio = arr.mov; arr = null; host.classList.remove('b3-drag');
    if (movio) return;
    // Toque: buscar el músculo bajo el dedo.
    const r = cv.getBoundingClientRect();
    p2.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    p2.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(p2, cam);
    const hit = ray.intersectObjects(tocables, false)[0];
    const k = hit && hit.face ? hit.object.userData.claves[hit.face.materialIndex] : null;
    if (k && opts.onPick) opts.onPick(k);
  }
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', () => { arr = null; host.classList.remove('b3-drag'); });

  return {
    pintar(groups, sel) {
      for (const [key2, m] of Object.entries(musculos)) {
        const g = groups.find((x) => x.key === key2), n = g ? g.week : 0;
        const c = sel === key2 ? COL.sel : n ? COL.activo : COL.apagado;
        m.mat.color.setHex(c);
        m.mat.emissive.setHex(sel === key2 ? 0x6b1140 : 0x000000);
      }
      pedir = true;
    },
    girar(delta) { vel = delta * .06; pedir = true; },
    aLado(quiero) { // true = espalda
      if (quiero === detras()) return;
      this.girar(F);
    },
    detras,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); ren.dispose(); cv.remove(); },
  };
};
