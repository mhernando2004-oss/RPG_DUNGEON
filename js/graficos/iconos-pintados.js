/* =====================================================================
   ICONOS PINTADOS (equipo, objetos y habilidades)
   ---------------------------------------------------------------------
   Iconos dibujados con trazos, degradados, brillos y sombra a 64×64,
   en vez de bloques de píxeles. Usan los mismos "colores" de los datos:
     p = color principal claro · P = principal oscuro · s = secundario
   (p. ej. la hoja de la espada, su sombra y la gema del pomo), así que
   una sola función sirve para la espada de hierro y la del Vacío.
   ===================================================================== */
const IconosPintados = {
  TAM: 64,
  cache: {},
  TINTA: '#120f1c',   // contorno

  /** Colores por defecto de cada icono (habilidades sin colores propios) */
  DEFECTO: {
    espada: { p: '#dfe6f0', P: '#7d8194', s: '#e0484f' }, daga: { p: '#dfe6f0', P: '#7d8194', s: '#7dd36a' },
    baston: { p: '#c08a52', P: '#7a5230', s: '#8fe0ff' }, arco: { p: '#c08a52', P: '#7a5230', s: '#e8e2cc' },
    escudo: { p: '#b9bcc8', P: '#6b6e80', s: '#f2c14e' }, estrella: { p: '#ffd85a', P: '#c98a1c' },
    rayo: { p: '#ffe27a', P: '#d08a18', s: '#fff8d6' }, corazon: { p: '#ff6b7a', P: '#a8202e' },
    gota: { p: '#7dd36a', P: '#2f8a4a' }, fuego: { p: '#f08a24', P: '#c63d1c', s: '#ffd85a' },
    calavera: { p: '#efe8d6', P: '#a89c80', s: '#7d5cff' }, torbellino: { p: '#dfe6f0', P: '#8b97ad' },
    botas: { p: '#a8703e', P: '#6b4423' }
  },

  /** Normaliza los colores de habilidades (que usan otras letras) a p/P/s */
  colores(nombre, c = {}) {
    const d = this.DEFECTO[nombre] || { p: '#c9ccd6', P: '#7d8194', s: '#f2c14e' };
    const p = c.p || c.u || c.r || c.y || d.p;
    const P = c.P || c.U || c.R || c.Y || d.P;
    return { p, P, s: c.s || d.s || '#f2c14e', S: c.S || null };
  },

  existe(nombre) { return typeof this['i_' + nombre] === 'function'; },

  /** Devuelve el icono como dataURL (en caché) */
  url(nombre, colores) {
    const clave = nombre + '|' + JSON.stringify(colores || {});
    if (this.cache[clave]) return this.cache[clave];
    return (this.cache[clave] = this.lienzo(nombre, colores).toDataURL());
  },

  /**
   * Versión pixel art del icono: se pinta a 64 px y se reduce a 'tam'
   * píxeles; luego se endurecen los bordes (sin semitransparencias),
   * se reduce la paleta y se añade un contorno de 1 píxel.
   * Así conserva el sombreado pero se ve como pixel art de verdad.
   */
  pixel(nombre, colores, tam = 24) {
    const clave = 'px' + tam + '|' + nombre + '|' + JSON.stringify(colores || {});
    if (this.cache[clave]) return this.cache[clave];
    const grande = this.lienzo(nombre, colores, true);
    const { canvas, ctx } = Util.crearCanvas(tam, tam);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(grande, 0, 0, tam, tam);
    const img = ctx.getImageData(0, 0, tam, tam), d = img.data;
    const solido = new Uint8Array(tam * tam);
    for (let i = 0; i < tam * tam; i++) {
      const a = d[i * 4 + 3];
      if (a < 90) { d[i * 4 + 3] = 0; continue; }
      solido[i] = 1;
      // Color sin premultiplicar y reducido a 16 niveles por canal (paleta más "pixel")
      for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, Math.round(d[i * 4 + k] / 17) * 17);
      d[i * 4 + 3] = 255;
    }
    // Contorno oscuro de 1 píxel alrededor de la silueta
    const tinta = [18, 15, 28];
    for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
      const i = y * tam + x;
      if (solido[i]) continue;
      const vecino = (x > 0 && solido[i - 1]) || (x < tam - 1 && solido[i + 1]) || (y > 0 && solido[i - tam]) || (y < tam - 1 && solido[i + tam]);
      if (vecino) { d[i * 4] = tinta[0]; d[i * 4 + 1] = tinta[1]; d[i * 4 + 2] = tinta[2]; d[i * 4 + 3] = 255; }
    }
    ctx.putImageData(img, 0, 0);
    return (this.cache[clave] = canvas.toDataURL());
  },

  lienzo(nombre, colores, sinSombra) {
    const T = this.TAM;
    const { canvas, ctx } = Util.crearCanvas(T, T);
    const c = this.colores(nombre, colores);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Sombra suave bajo el objeto
    ctx.save();
    if (!sinSombra) { ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2; }
    // Un poco más grande para que llene bien el hueco
    ctx.translate(32, 32); ctx.scale(1.1, 1.1); ctx.translate(-32, -32);
    this['i_' + nombre](ctx, c);
    ctx.restore();
    return canvas;
  },

  /* ------------------------------ Ayudas ------------------------------ */
  lin(ctx, x0, y0, x1, y1, paradas) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    paradas.forEach((c, i) => g.addColorStop(Array.isArray(c) ? c[0] : i / (paradas.length - 1), Array.isArray(c) ? c[1] : c));
    return g;
  },
  rad(ctx, x, y, r, paradas) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    paradas.forEach((c, i) => g.addColorStop(i / (paradas.length - 1), c));
    return g;
  },
  /** Rellena el camino actual y lo perfila con tinta */
  pintar(ctx, relleno, grosor = 2.6) {
    ctx.fillStyle = relleno; ctx.fill();
    ctx.save(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = this.TINTA; ctx.lineWidth = grosor; ctx.stroke();
    ctx.restore();
  },
  brillo(ctx, fn, alpha = 0.7, grosor = 1.8) {
    ctx.save(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = grosor;
    ctx.beginPath(); fn(); ctx.stroke(); ctx.restore();
  },
  destello(ctx, x, y, r, color = '#ffffff') {
    ctx.save(); ctx.shadowColor = 'transparent';
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, Util.rgba(color, 0.95)); g.addColorStop(1, Util.rgba(color, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.8); ctx.lineTo(x + r * 0.15, y); ctx.lineTo(x, y + r * 0.8); ctx.lineTo(x - r * 0.15, y); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - r * 0.8, y); ctx.lineTo(x, y + r * 0.15); ctx.lineTo(x + r * 0.8, y); ctx.lineTo(x, y - r * 0.15); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  gema(ctx, x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    this.pintar(ctx, this.rad(ctx, x, y, r, ['#ffffff', color, Util.tono(color, -0.45)]), 2);
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },
  madera(ctx, a, b) { return this.lin(ctx, a, 0, b, 0, ['#d9a26a', '#9c6538', '#5c3820']); },
  metal(ctx, c, x0, x1) { return this.lin(ctx, x0, 0, x1, 0, [Util.tono(c.p, 0.35), c.p, c.P, Util.tono(c.P, -0.3)]); },
  /** Dibuja en un sistema girado (armas en diagonal) */
  diagonal(ctx, fn, ang = -Math.PI / 4) {
    ctx.save(); ctx.translate(32, 33); ctx.rotate(ang); fn(); ctx.restore();
  },

  /* ============================== ARMAS ============================== */
  i_espada(ctx, c) {
    this.diagonal(ctx, () => {
      // Hoja
      ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(5.5, -21); ctx.lineTo(5.5, 9); ctx.lineTo(-5.5, 9); ctx.lineTo(-5.5, -21); ctx.closePath();
      this.pintar(ctx, this.metal(ctx, c, -5.5, 5.5));
      // Acanaladura central
      ctx.save(); ctx.shadowColor = 'transparent';
      ctx.strokeStyle = Util.rgba(c.P, 0.9); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 7); ctx.stroke(); ctx.restore();
      this.brillo(ctx, () => { ctx.moveTo(-3.2, -20); ctx.lineTo(-3.2, 7); }, 0.75, 1.4);
      // Guarda dorada
      ctx.beginPath(); ctx.moveTo(-14, 8); ctx.quadraticCurveTo(0, 13, 14, 8); ctx.lineTo(14, 13); ctx.quadraticCurveTo(0, 17, -14, 13); ctx.closePath();
      this.pintar(ctx, this.lin(ctx, 0, 8, 0, 16, ['#fff0b0', '#f2c14e', '#a87a22']));
      // Empuñadura de cuero con vendas
      ctx.beginPath(); ctx.rect(-3, 14, 6, 11); this.pintar(ctx, this.lin(ctx, -3, 0, 3, 0, ['#8a5a34', '#5c3820', '#3a2414']), 2);
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(20,10,4,0.7)'; ctx.lineWidth = 1;
      for (let y = 16; y < 25; y += 3) { ctx.beginPath(); ctx.moveTo(-3, y); ctx.lineTo(3, y + 1.5); ctx.stroke(); }
      ctx.restore();
      // Pomo con gema
      this.gema(ctx, 0, 28, 4.2, c.s || '#e0484f');
    });
  },

  i_daga(ctx, c) {
    this.diagonal(ctx, () => {
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(7, -10, 5, 4); ctx.lineTo(-5, 4); ctx.quadraticCurveTo(-4, -10, 0, -24); ctx.closePath();
      this.pintar(ctx, this.metal(ctx, c, -5, 5));
      this.brillo(ctx, () => { ctx.moveTo(-1.5, -18); ctx.quadraticCurveTo(-3, -6, -2.5, 2); }, 0.8, 1.3);
      ctx.beginPath(); ctx.moveTo(-11, 3); ctx.quadraticCurveTo(-13, 9, -8, 9); ctx.lineTo(8, 9); ctx.quadraticCurveTo(13, 9, 11, 3); ctx.closePath();
      this.pintar(ctx, this.lin(ctx, 0, 3, 0, 10, ['#e6eaf5', '#8f98b0', '#4a4e60']));
      ctx.beginPath(); ctx.rect(-2.6, 9, 5.2, 12); this.pintar(ctx, this.lin(ctx, -3, 0, 3, 0, ['#5a2a3a', '#3a1424', '#200a14']), 2);
      this.gema(ctx, 0, 24, 3.6, c.s || '#7dd36a');
    });
  },

  i_baston(ctx, c) {
    this.diagonal(ctx, () => {
      // Vara de madera nudosa
      ctx.beginPath(); ctx.moveTo(-2.6, -14); ctx.lineTo(2.6, -14); ctx.lineTo(3.2, 30); ctx.lineTo(-3.2, 30); ctx.closePath();
      this.pintar(ctx, this.lin(ctx, -3, 0, 3, 0, [Util.tono(c.p, 0.25), c.p, c.P]));
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = Util.rgba(c.P, 0.9);
      for (const y of [2, 14, 24]) { ctx.beginPath(); ctx.ellipse(0, y, 3.6, 1.4, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      // Garras que sujetan el orbe
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 2, -13); ctx.quadraticCurveTo(s * 12, -18, s * 7, -30); ctx.quadraticCurveTo(s * 8, -20, s * 1, -15); ctx.closePath();
        this.pintar(ctx, this.lin(ctx, 0, -30, 0, -13, [Util.tono(c.p, 0.2), c.P]), 2);
      }
      // Orbe brillante
      ctx.save(); ctx.shadowColor = c.s; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(0, -23, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = this.rad(ctx, 0, -23, 7.5, ['#ffffff', c.s, Util.tono(c.s, -0.45)]); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.strokeStyle = this.TINTA; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -23, 7.5, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      this.destello(ctx, -2.5, -26, 4);
    });
  },

  i_arco(ctx, c) {
    this.diagonal(ctx, () => {
      // Pala del arco (gruesa en el centro, fina en las puntas)
      const pala = () => {
        ctx.beginPath();
        ctx.moveTo(-6, -27); ctx.quadraticCurveTo(22, -16, 10, 0); ctx.quadraticCurveTo(22, 16, -6, 27);
        ctx.lineTo(-7, 24); ctx.quadraticCurveTo(12, 14, 3, 0); ctx.quadraticCurveTo(12, -14, -7, -24); ctx.closePath();
      };
      pala(); this.pintar(ctx, this.lin(ctx, -6, 0, 18, 0, [Util.tono(c.p, 0.35), c.p, c.P, Util.tono(c.P, -0.3)]));
      this.brillo(ctx, () => { ctx.moveTo(-3, -23); ctx.quadraticCurveTo(13, -14, 7, -3); }, 0.6, 1.5);
      // Empuñadura
      ctx.beginPath(); ctx.rect(2, -6, 9, 12); this.pintar(ctx, this.lin(ctx, 0, -6, 0, 6, ['#a8384a', '#7a2430', '#4a1420']), 2);
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(255,220,200,.35)'; ctx.lineWidth = 1;
      for (let y = -4; y < 6; y += 3) { ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(11, y + 1.5); ctx.stroke(); }
      ctx.restore();
      // Remates dorados
      for (const y of [-26, 26]) { ctx.beginPath(); ctx.arc(-6.5, y, 2.6, 0, Math.PI * 2); this.pintar(ctx, '#f2c14e', 1.6); }
      // Cuerda tensada
      ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = c.s || '#e8e2cc'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-6.5, -25); ctx.lineTo(-11, 0); ctx.lineTo(-6.5, 25); ctx.stroke(); ctx.restore();
      // Flecha preparada
      ctx.save(); ctx.shadowColor = 'transparent';
      ctx.strokeStyle = this.TINTA; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(22, 0); ctx.stroke();
      ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(22, 0); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(29, 0); ctx.lineTo(21, -4); ctx.lineTo(21, 4); ctx.closePath(); this.pintar(ctx, '#e6eaf5', 1.6);
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-16, -5); ctx.lineTo(-13, 0); ctx.lineTo(-16, 5); ctx.closePath(); this.pintar(ctx, '#e0484f', 1.4);
    }, -Math.PI / 4);
  },

  /* ============================== ARMADURA ============================== */
  i_casco(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(12, 44); ctx.quadraticCurveTo(10, 14, 32, 11); ctx.quadraticCurveTo(54, 14, 52, 44);
    ctx.lineTo(44, 50); ctx.lineTo(42, 36); ctx.lineTo(22, 36); ctx.lineTo(20, 50); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 12, 0, 52, 0, [Util.tono(c.p, 0.3), c.p, c.P, Util.tono(c.P, -0.3)]));
    // Cresta central
    ctx.beginPath(); ctx.moveTo(29, 12); ctx.lineTo(35, 12); ctx.lineTo(35, 34); ctx.lineTo(29, 34); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 29, 0, 35, 0, [Util.tono(c.p, 0.4), c.P]), 1.6);
    // Visera
    ctx.beginPath(); ctx.moveTo(18, 30); ctx.lineTo(46, 30); ctx.lineTo(44, 36); ctx.lineTo(20, 36); ctx.closePath();
    this.pintar(ctx, '#1a1626', 1.8);
    // Remaches y brillo
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#f2c14e';
    for (const x of [16, 48]) { ctx.beginPath(); ctx.arc(x, 40, 1.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    this.brillo(ctx, () => { ctx.moveTo(17, 30); ctx.quadraticCurveTo(17, 18, 27, 15); }, 0.7, 2);
    // Penacho de color secundario
    ctx.beginPath(); ctx.moveTo(33, 12); ctx.quadraticCurveTo(44, 2, 52, 8); ctx.quadraticCurveTo(44, 8, 36, 15); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 33, 0, 52, 0, [c.s ? Util.tono(c.s, 0.2) : '#ff7a7a', c.s || '#c0303a']), 1.6);
  },

  i_armadura(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(10, 20); ctx.quadraticCurveTo(14, 12, 24, 12); ctx.quadraticCurveTo(32, 18, 40, 12);
    ctx.quadraticCurveTo(50, 12, 54, 20); ctx.lineTo(50, 30); ctx.lineTo(46, 28); ctx.lineTo(46, 52);
    ctx.quadraticCurveTo(32, 58, 18, 52); ctx.lineTo(18, 28); ctx.lineTo(14, 30); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 10, 0, 54, 0, [Util.tono(c.p, 0.3), c.p, c.P, Util.tono(c.P, -0.35)]));
    // Hombreras
    for (const [x, s] of [[16, 1], [48, -1]]) {
      ctx.beginPath(); ctx.ellipse(x, 19, 8, 6, s * 0.4, 0, Math.PI * 2);
      this.pintar(ctx, this.lin(ctx, x - 8, 13, x + 8, 25, [Util.tono(c.p, 0.4), c.P]), 2);
    }
    // Nervio central y placas
    ctx.save(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = Util.rgba(c.P, 0.95); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(32, 20); ctx.lineTo(32, 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(19, 36); ctx.quadraticCurveTo(32, 40, 45, 36); ctx.stroke();
    ctx.restore();
    this.brillo(ctx, () => { ctx.moveTo(22, 24); ctx.quadraticCurveTo(20, 36, 22, 48); }, 0.55, 2);
    // Cinturón con hebilla
    ctx.beginPath(); ctx.rect(18, 44, 28, 5); this.pintar(ctx, '#5c3820', 1.6);
    ctx.beginPath(); ctx.rect(29, 43, 6, 7); this.pintar(ctx, '#f2c14e', 1.4);
  },

  i_guantes(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(20, 54); ctx.lineTo(20, 38); ctx.quadraticCurveTo(14, 30, 16, 22); ctx.quadraticCurveTo(19, 18, 22, 24);
    ctx.lineTo(22, 14); ctx.quadraticCurveTo(26, 9, 29, 14); ctx.lineTo(29, 11); ctx.quadraticCurveTo(33, 6, 36, 11);
    ctx.lineTo(36, 14); ctx.quadraticCurveTo(40, 10, 43, 15); ctx.lineTo(43, 20); ctx.quadraticCurveTo(47, 18, 48, 23);
    ctx.lineTo(46, 40); ctx.lineTo(46, 54); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 16, 0, 48, 0, [Util.tono(c.p, 0.3), c.p, c.P]));
    // Nudillos
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = Util.rgba(c.P, 0.9); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(22, 26); ctx.quadraticCurveTo(33, 22, 44, 26); ctx.stroke();
    for (const x of [29, 36]) { ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x, 24); ctx.stroke(); }
    ctx.restore();
    // Puño
    ctx.beginPath(); ctx.rect(17, 42, 32, 12); this.pintar(ctx, this.lin(ctx, 0, 42, 0, 54, [Util.tono(c.P, 0.2), Util.tono(c.P, -0.3)]), 2);
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#f2c14e';
    for (const x of [22, 33, 44]) { ctx.beginPath(); ctx.arc(x, 48, 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    this.brillo(ctx, () => { ctx.moveTo(24, 16); ctx.lineTo(24, 22); }, 0.7, 1.6);
  },

  i_botas(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(18, 10); ctx.lineTo(36, 10); ctx.lineTo(36, 36); ctx.quadraticCurveTo(52, 38, 54, 48);
    ctx.lineTo(54, 52); ctx.lineTo(14, 52); ctx.lineTo(16, 36); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 14, 0, 54, 0, [Util.tono(c.p, 0.3), c.p, c.P]));
    // Suela
    ctx.beginPath(); ctx.rect(13, 50, 42, 5); this.pintar(ctx, '#2a1c14', 1.8);
    // Vuelta de la caña
    ctx.beginPath(); ctx.rect(16, 9, 22, 8); this.pintar(ctx, this.lin(ctx, 0, 9, 0, 17, [Util.tono(c.p, 0.45), c.P]), 2);
    // Cordones
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#e8e2cc'; ctx.lineWidth = 1.2;
    for (const y of [22, 28, 34]) { ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(36, y + 2); ctx.stroke(); }
    ctx.restore();
    this.brillo(ctx, () => { ctx.moveTo(21, 20); ctx.lineTo(20, 44); }, 0.55, 2);
  },

  /* ============================== ACCESORIOS ============================== */
  i_anillo(ctx, c) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.strokeStyle = this.TINTA; ctx.lineWidth = 11; ctx.beginPath(); ctx.ellipse(32, 38, 17, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = this.lin(ctx, 15, 25, 49, 51, [Util.tono(c.p, 0.4), c.p, c.P, Util.tono(c.P, -0.3)]); ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(32, 38, 17, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(32, 38, 18.5, 14.5, 0, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    ctx.restore();
    // Engaste y gema
    ctx.beginPath(); ctx.moveTo(24, 26); ctx.lineTo(40, 26); ctx.lineTo(36, 30); ctx.lineTo(28, 30); ctx.closePath(); this.pintar(ctx, c.P, 1.8);
    this.gemaFacetada(ctx, 32, 18, 9, c.s || '#e0484f');
  },

  i_amuleto(ctx, c) {
    // Cadena
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = this.TINTA; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, 8); ctx.quadraticCurveTo(32, 40, 50, 8); ctx.stroke();
    ctx.strokeStyle = Util.tono(c.p, 0.2); ctx.lineWidth = 2; ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.moveTo(14, 8); ctx.quadraticCurveTo(32, 40, 50, 8); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    // Colgante
    ctx.beginPath(); ctx.arc(32, 40, 15, 0, Math.PI * 2);
    this.pintar(ctx, this.lin(ctx, 17, 25, 47, 55, [Util.tono(c.p, 0.4), c.p, c.P]));
    ctx.beginPath(); ctx.arc(32, 40, 10.5, 0, Math.PI * 2); this.pintar(ctx, Util.tono(c.P, -0.35), 1.6);
    this.gema(ctx, 32, 40, 8, c.s || '#7dffa0');
    ctx.beginPath(); ctx.rect(29, 22, 6, 5); this.pintar(ctx, c.P, 1.6);
  },

  gemaFacetada(ctx, x, y, r, color) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath();
    this.pintar(ctx, this.rad(ctx, x, y, r * 1.2, [Util.tono(color, 0.6), color, Util.tono(color, -0.5)]), 2);
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = Util.rgba('#ffffff', 0.35); ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.stroke();
    ctx.fillStyle = Util.tono(color, 0.35); ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    this.destello(ctx, x - r * 0.35, y - r * 0.4, r * 0.55);
  },

  /* ============================== CONSUMIBLES ============================== */
  frasco(ctx, c, alto) {
    // Cuerpo de cristal
    ctx.beginPath();
    if (alto) { ctx.moveTo(25, 22); ctx.lineTo(39, 22); ctx.lineTo(43, 30); ctx.lineTo(43, 52); ctx.quadraticCurveTo(32, 57, 21, 52); ctx.lineTo(21, 30); ctx.closePath(); }
    else { ctx.moveTo(27, 18); ctx.lineTo(37, 18); ctx.lineTo(37, 26); ctx.quadraticCurveTo(52, 32, 50, 44); ctx.quadraticCurveTo(48, 56, 32, 56); ctx.quadraticCurveTo(16, 56, 14, 44); ctx.quadraticCurveTo(12, 32, 27, 26); ctx.closePath(); }
    this.pintar(ctx, 'rgba(210,230,255,0.25)');
    // Líquido
    ctx.save(); ctx.clip(); ctx.shadowColor = 'transparent';
    const nivel = alto ? 31 : 33;
    ctx.fillStyle = this.lin(ctx, 0, nivel, 0, 58, [Util.tono(c.p, 0.25), c.p, c.P]);
    ctx.beginPath(); ctx.moveTo(0, nivel); ctx.quadraticCurveTo(32, nivel - 4, 64, nivel); ctx.lineTo(64, 64); ctx.lineTo(0, 64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (const [bx, by, br] of [[26, 44, 2.2], [36, 48, 1.5], [31, 39, 1.2]]) { ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    this.brillo(ctx, () => { if (alto) { ctx.moveTo(25, 32); ctx.lineTo(25, 49); } else { ctx.moveTo(20, 38); ctx.quadraticCurveTo(19, 46, 24, 51); } }, 0.8, 2.2);
    // Corcho
    const y0 = alto ? 12 : 9;
    ctx.beginPath(); ctx.rect(alto ? 26 : 26, y0, 12, alto ? 11 : 10); this.pintar(ctx, this.lin(ctx, 26, 0, 38, 0, ['#d9a26a', '#9c6538']), 2);
    ctx.beginPath(); ctx.rect(24, alto ? 21 : 18, 16, 3); this.pintar(ctx, '#e8e2cc', 1.5);
  },
  i_huevo(ctx, c) {
    ctx.beginPath(); ctx.ellipse(32, 36, 17, 21, 0, 0, Math.PI * 2);
    this.pintar(ctx, this.rad(ctx, 26, 28, 24, [Util.tono(c.p, 0.35), c.p, c.P]));
    // Manchas
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = c.s || c.P;
    for (const [x, y, r] of [[24, 30, 4], [38, 24, 3], [40, 42, 5], [27, 46, 3]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    this.brillo(ctx, () => { ctx.ellipse(32, 36, 11, 15, 0, Math.PI * 1.1, Math.PI * 1.45); }, 0.7, 3);
    this.destello(ctx, 47, 15, 6, '#fff3c4');
  },
  i_pocion(ctx, c) { this.frasco(ctx, c, false); },
  i_elixir(ctx, c) { this.frasco(ctx, c, true); this.destello(ctx, 46, 20, 6, '#fff3c4'); },

  i_bomba(ctx, c) {
    ctx.beginPath(); ctx.arc(30, 38, 18, 0, Math.PI * 2);
    this.pintar(ctx, this.rad(ctx, 30, 38, 18, ['#7a7d90', '#3b3d4c', '#111220']));
    ctx.beginPath(); ctx.rect(26, 16, 10, 7); this.pintar(ctx, '#6b6e80', 2);
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(31, 16); ctx.quadraticCurveTo(36, 6, 45, 9); ctx.stroke(); ctx.restore();
    this.destello(ctx, 46, 9, 8, c.s || '#ffd85a');
    this.brillo(ctx, () => { ctx.arc(30, 38, 12, Math.PI * 1.1, Math.PI * 1.45); }, 0.6, 3);
  },

  i_pergamino(ctx, c) {
    ctx.beginPath(); ctx.rect(16, 16, 32, 32); this.pintar(ctx, this.lin(ctx, 0, 16, 0, 48, [Util.tono(c.p, 0.15), c.p, c.P]));
    for (const y of [14, 50]) { ctx.beginPath(); ctx.ellipse(32, y, 20, 5, 0, 0, Math.PI * 2); this.pintar(ctx, this.lin(ctx, 12, 0, 52, 0, [c.P, Util.tono(c.p, 0.2), c.P]), 2); }
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(90,60,30,.6)'; ctx.lineWidth = 1.4;
    for (const y of [24, 30, 36, 42]) { ctx.beginPath(); ctx.moveTo(21, y); ctx.lineTo(y === 42 ? 36 : 43, y); ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(40, 40, 5, 0, Math.PI * 2); this.pintar(ctx, this.rad(ctx, 40, 40, 5, ['#ffffff', c.s || '#7d5cff', Util.tono(c.s || '#7d5cff', -0.4)]), 1.6);
  },

  /* ============================== MATERIALES ============================== */
  i_gema(ctx, c) { this.gemaFacetada(ctx, 32, 33, 20, c.p); },

  i_mineral(ctx, c) {
    ctx.beginPath(); ctx.moveTo(10, 46); ctx.lineTo(16, 26); ctx.lineTo(30, 16); ctx.lineTo(46, 20); ctx.lineTo(55, 36); ctx.lineTo(48, 52); ctx.lineTo(20, 54); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 10, 16, 55, 54, ['#8a8c9a', '#5a5c6c', '#33343f']));
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(20,18,30,.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(16, 26); ctx.lineTo(30, 34); ctx.lineTo(46, 20); ctx.moveTo(30, 34); ctx.lineTo(28, 54); ctx.moveTo(30, 34); ctx.lineTo(55, 36); ctx.stroke(); ctx.restore();
    // Vetas del mineral
    for (const [x, y, r] of [[24, 30, 5], [40, 40, 6], [22, 45, 3.5], [44, 27, 3]]) {
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
      this.pintar(ctx, this.rad(ctx, x, y, r, ['#ffffff', c.p, c.P]), 1.4);
    }
  },

  i_gelatina(ctx, c) {
    ctx.beginPath(); ctx.moveTo(10, 50); ctx.quadraticCurveTo(8, 24, 32, 14); ctx.quadraticCurveTo(56, 24, 54, 50); ctx.quadraticCurveTo(32, 56, 10, 50); ctx.closePath();
    this.pintar(ctx, this.rad(ctx, 32, 36, 26, [Util.tono(c.p, 0.5), c.p, c.P]));
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(23, 28, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(40, 40, 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },

  i_ala(ctx, c) {
    ctx.beginPath(); ctx.moveTo(10, 18); ctx.quadraticCurveTo(34, 8, 54, 16); ctx.lineTo(48, 26); ctx.lineTo(54, 34);
    ctx.lineTo(44, 38); ctx.lineTo(46, 50); ctx.lineTo(34, 44); ctx.lineTo(26, 54); ctx.quadraticCurveTo(18, 34, 10, 18); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 10, 10, 54, 54, [Util.tono(c.p, 0.3), c.p, c.P]));
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = Util.tono(c.P, -0.4); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(12, 18); ctx.lineTo(48, 26); ctx.moveTo(12, 18); ctx.lineTo(44, 38); ctx.moveTo(12, 18); ctx.lineTo(34, 44); ctx.stroke(); ctx.restore();
  },

  i_cuero(ctx, c) {
    ctx.beginPath(); ctx.moveTo(14, 16); ctx.quadraticCurveTo(32, 22, 50, 14); ctx.quadraticCurveTo(46, 32, 54, 48); ctx.quadraticCurveTo(32, 42, 12, 50); ctx.quadraticCurveTo(18, 32, 14, 16); ctx.closePath();
    this.pintar(ctx, this.rad(ctx, 32, 32, 28, [Util.tono(c.p, 0.3), c.p, c.P]));
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#e8d8b0'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(18, 20); ctx.quadraticCurveTo(32, 25, 46, 19); ctx.quadraticCurveTo(43, 32, 49, 44); ctx.quadraticCurveTo(32, 39, 17, 45); ctx.quadraticCurveTo(21, 32, 18, 20); ctx.stroke();
    ctx.restore();
  },

  i_colmillo(ctx, c) {
    ctx.beginPath(); ctx.moveTo(20, 12); ctx.quadraticCurveTo(40, 10, 46, 20); ctx.quadraticCurveTo(48, 40, 26, 56); ctx.quadraticCurveTo(34, 36, 20, 12); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 20, 12, 46, 56, ['#ffffff', c.p, c.P]));
    this.brillo(ctx, () => { ctx.moveTo(40, 18); ctx.quadraticCurveTo(43, 32, 32, 46); }, 0.6, 2);
  },

  i_hueso(ctx, c) {
    this.diagonal(ctx, () => {
      ctx.beginPath(); ctx.rect(-4, -18, 8, 36); this.pintar(ctx, this.lin(ctx, -4, 0, 4, 0, ['#ffffff', c.p, c.P]));
      for (const y of [-20, 20]) for (const x of [-5, 5]) { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); this.pintar(ctx, this.rad(ctx, x, y, 6, ['#ffffff', c.p, c.P]), 2); }
      ctx.beginPath(); ctx.rect(-3, -17, 6, 34); ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = this.lin(ctx, -3, 0, 3, 0, ['#ffffff', c.p, c.P]); ctx.fill(); ctx.restore();
    });
  },

  i_seda(ctx, c) {
    ctx.beginPath(); ctx.arc(32, 34, 18, 0, Math.PI * 2);
    this.pintar(ctx, this.rad(ctx, 32, 34, 18, ['#ffffff', c.p, c.P]));
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = Util.rgba(c.P, 0.8); ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(32, 34, 17, 7 + i * 1.6, i * 0.55, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = c.p; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(48, 40); ctx.quadraticCurveTo(56, 50, 50, 58); ctx.stroke();
    ctx.restore();
  },

  i_esencia(ctx, c) {
    ctx.save(); ctx.shadowColor = c.p; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(32, 8); ctx.quadraticCurveTo(48, 26, 46, 40); ctx.quadraticCurveTo(44, 56, 32, 56); ctx.quadraticCurveTo(20, 56, 18, 40); ctx.quadraticCurveTo(18, 28, 32, 8); ctx.closePath();
    ctx.fillStyle = this.rad(ctx, 32, 40, 22, ['#ffffff', c.p, c.P]); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = this.TINTA; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(32, 8); ctx.quadraticCurveTo(48, 26, 46, 40); ctx.quadraticCurveTo(44, 56, 32, 56); ctx.quadraticCurveTo(20, 56, 18, 40); ctx.quadraticCurveTo(18, 28, 32, 8); ctx.closePath(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(27, 36, 3.5, 6, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },

  i_polvo(ctx, c) {
    ctx.beginPath(); ctx.moveTo(8, 52); ctx.quadraticCurveTo(32, 26, 56, 52); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 0, 30, 0, 52, ['#ffffff', c.p, c.P]));
    for (const [x, y, r] of [[22, 18, 7], [40, 12, 9], [48, 30, 5], [16, 34, 4]]) this.destello(ctx, x, y, r, c.p);
  },

  /* ============================== HABILIDADES ============================== */
  i_escudo(ctx, c) {
    ctx.beginPath(); ctx.moveTo(32, 8); ctx.quadraticCurveTo(44, 14, 54, 12); ctx.quadraticCurveTo(56, 42, 32, 58); ctx.quadraticCurveTo(8, 42, 10, 12); ctx.quadraticCurveTo(20, 14, 32, 8); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 10, 0, 54, 0, [Util.tono(c.p, 0.35), c.p, c.P]));
    ctx.beginPath(); ctx.moveTo(32, 14); ctx.quadraticCurveTo(41, 19, 48, 18); ctx.quadraticCurveTo(48, 40, 32, 51); ctx.quadraticCurveTo(16, 40, 16, 18); ctx.quadraticCurveTo(23, 19, 32, 14); ctx.closePath();
    this.pintar(ctx, this.lin(ctx, 16, 0, 48, 0, [Util.tono(c.P, 0.1), Util.tono(c.P, -0.3)]), 1.6);
    ctx.beginPath(); ctx.moveTo(32, 20); ctx.lineTo(36, 30); ctx.lineTo(32, 44); ctx.lineTo(28, 30); ctx.closePath(); this.pintar(ctx, c.s || '#f2c14e', 1.4);
    this.brillo(ctx, () => { ctx.moveTo(15, 16); ctx.quadraticCurveTo(15, 34, 24, 44); }, 0.55, 2);
  },

  i_estrella(ctx, c) {
    ctx.save(); ctx.shadowColor = c.p; ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 25, a = -Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * r, 34 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fillStyle = this.rad(ctx, 32, 34, 25, ['#ffffff', c.p, c.P]); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = this.TINTA; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
    this.destello(ctx, 26, 27, 5);
  },

  i_rayo(ctx, c) {
    ctx.save(); ctx.shadowColor = c.p; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(38, 6); ctx.lineTo(16, 36); ctx.lineTo(30, 36); ctx.lineTo(24, 58); ctx.lineTo(48, 26); ctx.lineTo(34, 26); ctx.closePath();
    ctx.fillStyle = this.lin(ctx, 16, 6, 48, 58, [c.s || '#fff8d6', c.p, c.P]); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = this.TINTA; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
  },

  i_corazon(ctx, c) {
    ctx.beginPath(); ctx.moveTo(32, 54); ctx.bezierCurveTo(6, 38, 8, 12, 24, 12); ctx.bezierCurveTo(30, 12, 32, 18, 32, 20);
    ctx.bezierCurveTo(32, 18, 34, 12, 40, 12); ctx.bezierCurveTo(56, 12, 58, 38, 32, 54); ctx.closePath();
    this.pintar(ctx, this.rad(ctx, 30, 30, 26, [Util.tono(c.p, 0.45), c.p, c.P]));
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(21, 22, 4, 6, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },

  i_gota(ctx, c) {
    ctx.beginPath(); ctx.moveTo(32, 6); ctx.quadraticCurveTo(52, 32, 50, 42); ctx.quadraticCurveTo(48, 58, 32, 58); ctx.quadraticCurveTo(16, 58, 14, 42); ctx.quadraticCurveTo(12, 32, 32, 6); ctx.closePath();
    this.pintar(ctx, this.rad(ctx, 30, 40, 24, [Util.tono(c.p, 0.5), c.p, c.P]));
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(25, 38, 3.5, 7, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  },

  i_fuego(ctx, c) {
    const forma = (s) => { ctx.beginPath(); ctx.moveTo(32, 6 * s + 32 * (1 - s)); ctx.quadraticCurveTo(32 + 26 * s, 30, 32 + 18 * s, 46); ctx.quadraticCurveTo(32 + 10 * s, 58, 32, 58); ctx.quadraticCurveTo(32 - 18 * s, 58, 32 - 18 * s, 42); ctx.quadraticCurveTo(32 - 18 * s, 30, 32 - 8 * s, 22); ctx.quadraticCurveTo(32 - 4 * s, 34, 32, 30); ctx.quadraticCurveTo(34, 18, 32, 6 * s + 32 * (1 - s)); ctx.closePath(); };
    ctx.save(); ctx.shadowColor = c.p; ctx.shadowBlur = 12; forma(1); ctx.fillStyle = this.lin(ctx, 0, 6, 0, 58, [c.s || '#ffd85a', c.p, c.P]); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = this.TINTA; ctx.lineWidth = 2.4; forma(1); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(0, 10); ctx.globalAlpha = 0.9; forma(0.55); ctx.fillStyle = this.lin(ctx, 0, 20, 0, 58, ['#ffffff', c.s || '#fff3c4']); ctx.fill(); ctx.restore();
  },

  i_calavera(ctx, c) {
    ctx.beginPath(); ctx.arc(32, 28, 19, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(44, 50); ctx.lineTo(20, 50); ctx.closePath();
    this.pintar(ctx, this.rad(ctx, 30, 28, 24, ['#ffffff', c.p, c.P]));
    ctx.save(); ctx.shadowColor = c.s; ctx.shadowBlur = 8; ctx.fillStyle = '#1a1626';
    for (const x of [24, 40]) { ctx.beginPath(); ctx.ellipse(x, 30, 5.5, 6.5, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = c.s || '#7d5cff'; for (const x of [24, 40]) { ctx.beginPath(); ctx.arc(x, 31, 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.shadowColor = 'transparent'; ctx.strokeStyle = this.TINTA; ctx.lineWidth = 1.6;
    for (const x of [27, 32, 37]) { ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, 50); ctx.stroke(); }
    ctx.fillStyle = '#1a1626'; ctx.beginPath(); ctx.moveTo(32, 36); ctx.lineTo(35, 41); ctx.lineTo(29, 41); ctx.closePath(); ctx.fill();
    ctx.restore();
  },

  i_torbellino(ctx, c) {
    ctx.save(); ctx.shadowColor = 'transparent';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = i / 40 * Math.PI * 1.6 + k * Math.PI * 2 / 3, r = 6 + i / 40 * 20;
        ctx[i ? 'lineTo' : 'moveTo'](32 + Math.cos(a) * r, 32 + Math.sin(a) * r * 0.9);
      }
      ctx.strokeStyle = this.TINTA; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = this.lin(ctx, 6, 6, 58, 58, [Util.tono(c.p, 0.4), c.p, c.P]); ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.restore();
    this.destello(ctx, 32, 32, 7);
  }
};
