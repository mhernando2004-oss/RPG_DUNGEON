/* =====================================================================
   PANTALLA DE CARGA
   Ilustración pixel art de la Torre (dibujada por código, animada),
   título, barra de progreso con "Cargando..." y la versión en la
   esquina. Mientras se ve, se preparan de verdad los recursos del juego
   (fuentes, iconos, sprites y mapas) paso a paso.
   ===================================================================== */
const PantallaCarga = {
  el: null, canvas: null, ctx: null,
  ANCHO: 384, ALTO: 216,           // resolución de la ilustración (se escala sin suavizado)
  progreso: 0, mostrado: 0,
  t: 0, activo: false,
  copos: [], estrellas: [],
  fondo: null,                     // capa estática prerenderizada

  CONSEJOS: [
    'Los 20 pisos de la Torre son el TUTORIAL. Al final, una hoguera abre el mapa del mundo.',
    'Cuando un monstruo brilla en rojo, va a atacar: esquiva con Shift en el último momento.',
    'Mantén pulsado el botón de ataque para encadenar golpes sin parar.',
    'Las habilidades se aprenden con Kael, el entrenador del Claro.',
    'Los cofres de la Torre no siempre son cofres...',
    'El equipo raro, épico y legendario brilla en el suelo con un haz de luz.',
    'Q bebe una poción de vida y R una de maná, incluso en mitad del combate.',
    'Brann, el herrero, puede forjar equipo con los materiales de los monstruos.',
    'Desde el piso 10 vigila el Caballero sin Rostro. Nadie ha vuelto para contarlo.',
    'Lleva una técnica a nivel 3 y despertará: cada una gana un efecto nuevo.',
    'En el inventario, doble clic equipa o usa un objeto. La flecha verde marca lo que te mejora.',
    'El buzón del Claro recibe cartas sin remite. Léelas: alguien te está guiando.',
    'Garrick no habla del piso 2. Quizá algún día te lo cuente.'
  ],

  mostrar() {
    this.el = document.getElementById('pantalla-carga');
    this.canvas = document.getElementById('carga-lienzo');
    this.canvas.width = this.ANCHO; this.canvas.height = this.ALTO;
    this.ctx = this.canvas.getContext('2d');
    document.getElementById('carga-version').textContent = 'v' + CONFIG.VERSION_JUEGO;
    document.getElementById('carga-consejo').textContent = 'Consejo: ' + Util.elegir(this.CONSEJOS);
    this.crearCielo();
    this.activo = true;
    let ultimo = performance.now();
    const bucle = (ahora) => {
      if (!this.activo) return;
      const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
      this.t += dt;
      // La barra avanza suave hacia el progreso real
      this.mostrado += (this.progreso - this.mostrado) * Math.min(1, dt * 8);
      document.getElementById('carga-relleno').style.width = (this.mostrado * 100).toFixed(1) + '%';
      document.getElementById('carga-porcentaje').textContent = Math.round(this.mostrado * 100) + '%';
      this.dibujar(dt);
      requestAnimationFrame(bucle);
    };
    requestAnimationFrame(bucle);
  },

  /**
   * Ejecuta los pasos de carga uno a uno, actualizando la barra.
   * @param {Array<[string, Function]>} pasos [texto, función (puede ser async)]
   */
  async cargar(pasos) {
    const inicio = performance.now();
    for (let i = 0; i < pasos.length; i++) {
      const [texto, fn] = pasos[i];
      document.getElementById('carga-paso').textContent = texto;
      await new Promise(r => requestAnimationFrame(() => r()));   // deja pintar la barra
      await fn();
      this.progreso = (i + 1) / pasos.length;
    }
    // Tiempo mínimo para que la ilustración se llegue a ver
    const resto = 1700 - (performance.now() - inicio);
    if (resto > 0) await Util.esperar(resto);
    this.progreso = 1;
    document.getElementById('carga-paso').textContent = '¡Listo!';
    await Util.esperar(350);
  },

  async ocultar() {
    this.el.classList.add('saliendo');
    await Util.esperar(650);
    this.el.classList.add('oculto');
    this.activo = false;
  },

  /* ------------------------------ Ilustración ------------------------------ */
  crearCielo() {
    const rnd = Util.crearAleatorio ? Util.crearAleatorio(7) : Math.random;
    for (let i = 0; i < 90; i++) this.estrellas.push({ x: rnd() * this.ANCHO, y: rnd() * 110, f: rnd() * 6, b: rnd() < 0.15 });
    for (let i = 0; i < 120; i++) this.copos.push(this.nuevoCopo(true));
    this.fondo = this.prerenderizarFondo();
  },

  nuevoCopo(inicial) {
    return { x: Math.random() * (this.ANCHO + 40) - 20, y: inicial ? Math.random() * this.ALTO : -4,
      v: 8 + Math.random() * 16, d: Math.random() < 0.25 ? 2 : 1, f: Math.random() * 6 };
  },

  /** Cielo, luna, montañas y bosque lejano (no cambian: se dibujan una vez) */
  prerenderizarFondo() {
    const W = this.ANCHO, H = this.ALTO;
    const { canvas, ctx } = Util.crearCanvas(W, H);
    // Cielo por bandas (degradado "pixel")
    const bandas = ['#070a1c', '#0a0f26', '#0e1430', '#131a3b', '#1a1f47', '#241f52', '#30245a', '#3e2a5f', '#4e3263', '#5f3a66', '#6e4468'];
    const alto = 150 / bandas.length;
    bandas.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, Math.floor(i * alto), W, Math.ceil(alto) + 1); });
    // Tramado entre bandas para suavizar
    for (let i = 1; i < bandas.length; i++) {
      ctx.fillStyle = bandas[i];
      const y = Math.floor(i * alto) - 2;
      for (let x = (i % 2); x < W; x += 2) ctx.fillRect(x, y + (x % 4 === 0 ? 0 : 1), 1, 1);
    }
    ctx.fillStyle = '#6e4468'; ctx.fillRect(0, 150, W, H - 150);
    // Luna con halo
    const lx = 74, ly = 44;
    for (const [r, a] of [[30, 0.05], [22, 0.08], [17, 0.12]]) { ctx.fillStyle = `rgba(255,240,210,${a})`; this.circulo(ctx, lx, ly, r); }
    ctx.fillStyle = '#f4efd8'; this.circulo(ctx, lx, ly, 12);
    ctx.fillStyle = '#d9d2b8'; this.circulo(ctx, lx + 4, ly + 3, 3); this.circulo(ctx, lx - 5, ly - 3, 2); this.circulo(ctx, lx + 1, ly - 6, 1.5);
    ctx.fillStyle = '#fffbea'; ctx.fillRect(lx - 7, ly - 6, 2, 2);
    // Montañas lejanas (dos capas) con nieve
    this.montanas(ctx, 128, 26, '#2a2450', '#8a86b8', 11);
    this.montanas(ctx, 144, 20, '#1f1a3e', '#6f6a9e', 23);
    // Bosque lejano
    this.bosque(ctx, 160, 9, '#16233a', '#7f93b8', 31, 7);
    return canvas;
  },

  montanas(ctx, base, altura, color, nieve, semilla) {
    const W = this.ANCHO;
    let y = base - altura * 0.5, dir = 1;
    const rnd = this.semilla(semilla);
    const picos = [];
    for (let x = 0; x <= W; x++) {
      y += dir * (0.4 + rnd() * 0.9);
      if (y < base - altura || rnd() < 0.03) dir = 1;
      if (y > base - 4 || rnd() < 0.03) dir = -1;
      picos.push(y);
      ctx.fillStyle = color; ctx.fillRect(x, Math.round(y), 1, this.ALTO - Math.round(y));
    }
    // Nieve en las cumbres
    ctx.fillStyle = nieve;
    picos.forEach((py, x) => { if (py < base - altura * 0.6) ctx.fillRect(x, Math.round(py), 1, 2 + (x % 3 === 0 ? 1 : 0)); });
  },

  bosque(ctx, base, alto, color, nieve, semilla, paso) {
    const rnd = this.semilla(semilla);
    for (let x = -4; x < this.ANCHO + 4; x += paso * (0.6 + rnd() * 0.6)) {
      const h = alto * (0.7 + rnd() * 0.6);
      this.pino(ctx, Math.round(x), base, h, color, nieve);
    }
    ctx.fillStyle = color; ctx.fillRect(0, base, this.ANCHO, this.ALTO - base);
  },

  pino(ctx, x, base, h, color, nieve) {
    const w = Math.max(3, Math.round(h * 0.55));
    for (let i = 0; i < h; i++) {
      const anchoFila = Math.max(1, Math.round((i / h) * w));
      ctx.fillStyle = color;
      ctx.fillRect(x - (anchoFila >> 1), base - h + i, anchoFila, 1);
      // Escarcha en la parte de arriba de cada "piso" del árbol
      if (nieve && i % 4 === 1) { ctx.fillStyle = nieve; ctx.fillRect(x - (anchoFila >> 1), base - h + i, Math.max(1, anchoFila - 1), 1); }
    }
  },

  semilla(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; },
  circulo(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); },

  dibujar(dt) {
    const ctx = this.ctx, W = this.ANCHO, H = this.ALTO, t = this.t;
    ctx.drawImage(this.fondo, 0, 0);
    // Estrellas que titilan
    for (const e of this.estrellas) {
      const a = 0.35 + Math.sin(t * 2 + e.f) * 0.35 + 0.3;
      ctx.fillStyle = `rgba(255,250,230,${a})`;
      ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
      if (e.b && a > 0.8) { ctx.fillRect(Math.round(e.x) - 1, Math.round(e.y), 3, 1); ctx.fillRect(Math.round(e.x), Math.round(e.y) - 1, 1, 3); }
    }
    this.dibujarTorre(ctx, t);
    // Nubes que cruzan la torre a media altura
    this.nubes(ctx, t);
    // Bosque cercano y suelo nevado
    this.dibujarPrimerPlano(ctx, t);
    // Nieve
    ctx.fillStyle = '#ffffff';
    for (const c of this.copos) {
      c.y += c.v * dt; c.x += Math.sin(t * 1.3 + c.f) * 6 * dt - 4 * dt;
      if (c.y > H) Object.assign(c, this.nuevoCopo(false));
      ctx.globalAlpha = c.d === 2 ? 0.95 : 0.6;
      ctx.fillRect(Math.round(c.x), Math.round(c.y), c.d, c.d);
    }
    ctx.globalAlpha = 1;
    // Viñeta
    const g = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, W * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(3,4,12,0.65)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },

  /** La Torre: se estrecha al subir, ventanas encendidas y luz violeta en la cima */
  dibujarTorre(ctx, t) {
    const cx = 296, base = 178, cima = 18;
    const anchoAbajo = 46, anchoArriba = 24;
    // Resplandor violeta alrededor de la cima
    const pulso = 0.5 + Math.sin(t * 1.6) * 0.5;
    const g = ctx.createRadialGradient(cx, cima, 2, cx, cima, 70);
    g.addColorStop(0, `rgba(185,163,255,${0.45 + pulso * 0.2})`);
    g.addColorStop(0.4, `rgba(125,92,255,${0.16 + pulso * 0.08})`);
    g.addColorStop(1, 'rgba(125,92,255,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 80, 0, 160, 110);
    // Haz de luz que sube al cielo
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(200,185,255,${(0.08 + pulso * 0.06) * (1 - i / 6)})`;
      ctx.fillRect(cx - 3 + i * 0, 0, 6 - i, cima);
    }
    ctx.fillStyle = `rgba(240,232,255,${0.5 + pulso * 0.4})`; ctx.fillRect(cx - 1, 0, 2, cima);

    for (let y = cima; y <= base; y++) {
      const p = (y - cima) / (base - cima);
      const w = Math.round(anchoArriba + (anchoAbajo - anchoArriba) * Math.pow(p, 1.3));
      const x0 = cx - (w >> 1);
      // Piedra: lado iluminado por la luna (izquierda) y lado en sombra
      ctx.fillStyle = '#1b1d2b'; ctx.fillRect(x0 - 1, y, w + 2, 1);
      ctx.fillStyle = '#4c4a66'; ctx.fillRect(x0, y, w, 1);
      ctx.fillStyle = '#6a6888'; ctx.fillRect(x0, y, Math.round(w * 0.32), 1);
      ctx.fillStyle = '#34324a'; ctx.fillRect(x0 + Math.round(w * 0.7), y, w - Math.round(w * 0.7), 1);
      // Hiladas de ladrillo
      if (y % 5 === 0) { ctx.fillStyle = 'rgba(20,18,32,0.45)'; ctx.fillRect(x0, y, w, 1); }
      else if (y % 5 === 2 || y % 5 === 4) {
        ctx.fillStyle = 'rgba(20,18,32,0.35)';
        for (let bx = x0 + ((y % 10 < 5) ? 3 : 7); bx < x0 + w; bx += 8) ctx.fillRect(bx, y, 1, 1);
      }
      // Cornisas cada cierto tramo (con nieve encima)
      if ((y - cima) % 26 === 0 && y > cima + 4) {
        ctx.fillStyle = '#1b1d2b'; ctx.fillRect(x0 - 3, y - 1, w + 6, 4);
        ctx.fillStyle = '#7d7b9a'; ctx.fillRect(x0 - 2, y, w + 4, 2);
        ctx.fillStyle = '#eef3f8'; ctx.fillRect(x0 - 2, y - 1, w + 4, 1);
      }
    }
    // Ventanas en espiral: algunas parpadean
    for (let i = 0; i < 14; i++) {
      const y = cima + 10 + i * 11;
      if (y > base - 14) break;
      const p = (y - cima) / (base - cima);
      const w = anchoArriba + (anchoAbajo - anchoArriba) * Math.pow(p, 1.3);
      const off = Math.sin(i * 1.9) * w * 0.28;
      const x = Math.round(cx + off) - 1;
      const brillo = 0.65 + Math.sin(t * 3 + i * 2.3) * 0.2 + (i % 4 === 0 ? Math.sin(t * 9 + i) * 0.15 : 0);
      ctx.fillStyle = '#1b1d2b'; ctx.fillRect(x - 1, y - 1, 4, 6);
      ctx.fillStyle = `rgba(255,${Math.round(190 + brillo * 40)},110,${brillo})`; ctx.fillRect(x, y, 2, 4);
      ctx.fillStyle = `rgba(255,200,120,${0.12 * brillo})`; ctx.fillRect(x - 3, y - 2, 8, 8);
    }
    // Cristal de la cima
    ctx.fillStyle = '#1b1d2b'; ctx.fillRect(cx - 4, cima - 9, 8, 10);
    ctx.fillStyle = '#b9a3ff'; ctx.fillRect(cx - 3, cima - 8, 6, 8);
    ctx.fillStyle = '#f0e8ff'; ctx.fillRect(cx - 2, cima - 7, 2, 5);
    // Puerta con su luz
    ctx.fillStyle = '#1b1d2b'; ctx.fillRect(cx - 7, base - 15, 14, 15);
    ctx.fillStyle = '#0b0912'; ctx.fillRect(cx - 6, base - 14, 12, 14);
    ctx.fillStyle = `rgba(125,92,255,${0.35 + pulso * 0.25})`; ctx.fillRect(cx - 5, base - 12, 10, 12);
    ctx.fillStyle = '#f08a24'; ctx.fillRect(cx - 10, base - 14, 2, 3); ctx.fillRect(cx + 8, base - 14, 2, 3);
    ctx.fillStyle = '#ffd85a'; ctx.fillRect(cx - 10, base - 15 - (Math.sin(t * 12) > 0 ? 1 : 0), 2, 1); ctx.fillRect(cx + 8, base - 15 - (Math.sin(t * 11) > 0 ? 1 : 0), 2, 1);
  },

  nubes(ctx, t) {
    const filas = [[52, 0.18, 9, '#cbbfe8'], [64, 0.12, -6, '#a99bd0'], [96, 0.1, 5, '#8f7fb8']];
    for (const [y, a, vel, color] of filas) {
      const desp = (t * vel) % 140;
      ctx.fillStyle = Util.rgba(color, a);
      for (let x = -140; x < this.ANCHO + 140; x += 140) {
        const bx = Math.round(x + desp);
        ctx.fillRect(bx, y, 90, 3); ctx.fillRect(bx + 14, y - 2, 52, 2); ctx.fillRect(bx + 30, y + 3, 70, 2);
      }
    }
  },

  /** Bosque nevado cercano, el pueblo a los pies de la torre y el aventurero mirando */
  dibujarPrimerPlano(ctx, t) {
    if (!this._plano) {
      const { canvas, ctx: c } = Util.crearCanvas(this.ANCHO, this.ALTO);
      // Luces del pueblo
      for (const [x, y] of [[254, 177], [262, 179], [272, 181], [330, 178], [339, 176], [348, 180]]) {
        c.fillStyle = '#2a2235'; c.fillRect(x - 3, y - 4, 7, 5);
        c.fillStyle = '#7a3a2a'; c.fillRect(x - 4, y - 6, 9, 2);
        c.fillStyle = '#eef3f8'; c.fillRect(x - 4, y - 7, 9, 1);
        c.fillStyle = '#ffcf7a'; c.fillRect(x, y - 3, 1, 2);
      }
      this.bosque(c, 186, 16, '#0f1a2c', '#c3d1e0', 5, 9);
      // Suelo nevado con un camino hacia la torre
      c.fillStyle = '#c3d1e0'; c.fillRect(0, 186, this.ANCHO, 30);
      c.fillStyle = '#eef3f8';
      for (let y = 186; y < this.ALTO; y++) for (let x = 0; x < this.ANCHO; x += 1) if ((x * 7 + y * 13) % 11 < 6) c.fillRect(x, y, 1, 1);
      c.fillStyle = '#a7b5c9';
      for (let y = 186; y < this.ALTO; y++) {
        const p = (y - 186) / 30, w = 6 + p * 40, x = 296 - w / 2 - p * 110;
        c.fillRect(Math.round(x), y, Math.round(w), 1);
      }
      // Pinos grandes en los laterales
      this.pino(c, 18, 222, 70, '#0a1322', '#dbe5f0');
      this.pino(c, 44, 222, 52, '#0c1626', '#dbe5f0');
      this.pino(c, 372, 222, 78, '#0a1322', '#dbe5f0');
      // Roca y aventurero de espaldas con capa
      c.fillStyle = '#1b1d2b'; c.fillRect(84, 194, 34, 12); c.fillRect(88, 191, 26, 4);
      c.fillStyle = '#545668'; c.fillRect(86, 195, 30, 10); c.fillRect(89, 192, 24, 4);
      c.fillStyle = '#eef3f8'; c.fillRect(89, 191, 24, 2); c.fillRect(86, 194, 6, 1);
      const ax = 100, ay = 190;
      c.fillStyle = '#1b1d2b'; c.fillRect(ax - 4, ay - 17, 9, 18);
      c.fillStyle = '#7a2430'; c.fillRect(ax - 3, ay - 10, 7, 10);           // capa
      c.fillStyle = '#a8384a'; c.fillRect(ax - 3, ay - 10, 2, 9);
      c.fillStyle = '#c9592f'; c.fillRect(ax - 3, ay - 16, 7, 6);           // pelo
      c.fillStyle = '#e07a48'; c.fillRect(ax - 2, ay - 16, 3, 2);
      c.fillStyle = '#c9ccd6'; c.fillRect(ax + 5, ay - 18, 1, 12);          // espada a la espalda
      c.fillStyle = '#f2c14e'; c.fillRect(ax + 4, ay - 8, 3, 1);
      this._plano = canvas;
    }
    ctx.drawImage(this._plano, 0, 0);
    // Humo de las chimeneas del pueblo
    for (let i = 0; i < 3; i++) {
      const fase = (t * 0.6 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(220,220,235,${0.35 * (1 - fase)})`;
      ctx.fillRect(Math.round(263 + fase * 8), Math.round(170 - fase * 22), 2, 2);
      ctx.fillRect(Math.round(340 + fase * 8), Math.round(167 - fase * 22), 2, 2);
    }
  }
};
