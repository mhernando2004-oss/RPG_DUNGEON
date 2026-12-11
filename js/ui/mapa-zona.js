/* =====================================================================
   MAPA DE ZONA, MINIMAPA Y TRIPORTALES · estilo Lost Ark
   ---------------------------------------------------------------------
   El mapa se dibuja con la MISMA proyección isométrica que el juego
   (arriba en el mapa = arriba en la pantalla): las zonas transitables en
   pergamino claro con borde oscuro sobre fondo de pizarra, como los mapas
   de área de Lost Ark. Encima van los iconos (servicios, misiones,
   triportales, salidas) y los nombres de los lugares.
   · MapaZona.base(mapa, k): imagen del mapa a k píxeles por tile (caché).
   · Minimapa: esquina superior derecha, centrado en el jugador.
   · Triportales: se activan al acercarte; desde el mapa (M) te llevan a
     cualquier triportal activado de una zona abierta.
   ===================================================================== */
const ICONO_NPC = { recepcionista: 'pergamino', mercader: 'bolsa', herrero: 'espada', alquimista: 'gota', posadera: 'corazon', banquero: 'moneda', entrenador: 'estrella', guardia: 'persona', alcaldesa: 'estrella' };
const NOMBRE_EDIFICIO = { GREMIO: 'Gremio de Aventureros', TIENDA: 'Tienda', ALQUIMIA: 'Alquimia', BANCO: 'Banco', POSADA: 'Posada', CASA: 'Casa' };

const MapaZona = {
  /* ------------------------- Proyección ------------------------- */
  info(mapa, k) {
    const A = mapa.ancho, H = mapa.alto, pad = Math.round(k * 2);
    return { k, A, H, pad, W: Math.ceil((A + H) * k + pad * 2), Ht: Math.ceil((A + H) * k / 2 + pad * 2), ox: H * k + pad, oy: pad };
  },
  /** tile (tx, ty) → píxel del mapa */
  p(inf, tx, ty) { return { x: (tx - ty) * inf.k + inf.ox, y: (tx + ty) * inf.k / 2 + inf.oy }; },

  /* ------------------------- Imagen base ------------------------- */
  /** Celdas de medio tile por las que se puede andar */
  mascara(mapa) {
    if (mapa._mascaraZona) return mapa._mascaraZona;
    const A = mapa.ancho * 2, H = mapa.alto * 2, m = new Uint8Array(A * H);
    const GRANDES = ['edificio', 'entradaTorre', 'fuente', 'forja', 'mostrador', 'torre', 'chimenea'];
    const solidos = mapa.objetos.filter(o => GRANDES.includes(o.tipo) || o.w * o.h >= 4 || (o.tipo === 'imagen' && o.sprite === 'templo')).flatMap(o => o.solidos || []);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < A; cx++) {
      const caja = { x: cx * 8 + 1, y: cy * 8 + 1, w: 6, h: 6 };
      const libre = !mapa.esSolido(Math.floor(cx / 2), Math.floor(cy / 2)) && !solidos.some(sd => Util.rectsSeSolapan(caja, sd));
      m[cy * A + cx] = libre ? 1 : 0;
      if (libre) {
        // caja de lo transitable en la proyección (unidades de tile) para encuadrar el mapa
        const tx = cx / 2, ty = cy / 2;
        x0 = Math.min(x0, tx - ty - 0.5); x1 = Math.max(x1, tx - ty + 0.5);
        y0 = Math.min(y0, (tx + ty) / 2); y1 = Math.max(y1, (tx + ty) / 2 + 0.5);
      }
    }
    mapa._cajaZona = { x0, x1, y0, y1 };
    return (mapa._mascaraZona = m);
  },

  base(mapa, k) {
    mapa._basesZona = mapa._basesZona || {};
    const clave = k.toFixed(2);
    if (mapa._basesZona[clave]) return mapa._basesZona[clave];
    const inf = this.info(mapa, k);
    const m = this.mascara(mapa), A2 = mapa.ancho * 2;
    const lienzo = () => Util.crearCanvas(inf.W, inf.Ht);
    const rombo = (ctx, x0, y0, x1, y1) => {
      const a = this.p(inf, x0, y0), b = this.p(inf, x1, y0), c = this.p(inf, x1, y1), d = this.p(inf, x0, y1);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
    };
    // Máscaras: suelo transitable, agua y caminos
    const suelo = lienzo(), agua = lienzo(), camino = lienzo();
    suelo.ctx.beginPath(); agua.ctx.beginPath(); camino.ctx.beginPath();
    for (let cy = 0; cy < mapa.alto * 2; cy++) for (let cx = 0; cx < A2; cx++) {
      if (m[cy * A2 + cx]) rombo(suelo.ctx, cx / 2 - 0.02, cy / 2 - 0.02, cx / 2 + 0.52, cy / 2 + 0.52);
    }
    for (let ty = 0; ty < mapa.alto; ty++) for (let tx = 0; tx < mapa.ancho; tx++) {
      const t = mapa.tile(tx, ty);
      if (t === '~') rombo(agua.ctx, tx - 0.02, ty - 0.02, tx + 1.02, ty + 1.02);
      else if ((t === ':' || t === 's' || t === '=') && m[(ty * 2) * A2 + tx * 2]) rombo(camino.ctx, tx, ty, tx + 1, ty + 1);
    }
    for (const c of [suelo, agua, camino]) { c.ctx.fillStyle = '#fff'; c.ctx.fill(); }
    const tinte = (src, color) => {
      const c = lienzo(); c.ctx.drawImage(src.canvas, 0, 0);
      c.ctx.globalCompositeOperation = 'source-in'; c.ctx.fillStyle = color; c.ctx.fillRect(0, 0, inf.W, inf.Ht);
      return c.canvas;
    };
    const out = lienzo(), ctx = out.ctx;
    const g = Math.max(1, k / 6);
    // Sombra suave alrededor
    ctx.save(); ctx.filter = `blur(${Math.round(3 * g)}px)`; ctx.globalAlpha = 0.9;
    ctx.drawImage(tinte(suelo, '#000000'), 0, Math.round(2 * g)); ctx.restore();
    // Agua (lagos y estanques)
    const bordeAgua = tinte(agua, '#0f2632');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.drawImage(bordeAgua, dx * g, dy * g);
    ctx.drawImage(tinte(agua, '#2a5568'), 0, 0);
    // Contorno oscuro (8 direcciones)
    const borde = tinte(suelo, '#2b251c');
    for (let a = 0; a < 8; a++) ctx.drawImage(borde, Math.cos(a * Math.PI / 4) * 1.6 * g, Math.sin(a * Math.PI / 4) * 1.6 * g);
    // Relleno de pergamino con textura, caminos algo más oscuros y luz de arriba
    const relleno = lienzo(), rc = relleno.ctx;
    rc.drawImage(tinte(suelo, '#c3ac82'), 0, 0);
    rc.globalCompositeOperation = 'source-atop';
    rc.globalAlpha = 0.55; rc.drawImage(tinte(camino, '#a68d64'), 0, 0); rc.globalAlpha = 1;
    const grad = rc.createLinearGradient(0, 0, inf.W, inf.Ht);
    grad.addColorStop(0, 'rgba(255, 246, 220, 0.16)'); grad.addColorStop(1, 'rgba(40, 28, 10, 0.16)');
    rc.fillStyle = grad; rc.fillRect(0, 0, inf.W, inf.Ht);
    let s = 7;
    const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < inf.W * inf.Ht / 18; i++) {
      rc.fillStyle = azar() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(60,40,10,0.08)';
      rc.fillRect(Math.floor(azar() * inf.W), Math.floor(azar() * inf.Ht), g, g);
    }
    // borde interior más oscuro (da relieve)
    rc.save(); rc.filter = `blur(${Math.round(2 * g)}px)`; rc.globalAlpha = 0.35;
    const hueco = lienzo(); hueco.ctx.fillStyle = '#000'; hueco.ctx.fillRect(0, 0, inf.W, inf.Ht);
    hueco.ctx.globalCompositeOperation = 'destination-out'; hueco.ctx.drawImage(suelo.canvas, 0, 0);
    rc.drawImage(hueco.canvas, 0, 0); rc.restore();
    ctx.drawImage(relleno.canvas, 0, 0);
    const res = { canvas: out.canvas, inf };
    mapa._basesZona[clave] = res;
    return res;
  },

  /* ------------------------- Puntos de interés ------------------------- */
  puntos(mapa) {
    const lista = [];
    for (const o of mapa.objetos) {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      if (o.tipo === 'edificio' && o.cartel) lista.push({ tipo: 'lugar', x: cx, y: cy, nombre: NOMBRE_EDIFICIO[o.cartel] || o.cartel });
      else if (o.tipo === 'entradaTorre') lista.push({ tipo: 'lugar', x: cx, y: cy + 1, nombre: 'Puerta de la Torre', destacado: true });
      else if (o.tipo === 'forja') lista.push({ tipo: 'lugar', x: cx, y: cy, nombre: 'Forja' });
      else if (o.tipo === 'fuente') lista.push({ tipo: 'lugar', x: cx, y: cy, nombre: 'Fuente', menor: true });
      else if (o.tipo === 'imagen' && o.sprite === 'templo') lista.push({ tipo: 'lugar', x: cx, y: cy - 1, nombre: 'Templo de la Aurora', destacado: true });
      else if (o.tipo === 'hoguera' && !o.apagado) lista.push({ tipo: 'hoguera', x: cx, y: cy, nombre: 'Hoguera' });
      else if (o.tipo === 'escalera') lista.push({ tipo: 'escalera', x: cx, y: cy + 0.5, nombre: o.puertaCumbre ? 'Puerta de la Cumbre' : 'Escalera' });
      else if (o.tipo === 'portal') lista.push({ tipo: 'portal', x: cx, y: cy, nombre: 'Portal de salida' });
      else if (o.tipo === 'triportal') lista.push({ tipo: 'tp', x: cx, y: cy, id: o.tp, nombre: TRIPORTALES[o.tp].nombre });
      else if (o.tipo === 'borde' && o.destino) {
        const z = ZONAS_MUNDO[o.destino.mapa];
        lista.push({ tipo: 'salida', x: cx, y: cy, nombre: z ? z.nombre : (MAPAS[o.destino.mapa] || {}).nombre || o.destino.mapa });
      }
    }
    return lista;
  },

  /* ------------------------- Dibujo de iconos ------------------------- */
  /** Icono de triportal (círculo azul con triángulo) */
  iconoTP(ctx, x, y, r, activo, t) {
    ctx.save();
    if (activo) { ctx.shadowColor = 'rgba(90, 169, 255, 0.9)'; ctx.shadowBlur = 6 + Math.sin(t * 3) * 2; }
    ctx.fillStyle = activo ? '#1d5fc0' : '#3a3f4b';
    ctx.strokeStyle = activo ? '#bfe0ff' : '#7a808c'; ctx.lineWidth = Math.max(1, r / 5);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = activo ? '#ffffff' : '#9aa0ac';
    ctx.beginPath(); ctx.moveTo(x, y - r * 0.55); ctx.lineTo(x + r * 0.5, y + r * 0.35); ctx.lineTo(x - r * 0.5, y + r * 0.35); ctx.closePath(); ctx.fill();
    ctx.restore();
  },

  /** Círculo oscuro con un icono pixel dentro */
  iconoServicio(ctx, x, y, r, icono) {
    ctx.fillStyle = 'rgba(14, 16, 22, 0.92)'; ctx.strokeStyle = '#d9b36a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const url = Pixel.iconosURL[icono];
    if (url) {
      const img = this._imgs[icono] || (this._imgs[icono] = Object.assign(new Image(), { src: url }));
      if (img.complete) { ctx.imageSmoothingEnabled = false; const s = Math.round(r * 1.3); ctx.drawImage(img, Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
    }
  },
  _imgs: {},

  marcaMision(ctx, x, y, signo, t, e = 1) {
    const by = y - Math.abs(Math.sin(t * 4)) * 2 * e;
    ctx.font = `bold ${Math.round(14 * e)}px "Pixelify Sans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3 * e; ctx.strokeStyle = '#000'; ctx.strokeText(signo, x, by);
    ctx.fillStyle = signo === '?' ? '#9de57e' : '#ffd24a'; ctx.fillText(signo, x, by);
  },

  /** Flecha del jugador con cono de visión */
  flecha(ctx, x, y, ang, e = 1) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 34 * e);
    g.addColorStop(0, 'rgba(255, 240, 180, 0.35)'); g.addColorStop(1, 'rgba(255, 240, 180, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 34 * e, -0.55, 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = '#2a1a04'; ctx.lineWidth = 1.5 * e;
    ctx.beginPath(); ctx.moveTo(8 * e, 0); ctx.lineTo(-6 * e, -6 * e); ctx.lineTo(-3 * e, 0); ctx.lineTo(-6 * e, 6 * e); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  },

  /** Dirección de pantalla (ángulo) a partir de un vector del mundo */
  angulo(vx, vy) { return Math.atan2((vx + vy) / 2, vx - vy); },

  /**
   * Dibuja iconos y nombres sobre el mapa.
   * tr(tx, ty) → punto en el lienzo; e = escala de los iconos; op.etiquetas: nombres de lugares
   */
  capas(ctx, mapa, tr, t, e, op = {}) {
    const T = CONFIG.TILE;
    const puestas = [];
    /** Escribe un nombre en la primera posición libre (si no cabe, se omite) */
    const texto = (s, x, y, color, tam, borde = '#000', huecos = [[0, 0]]) => {
      ctx.font = `${Math.round(tam)}px "Pixelify Sans", sans-serif`;
      const w = ctx.measureText(s).width + 6, h = tam + 2;
      for (const [dx, dy] of huecos) {
        const r = { x: x + dx - w / 2, y: y + dy - h / 2, w, h };
        if (puestas.some(p => r.x < p.x + p.w && p.x < r.x + r.w && r.y < p.y + p.h && p.y < r.y + r.h)) continue;
        puestas.push(r);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = borde; ctx.lineJoin = 'round'; ctx.strokeText(s, x + dx, y + dy); ctx.fillStyle = color; ctx.fillText(s, x + dx, y + dy);
        return true;
      }
      return false;
    };
    const pts = this.puntos(mapa);
    // Salidas hacia otras zonas (en azul, como en Lost Ark)
    for (const p of pts) if (p.tipo === 'salida') {
      const q = tr(p.x, p.y);
      ctx.fillStyle = '#3a8ef0'; ctx.strokeStyle = '#0a1a30'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(q.x, q.y, 6 * e, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, 2.2 * e, 0, Math.PI * 2); ctx.fill();
    }
    // Hogueras, escaleras y portales
    for (const p of pts) {
      const q = tr(p.x, p.y);
      if (p.tipo === 'hoguera') { ctx.fillStyle = '#f08a24'; ctx.beginPath(); ctx.moveTo(q.x, q.y - 7 * e); ctx.quadraticCurveTo(q.x + 6 * e, q.y, q.x, q.y + 4 * e); ctx.quadraticCurveTo(q.x - 6 * e, q.y, q.x, q.y - 7 * e); ctx.fill(); ctx.strokeStyle = '#3a1404'; ctx.lineWidth = 1; ctx.stroke(); }
      if (p.tipo === 'escalera') { ctx.fillStyle = '#b48cff'; ctx.strokeStyle = '#1a0a30'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q.x, q.y - 7 * e); ctx.lineTo(q.x + 6 * e, q.y + 4 * e); ctx.lineTo(q.x - 6 * e, q.y + 4 * e); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      if (p.tipo === 'portal') { ctx.strokeStyle = '#8fd3ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q.x, q.y, 6 * e, 4 * e, 0, 0, Math.PI * 2); ctx.stroke(); }
    }
    // NPCs: servicios con icono, el resto como puntos; marcas de misión
    for (const n of mapa.npcs || []) {
      const q = tr(n.x / T, n.y / T);
      const ic = ICONO_NPC[n.def.id];
      if (ic) this.iconoServicio(ctx, q.x, q.y, 7 * e, ic);
      else { ctx.fillStyle = '#f4efe4'; ctx.strokeStyle = '#2a2219'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, 2.4 * e, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      const marca = typeof Misiones !== 'undefined' ? Misiones.marca(n.def.id) : null;
      if (marca) this.marcaMision(ctx, q.x + (ic ? 7 : 3) * e, q.y - 9 * e, marca, t, e);
    }
    // Enemigos (Torre)
    for (const en of mapa.enemigos || []) {
      if (!en.vivo) continue;
      const q = tr(en.x / T, en.y / T);
      ctx.fillStyle = en.jefe ? '#c07aff' : '#ff5a4a'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(q.x, q.y, (en.jefe ? 4.5 : 2.6) * e, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Triportales
    for (const p of pts) if (p.tipo === 'tp') {
      const q = tr(p.x, p.y);
      this.iconoTP(ctx, q.x, q.y, 7 * e, Triportales.activo(p.id), t);
      if (op.resaltarTP === p.id) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, 11 * e + Math.sin(t * 6) * 1.5, 0, Math.PI * 2); ctx.stroke(); }
    }
    // Destino de la misión seguida
    const dest = typeof Misiones !== 'undefined' && Misiones.destino ? Misiones.destino() : null;
    if (dest && dest.mapa === mapa.id) {
      const q = tr(dest.x / T, dest.y / T);
      const r = (9 + Math.sin(t * 4) * 2) * e;
      ctx.strokeStyle = 'rgba(255, 210, 74, 0.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 210, 74, 0.25)'; ctx.fill();
    }
    // Otros jugadores
    if (typeof Red !== 'undefined' && Red.remotos && Mundo.mapa === mapa) for (const r of Red.remotos.values()) {
      if (!r || !r.listo || r.zona !== Red.zonaActual()) continue;
      const q = tr(r.x / T, r.y / T);
      ctx.fillStyle = '#6fff8a'; ctx.strokeStyle = '#04200a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(q.x, q.y, 3.5 * e, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Jugador
    if (Mundo.jugador && Mundo.mapa === mapa) {
      const j = Mundo.jugador, q = tr(j.x / T, j.y / T);
      const m = j.mira || { x: 0.7, y: 0.7 };
      this.flecha(ctx, q.x, q.y, this.angulo(m.x, m.y), e);
    }
    // Nombres (solo en el mapa grande), encima de los iconos: primero los importantes, luego triportales, lugares y salidas
    if (op.etiquetas) {
      const lugares = pts.filter(p => p.tipo === 'lugar').sort((a, b) => (b.destacado ? 2 : b.menor ? 0 : 1) - (a.destacado ? 2 : a.menor ? 0 : 1));
      for (const p of lugares.filter(x => x.destacado)) { const q = tr(p.x, p.y); texto(p.nombre, q.x, q.y, '#ffe7a8', 15 * e, '#000', [[0, 0], [0, -16 * e], [0, 16 * e]]); }
      for (const p of pts.filter(x => x.tipo === 'tp')) { const q = tr(p.x, p.y); texto(p.nombre, q.x, q.y, Triportales.activo(p.id) ? '#9ccfff' : '#8a909c', 11 * e, '#04101e', [[0, 15 * e], [0, -15 * e], [60 * e, 0], [-60 * e, 0]]); }
      for (const p of lugares.filter(x => !x.destacado)) { const q = tr(p.x, p.y); texto(p.nombre, q.x, q.y, p.menor ? '#e6dccb' : '#f4efe4', (p.menor ? 11 : 13) * e, '#000', [[0, 0], [0, -14 * e], [0, 14 * e]]); }
      for (const p of pts.filter(x => x.tipo === 'salida')) { const q = tr(p.x, p.y); texto(p.nombre, q.x, q.y, '#7cc0ff', 12 * e, '#04101e', [[0, -14 * e], [0, 14 * e], [55 * e, 0], [-55 * e, 0]]); }
    }

  }
};

/* =====================================================================
   TRIPORTALES
   ===================================================================== */
const Triportales = {
  activo(id) { return !!(Juego.datos && Juego.datos.flags['tp_' + id]); },

  /** Se llama cada fotograma: activa el triportal al acercarse */
  comprobar() {
    const j = Mundo.jugador, mapa = Mundo.mapa;
    if (!j || !mapa || !Juego.datos) return;
    for (const o of mapa.objetos) {
      if (o.tipo !== 'triportal' || this.activo(o.tp)) continue;
      if (Math.hypot(j.x - (o.px + 8), j.y - (o.py + 8)) < 30) this.activar(o.tp);
    }
  },

  activar(id) {
    if (this.activo(id)) return;
    Juego.datos.flags['tp_' + id] = true;
    Notificaciones.mostrar(TRIPORTALES[id].nombre, 'especial', { etiqueta: 'Triportal activado' });
    Audio.sonido('raro');
    Juego.guardar(true);
  },

  /** ¿Se puede viajar a este triportal ahora? (motivo si no) */
  motivo(id) {
    const tp = TRIPORTALES[id];
    if (Torre.dentro()) return 'Los triportales no funcionan dentro de la Torre';
    if (!this.activo(id)) return 'Aún no has activado este triportal';
    if (!MapaMundo.desbloqueada(tp.mapa)) return 'Esa zona aún está cerrada';
    return null;
  },

  async viajar(id) {
    const tp = TRIPORTALES[id], motivo = this.motivo(id);
    if (motivo) { Notificaciones.mostrar(motivo, 'aviso'); return; }
    Ventana.cerrar();
    Audio.sonido('magia');
    const j = Mundo.jugador;
    if (j) for (let i = 0; i < 16; i++) Efectos.crear({ tipo: 'fx', x: j.x - 7 + (Math.random() - 0.5) * 12, y: j.y - 7, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 40, roce: 0.04, max: 0.6, color: '#ffffff', color2: '#5aa9ff', tam: 2 });
    await new Promise(r => setTimeout(r, 250));
    await Mundo.cambiarZona({ mapa: tp.mapa, x: tp.x, y: tp.y + 1.1, dir: 'abajo' }, 'Triportal · ' + tp.nombre);
  }
};

/* =====================================================================
   MINIMAPA (estilo Lost Ark): centrado en el jugador, con zoom
   ===================================================================== */
const Minimapa = {
  canvas: null, ctx: null,
  zoom: 1,
  ZOOMS: [0.7, 1, 1.4],

  iniciar() {
    this.canvas = document.getElementById('minimapa');
    this.ctx = this.canvas.getContext('2d');
    const cambiar = (d) => { const i = Util.limitar(this.ZOOMS.indexOf(this.zoom) + d, 0, this.ZOOMS.length - 1); this.zoom = this.ZOOMS[i]; };
    const mas = document.getElementById('mm2-mas'), menos = document.getElementById('mm2-menos'), mapa = document.getElementById('mm2-mapa');
    if (mas) mas.onclick = (e) => { e.stopPropagation(); cambiar(1); };
    if (menos) menos.onclick = (e) => { e.stopPropagation(); cambiar(-1); };
    if (mapa) mapa.onclick = (e) => { e.stopPropagation(); MapaMundo.abrir(false, 'zona'); };
  },

  preparar(mapa) {
    const zona = document.getElementById('minimapa-zona');
    if (zona) zona.textContent = mapa.nombre;
  },

  dibujar(t) {
    if (!Mundo.mapa || !this.canvas) return;
    Triportales.comprobar();
    const c = this.canvas, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = this.ctx, mapa = Mundo.mapa, T = CONFIG.TILE;
    const k = Math.round(7 * this.zoom * dpr * 4) / 4;
    const { canvas: base, inf } = MapaZona.base(mapa, k);
    const j = Mundo.jugador;
    const pj = j ? MapaZona.p(inf, j.x / T, j.y / T) : { x: inf.W / 2, y: inf.Ht / 2 };
    const ox = Math.round(w / 2 - pj.x), oy = Math.round(h / 2 - pj.y);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0d1016'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(base, ox, oy);
    const tr = (tx, ty) => { const q = MapaZona.p(inf, tx, ty); return { x: q.x + ox, y: q.y + oy }; };
    MapaZona.capas(ctx, mapa, tr, t, dpr * (0.85 + this.zoom * 0.15), {});
    // viñeta
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
};
