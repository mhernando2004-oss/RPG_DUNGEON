/* =====================================================================
   SUPERPUESTO (alta resolución)
   Un segundo canvas encima del juego, a la resolución real de la
   pantalla, para lo que debe verse nítido a cualquier zoom:
   números de daño flotantes, barras de vida de los monstruos,
   nombres de los jugadores en línea y marcas de alerta.
   ===================================================================== */
const Superpuesto = {
  canvas: null, ctx: null, dpr: 1,
  numeros: [],

  /** Estilo de cada tipo de número: color, tamaño relativo y si "salta" */
  ESTILOS: {
    dano:            { color: '#ffffff', borde: '#1b1d2b', tam: 1, peso: 700 },
    critico:         { color: '#ffd85a', borde: '#5a1e08', tam: 1.45, peso: 700, sufijo: '!', salto: true },
    recibido:        { color: '#ff6b6b', borde: '#2a0a10', tam: 1.05, peso: 700 },
    recibidoCritico: { color: '#ff3d3d', borde: '#2a0a10', tam: 1.35, peso: 700, sufijo: '!', salto: true },
    cura:            { color: '#7dffa0', borde: '#0a2a14', tam: 1.05, peso: 700 },
    mana:            { color: '#8fd3ff', borde: '#0a1a2a', tam: 1.05, peso: 700 },
    xp:              { color: '#d0a8ff', borde: '#1e0d30', tam: 0.85, peso: 600, lento: true },
    oro:             { color: '#f2c14e', borde: '#3a2808', tam: 0.85, peso: 600, lento: true },
    botin:           { color: '#e8e2cc', borde: '#1b1d2b', tam: 0.8, peso: 600, lento: true },
    buff:            { color: '#f2c14e', borde: '#3a2808', tam: 0.95, peso: 700, lento: true },
    esquiva:         { color: '#cfe6ff', borde: '#1b1d2b', tam: 0.8, peso: 600 },
    alerta:          { color: '#ff4d4d', borde: '#2a0a10', tam: 1.6, peso: 700, salto: true, corto: true },
    'estado-veneno':       { color: '#9be86a', borde: '#0f2a0a', tam: 0.85, peso: 600 },
    'estado-quemadura':    { color: '#ffa04a', borde: '#2a1206', tam: 0.85, peso: 600 },
    'estado-sangrado':     { color: '#ff7a84', borde: '#2a0a10', tam: 0.85, peso: 600 },
    'estado-aturdimiento': { color: '#ffe27a', borde: '#2a2206', tam: 0.85, peso: 600 }
  },

  iniciar() {
    this.canvas = document.getElementById('lienzo-fx');
    this.ctx = this.canvas.getContext('2d');
  },

  redimensionar(anchoCSS, altoCSS, dpr) {
    this.dpr = dpr;
    this.canvas.width = Math.round(anchoCSS * dpr);
    this.canvas.height = Math.round(altoCSS * dpr);
    this.canvas.style.width = anchoCSS + 'px';
    this.canvas.style.height = altoCSS + 'px';
  },

  /** Número flotante en una posición del mundo */
  numero(x, y, texto, tipo = 'dano') {
    const est = this.ESTILOS[tipo] || this.ESTILOS.dano;
    // Si ya hay muchos números juntos, se desplazan un poco para no taparse
    const cerca = this.numeros.filter(n => n.t < 0.3 && Math.abs(n.x - x) < 10 && Math.abs(n.y - y) < 8).length;
    this.numeros.push({
      x: x + (Math.random() - 0.5) * 6, y: y - cerca * 6, texto: texto + (est.sufijo || ''), est, t: 0,
      dur: est.corto ? 0.6 : est.lento ? 1.3 : 0.85, vx: (Math.random() - 0.5) * 14
    });
    if (this.numeros.length > 80) this.numeros.shift();
  },

  actualizar(dt) {
    for (let i = this.numeros.length - 1; i >= 0; i--) {
      const n = this.numeros[i];
      n.t += dt;
      n.x += n.vx * dt;
      n.y -= (n.est.lento ? 14 : 26) * dt * (1 - n.t / n.dur);
      if (n.t >= n.dur) this.numeros.splice(i, 1);
    }
  },

  limpiar() { this.numeros.length = 0; },

  /** Convierte del mundo a píxeles de este canvas */
  aLienzo(x, y) {
    const p = Juego.aPantalla(x, y);
    return { x: p.x * this.dpr, y: p.y * this.dpr };
  },

  dibujar() {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!Mundo.mapa || Juego.estado !== 'mundo') return;
    const esc = Juego.escalaCSS * this.dpr;      // píxeles de este canvas por píxel del mundo
    const base = Math.max(11, Math.round(5.2 * esc));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    // Barras de vida de los monstruos (cuando están en combate y heridos)
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo || e.jefe) continue;
      if (!e.elite && ((!e.agro && e.vida >= e.max) || (e.vida >= e.max && Juego.t - e.ultimoGolpe > 3))) continue;
      const p = this.aLienzo(...Iso.va(e.x, e.y, e.tam + 6 + e.z));
      const w = Math.round((e.elite ? 24 : 18) * esc), h = Math.max(3, Math.round(1.8 * esc));
      this.barra(ctx, p.x - w / 2, p.y, w, h, e.vida / e.max, e.estados);
      if (e.elite) {
        ctx.font = `700 ${Math.round(base * 0.8)}px 'Pixelify Sans', monospace`;
        this.textoBorde(ctx, '★ Élite', p.x, p.y - Math.round(esc * 3), '#ff6b6b', '#2a0a10', Math.max(2, esc * 0.6));
      }
    }

    // Nombres y vida de los compañeros en línea
    if (typeof Red !== 'undefined' && Red.conectado) {
      for (const r of Red.remotosEnZona()) {
        const p = this.aLienzo(...Iso.va(r.x, r.y, 29));
        ctx.font = `600 ${Math.round(base * 0.85)}px 'Pixelify Sans', monospace`;
        this.textoBorde(ctx, r.nombre, p.x, p.y - h(esc), '#cfe6ff', '#0b0e1a', Math.max(2, esc * 0.7));
        const w = Math.round(16 * esc), hh = Math.max(3, Math.round(1.5 * esc));
        this.barra(ctx, p.x - w / 2, p.y + Math.round(esc * 1.2), w, hh, r.vidaPct, null, '#6bdc6b');
      }
    }

    // Números flotantes
    for (const n of this.numeros) {
      const p = this.aLienzo(n.x, n.y);
      const prog = n.t / n.dur;
      let escala = n.est.tam;
      if (n.est.salto) escala *= prog < 0.12 ? 1 + (0.12 - prog) * 6 : 1;
      else escala *= prog < 0.1 ? 0.7 + prog * 3 : 1;
      ctx.globalAlpha = prog > 0.7 ? 1 - (prog - 0.7) / 0.3 : 1;
      ctx.font = `${n.est.peso} ${Math.round(base * escala)}px 'Pixelify Sans', monospace`;
      this.textoBorde(ctx, n.texto, p.x, p.y, n.est.color, n.est.borde, Math.max(2.5, base * escala * 0.22));
    }
    ctx.globalAlpha = 1;

    function h(e) { return Math.round(e * 3); }
  },

  textoBorde(ctx, texto, x, y, color, borde, grosor) {
    ctx.lineWidth = grosor;
    ctx.strokeStyle = borde;
    ctx.strokeText(texto, x, y);
    ctx.fillStyle = color;
    ctx.fillText(texto, x, y);
  },

  barra(ctx, x, y, w, h, pct, estados, color) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = 'rgba(7,9,16,0.85)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#3a1418';
    ctx.fillRect(x, y, w, h);
    const p = Util.limitar(pct, 0, 1);
    ctx.fillStyle = color || (p > 0.5 ? '#e0484f' : p > 0.25 ? '#f08a24' : '#ff3d3d');
    ctx.fillRect(x, y, Math.round(w * p), h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x, y, Math.round(w * p), Math.max(1, Math.round(h / 3)));
    // Puntitos de estados alterados bajo la barra
    if (estados && estados.length) {
      const r = Math.max(2, h * 0.6);
      estados.forEach((s, i) => {
        ctx.fillStyle = ESTADOS_RT[s.id].color;
        ctx.beginPath(); ctx.arc(x + r + i * (r * 2.6), y + h + r + 2, r, 0, Math.PI * 2); ctx.fill();
      });
    }
  }
};
