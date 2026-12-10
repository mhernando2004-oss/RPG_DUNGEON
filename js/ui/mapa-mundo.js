/* =====================================================================
   MAPA (tecla M) · estilo Lost Ark
   ---------------------------------------------------------------------
   Una ventana con dos pestañas:
   · Zona: mapa de la zona actual (MapaZona) con lugares, NPCs, misiones
     y TRIPORTALES: haz clic en uno activado para viajar.
   · Mundo: mapa pintado de Valdoria (continentes, mares, regiones) con
     zoom (rueda) y arrastre. Desde una hoguera se puede viajar.
   Datos: ZONAS_MUNDO, RUTAS_MUNDO y TRIPORTALES en js/datos/mundo.js
   ===================================================================== */
const MapaMundo = {
  ANCHO: 320, ALTO: 200,      // espacio de coordenadas de ZONAS_MUNDO
  RES: 2.5,                   // el mapa pintado se genera a 800×500
  _fondo: null,
  seleccion: null,
  desdeHoguera: false,
  pestana: 'zona',
  zoom: 1, panX: 0, panY: 0,
  _hits: [],

  /* ----------------------------- Estado ----------------------------- */
  desbloqueada(id) {
    const z = ZONAS_MUNDO[id];
    if (!z || z.proximamente) return false;
    return !z.requiere || !!Juego.datos.flags[z.requiere];
  },
  /** Zona en la que está el jugador (por mapa; los interiores cuentan como su zona) */
  zonaActual() {
    const m = Mundo.mapa ? Mundo.mapa.id : 'claro';
    if (m === 'aurora') return 'aurora';
    return 'claro';   // Claro, Gremio, banco, posada, habitación y Torre
  },

  /** Primera llegada a la zona principal */
  alLlegar(mapa) {
    const f = Juego.datos.flags;
    if (mapa === 'aurora' && !f.zonaPrincipal) {
      f.zonaPrincipal = true;
      setTimeout(() => {
        HUD.anuncio('¡Bienvenido a Villa Aurora! Aquí empieza tu aventura.', '#f2c14e');
        Notificaciones.mostrar('Has llegado a la zona principal. Habla con la alcaldesa Brisa en la plaza.', 'especial');
      }, 3200);
    }
  },

  /* ------------------------------ Ventana ------------------------------ */
  /** desdeHoguera: permite viajar entre zonas · pestana: 'zona' | 'mundo' */
  abrir(desdeHoguera, pestana, op = {}) {
    this.desdeHoguera = !!desdeHoguera;
    this.pestana = pestana || (desdeHoguera ? 'mundo' : 'zona');
    this.resaltarTP = op.tp || null;
    this.seleccion = this.seleccion && ZONAS_MUNDO[this.seleccion] ? this.seleccion : this.zonaActual();
    // Descansar en una hoguera cura (como en los juegos de rol clásicos)
    if (desdeHoguera) {
      const j = Juego.datos.jugador, t = Stats.total(j);
      if (j.vida < t.vida || j.mana < t.mana) { j.vida = t.vida; j.mana = t.mana; HUD.actualizar(); Notificaciones.mostrar('El calor de la hoguera te recupera', 'exito'); }
    }
    Ventana.abrir({ id: 'mapaMundo', titulo: 'Mapa', modo: 'la', render: (c) => this.render(c) });
    this._animar();
  },

  render(cuerpo) {
    const zonaMapa = Mundo.mapa ? Mundo.mapa.nombre : 'Zona';
    cuerpo.innerHTML = `
      <div class="la-ventanas">
        <section class="la-ventana la-mapa">
          <header class="la-cab"><span>${this.desdeHoguera ? 'Hoguera · Mapa' : 'Mapa'}</span><button class="la-x" data-accion="cerrar" title="Cerrar (Esc)">✕</button></header>
          <nav class="la-pestanas">
            <button class="${this.pestana === 'zona' ? 'activa' : ''}" data-accion="pestana" data-valor="zona">Zona · ${UI.esc(zonaMapa)}</button>
            <button class="${this.pestana === 'mundo' ? 'activa' : ''}" data-accion="pestana" data-valor="mundo">Mapa del mundo</button>
          </nav>
          <div class="mp-cuerpo" id="mp-cuerpo"></div>
        </section>
      </div>`;
    UI.acciones(cuerpo.querySelector('.la-cab'), { cerrar: () => Ventana.cerrar() });
    UI.acciones(cuerpo.querySelector('.la-pestanas'), { pestana: (v) => { this.pestana = v; Ventana.refrescar(); } });
    const caja = cuerpo.querySelector('#mp-cuerpo');
    if (this.pestana === 'zona') this.renderZona(caja); else this.renderMundo(caja);
  },

  /* ============================ PESTAÑA ZONA ============================ */
  renderZona(caja) {
    const mapa = Mundo.mapa;
    const enTorre = Torre.dentro();
    // Triportales: los de la zona actual primero, luego los de otras zonas abiertas
    const actual = mapa ? mapa.id : null;
    const ids = Object.keys(TRIPORTALES).filter(id => MapaMundo.desbloqueada(TRIPORTALES[id].mapa) || TRIPORTALES[id].mapa === actual)
      .sort((a, b) => (TRIPORTALES[b].mapa === actual) - (TRIPORTALES[a].mapa === actual));
    const porZona = {};
    for (const id of ids) (porZona[TRIPORTALES[id].mapa] = porZona[TRIPORTALES[id].mapa] || []).push(id);
    const lista = Object.entries(porZona).map(([m, lst]) => `
      <div class="mp-tp-zona">${UI.esc(MAPAS[m].nombre)}</div>
      ${lst.map(id => {
        const activo = Triportales.activo(id), motivo = Triportales.motivo(id);
        return `<button class="mp-tp ${activo ? 'activo' : ''} ${this.resaltarTP === id ? 'resaltado' : ''}" data-tp="${id}" ${motivo ? 'disabled' : ''} title="${UI.esc(motivo || 'Viajar')}">
          <i class="mp-tp-icono"></i><span>${UI.esc(TRIPORTALES[id].nombre)}</span><small>${activo ? (motivo ? '' : 'Viajar') : 'Sin activar'}</small></button>`;
      }).join('')}`).join('');
    caja.innerHTML = `
      <div class="mp-zona">
        <div class="mp-lienzo-caja">
          <canvas id="mp-zona-lienzo"></canvas>
          <div class="mp-titulo-zona"><small>${enTorre ? 'La Torre de los Cien Pisos' : mapa && mapa.exterior ? 'Valdoria' : 'Interior'}</small><b>${UI.esc(mapa ? mapa.nombre : '')}</b></div>
        </div>
        <aside class="mp-lado">
          <h5>Triportales</h5>
          ${enTorre ? '<p class="mp-ayuda">Los triportales no funcionan dentro de la Torre. Usa el portal azul de la sala para salir.</p>' : ''}
          <div class="mp-tp-lista">${lista || '<p class="mp-ayuda">No hay triportales cerca.</p>'}</div>
          <h5>Leyenda</h5>
          <ul class="mp-leyenda">
            <li><i class="ly-tp"></i>Triportal</li><li><i class="ly-salida"></i>Salida a otra zona</li>
            <li><i class="ly-servicio"></i>Servicio (tienda, forja...)</li><li><i class="ly-mision">!</i>Misión disponible · <b>?</b> lista</li>
            <li><i class="ly-destino"></i>Objetivo de la misión seguida</li><li><i class="ly-yo"></i>Tú</li>
          </ul>
          <p class="mp-ayuda">Acércate a un triportal para activarlo. Luego, haz clic en él (aquí o en el mapa) para viajar al instante.</p>
        </aside>
      </div>`;
    caja.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => Triportales.viajar(b.dataset.tp));
    const lienzo = caja.querySelector('#mp-zona-lienzo');
    lienzo.onclick = (e) => {
      const r = lienzo.getBoundingClientRect(), dpr = lienzo.width / r.width;
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      const hit = this._hits.find(h => Math.hypot(h.x - x, h.y - y) < h.r);
      if (hit) Triportales.viajar(hit.id);
    };
    lienzo.onmousemove = (e) => {
      const r = lienzo.getBoundingClientRect(), dpr = lienzo.width / r.width;
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      lienzo.style.cursor = this._hits.some(h => Math.hypot(h.x - x, h.y - y) < h.r && !Triportales.motivo(h.id)) ? 'pointer' : 'default';
    };
    this.dibujarZona(lienzo, performance.now() / 1000);
  },

  dibujarZona(lienzo, t) {
    const mapa = Mundo.mapa;
    if (!mapa || !lienzo) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(lienzo.clientWidth * dpr), h = Math.round(lienzo.clientHeight * dpr);
    if (!w || !h) return;
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    const ctx = lienzo.getContext('2d');
    MapaZona.mascara(mapa);
    const cz = mapa._cajaZona;
    const bw = cz.x1 - cz.x0, bh = cz.y1 - cz.y0;
    const k = Util.limitar(Math.floor(Math.min((w - 90 * dpr) / bw, (h - 110 * dpr) / bh) * 4) / 4, 4, 26);
    const { canvas: base, inf } = MapaZona.base(mapa, k);
    // centra la caja de lo transitable
    const cxp = ((cz.x0 + cz.x1) / 2) * k + inf.ox, cyp = ((cz.y0 + cz.y1) / 2) * k + inf.oy;
    const ox = Math.round(w / 2 - cxp), oy = Math.round(h / 2 - cyp + 18 * dpr);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(base, ox, oy);
    const tr = (tx, ty) => { const q = MapaZona.p(inf, tx, ty); return { x: q.x + ox, y: q.y + oy }; };
    const e = Util.limitar(k / (7 * dpr), 0.9, 1.6) * dpr;
    MapaZona.capas(ctx, mapa, tr, t, e, { etiquetas: true, resaltarTP: this.resaltarTP });
    this._hits = MapaZona.puntos(mapa).filter(p => p.tipo === 'tp').map(p => { const q = tr(p.x, p.y); return { x: q.x, y: q.y, r: 12 * e, id: p.id }; });
  },

  /* ============================ PESTAÑA MUNDO ============================ */
  renderMundo(caja) {
    const actual = this.zonaActual();
    const S = this.RES;
    const etiquetas = Object.entries(ZONAS_MUNDO).map(([id, z]) => {
      const libre = this.desbloqueada(id);
      return `<button class="mw-zona ${libre ? 'libre' : 'bloqueada'} ${id === this.seleccion ? 'sel' : ''} ${id === actual ? 'aqui' : ''} tipo-${z.tipo}"
        data-zona="${id}" style="left:${z.x * S / 8}%;top:${z.y * S / 5}%">
        <i class="mw-emblema"></i><span>${UI.esc(z.nombre)}</span></button>`;
    }).join('');
    const mares = [['Mar de las Brumas', 13, 64], ['Mar del Alba', 88, 40], ['Estrecho Helado', 52, 4], ['Bahía de Ámbar', 86, 92]]
      .map(([n, x, y]) => `<span class="mw-mar" style="left:${x}%;top:${y}%">${n}</span>`).join('');
    const z = ZONAS_MUNDO[this.seleccion], libre = this.desbloqueada(this.seleccion);
    let estado, boton = '';
    if (this.seleccion === actual) estado = '<span class="mw-estado aqui">Estás aquí</span>';
    else if (z.proximamente) estado = '<span class="mw-estado">Próximamente</span>';
    else if (!libre) estado = `<span class="mw-estado">${UI.esc(z.textoBloqueo || 'Bloqueada')}</span>`;
    else estado = '<span class="mw-estado libre">Abierta</span>';
    if (libre && this.seleccion !== actual) {
      boton = this.desdeHoguera
        ? `<button class="la-boton-sec dorado" data-accion="viajar">Viajar a ${UI.esc(z.nombre)}</button>`
        : `<p class="mp-ayuda">Viaja desde una hoguera o con un triportal activado de esa zona (pestaña Zona).</p>`;
    }
    const tps = Object.keys(TRIPORTALES).filter(id => TRIPORTALES[id].mapa === this.seleccion);
    const tpsActivos = tps.filter(id => Triportales.activo(id)).length;
    caja.innerHTML = `
      <div class="mw">
        <div class="mw-marco" id="mw-marco">
          <div class="mw-capa" id="mw-capa">
            <canvas id="mw-lienzo" width="${this.ANCHO * S}" height="${this.ALTO * S}"></canvas>
            ${mares}${etiquetas}
          </div>
          <div class="mw-controles">
            <button data-accion="zoom" data-valor="1" title="Acercar">+</button>
            <button data-accion="zoom" data-valor="-1" title="Alejar">−</button>
            <button data-accion="centrar" title="Centrar en tu posición">◎</button>
          </div>
          <div class="mw-rosa">N</div>
        </div>
        <aside class="mp-lado mw-lado">
          <div class="mw-det-cab">${z.principal ? '<small class="mw-principal">Zona principal</small>' : ''}<h4>${UI.esc(z.nombre)}</h4></div>
          <p class="mw-desc">${UI.esc(z.desc)}</p>
          ${estado}
          ${tps.length ? `<div class="mw-dato"><i class="mp-tp-icono"></i>Triportales <b>${tpsActivos}/${tps.length}</b></div>` : ''}
          <div class="mw-botones">${boton}</div>
          <h5>Regiones</h5>
          <div class="mw-lista">${Object.entries(ZONAS_MUNDO).map(([id, zz]) => `<button class="${id === this.seleccion ? 'sel' : ''} ${this.desbloqueada(id) ? '' : 'bloqueada'}" data-zona="${id}"><i class="mw-emblema mini tipo-${zz.tipo}"></i>${UI.esc(zz.nombre)}${id === actual ? ' <em>· aquí</em>' : ''}</button>`).join('')}</div>
        </aside>
      </div>`;
    caja.querySelectorAll('[data-zona]').forEach(b => b.onclick = (e) => { e.stopPropagation(); this.seleccion = b.dataset.zona; Audio.sonido('click'); Ventana.refrescar(); });
    UI.acciones(caja, {
      viajar: () => this.viajar(this.seleccion),
      zoom: (v) => this.ponerZoom(this.zoom * (Number(v) > 0 ? 1.35 : 1 / 1.35)),
      centrar: () => { const zz = ZONAS_MUNDO[actual]; this.ponerZoom(1.6, zz.x * S, zz.y * S, true); }
    });
    this.conectarArrastre(caja.querySelector('#mw-marco'));
    this.aplicarVista();
    this.dibujarMundo(caja.querySelector('#mw-lienzo').getContext('2d'), performance.now() / 1000);
  },

  /* --- Zoom y arrastre del mapa del mundo --- */
  ponerZoom(z, cx, cy, centrar) {
    const marco = document.getElementById('mw-marco');
    if (!marco) return;
    const W = marco.clientWidth, H = marco.clientHeight;
    const anterior = this.zoom;
    this.zoom = Util.limitar(z, 1, 2.6);
    if (centrar && cx != null) {
      const esc = W / (this.ANCHO * this.RES);
      this.panX = W / 2 - cx * esc * this.zoom; this.panY = H / 2 - cy * esc * this.zoom;
    } else {
      // mantiene el centro de la vista
      const mx = W / 2, my = H / 2;
      this.panX = mx - (mx - this.panX) * this.zoom / anterior;
      this.panY = my - (my - this.panY) * this.zoom / anterior;
    }
    this.aplicarVista();
  },
  aplicarVista() {
    const marco = document.getElementById('mw-marco'), capa = document.getElementById('mw-capa');
    if (!marco || !capa) return;
    const W = marco.clientWidth, H = marco.clientHeight;
    const minX = W - W * this.zoom, minY = H - H * this.zoom;
    this.panX = Util.limitar(this.panX, minX, 0); this.panY = Util.limitar(this.panY, minY, 0);
    capa.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    capa.style.setProperty('--inv-zoom', 1 / this.zoom);
  },
  conectarArrastre(marco) {
    let ini = null;
    marco.onpointerdown = (e) => { if (e.target.closest('button')) return; ini = { x: e.clientX, y: e.clientY, px: this.panX, py: this.panY }; marco.setPointerCapture(e.pointerId); marco.classList.add('arrastrando'); };
    marco.onpointermove = (e) => { if (!ini) return; this.panX = ini.px + e.clientX - ini.x; this.panY = ini.py + e.clientY - ini.y; this.aplicarVista(); };
    marco.onpointerup = () => { ini = null; marco.classList.remove('arrastrando'); };
    marco.onwheel = (e) => {
      e.preventDefault();
      const r = marco.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      const anterior = this.zoom;
      this.zoom = Util.limitar(this.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 1, 2.6);
      this.panX = mx - (mx - this.panX) * this.zoom / anterior;
      this.panY = my - (my - this.panY) * this.zoom / anterior;
      this.aplicarVista();
    };
  },

  async viajar(id) {
    const z = ZONAS_MUNDO[id];
    if (!z || !this.desbloqueada(id)) return;
    Ventana.cerrar();
    if (Torre.dentro()) { Accion.recogerTodo(); HUD.barraJefe(null); }
    await Mundo.cambiarZona(z.destino);
  },

  /** Anima el mapa (flecha, marcadores) mientras la ventana está abierta */
  _animar() {
    const paso = () => {
      if (!Ventana.abierta('mapaMundo')) return;
      const t = performance.now() / 1000;
      const cz = document.getElementById('mp-zona-lienzo');
      if (cz) this.dibujarZona(cz, t);
      const cm = document.getElementById('mw-lienzo');
      if (cm) this.dibujarMundo(cm.getContext('2d'), t);
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  },

  /* ------------------------------ Dibujo del mundo ------------------------------ */
  ruido(x, y) {
    const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  },
  fbm(x, y, oct = 4) {
    let s = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { s += this.ruido(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  },

  /** Altura del terreno en coordenadas 320×200 (>0 = tierra) */
  altura(x, y) {
    const dx = (x - 165) / 140, dy = (y - 104) / 86;
    let v = 1 - Math.hypot(dx, dy) + (this.fbm(x / 26, y / 26) - 0.5) * 0.9 + (this.fbm(x / 9, y / 9, 3) - 0.5) * 0.12 - 0.12;
    // islas
    for (const [ix, iy, r] of [[292, 24, 16], [300, 182, 13], [22, 178, 15], [18, 30, 11], [246, 192, 8], [118, 194, 7]]) {
      const dd = Math.hypot(x - ix, y - iy);
      if (dd > r * 1.6) continue;
      const d = 1 - dd / r + (this.fbm(x / 7 + 9, y / 7) - 0.5) * 0.7;
      v = Math.max(v, d * 0.6);
    }
    // bahías
    for (const [bx, by, r] of [[36, 104, 26], [300, 100, 22], [170, 200, 24]]) v -= Math.max(0, 1 - Math.hypot(x - bx, y - by) / r) * 0.5;
    return v;
  },

  /** Región (para el color del terreno) en coordenadas 320×200 */
  bioma(x, y, n) {
    const borde = (this.fbm(x / 14 + 4, y / 14) - 0.5) * 24;
    if (y + borde < 60 && x + borde < 120) return 'nieve';
    if (y + borde < 86 && x + borde >= 112 && x - borde < 212) return 'bosque';
    if (y - borde > 138 && x + borde > 192) return 'desierto';
    if (x - borde > 205 && y + borde < 92) return 'ciudadela';
    return n > 0.58 ? 'colinas' : 'pradera';
  },

  fondo() {
    if (this._fondo) return this._fondo;
    const S = this.RES, W = Math.round(this.ANCHO * S), H = Math.round(this.ALTO * S);
    const { canvas, ctx } = Util.crearCanvas(W, H);
    const img = ctx.createImageData(W, H), px = img.data;
    // Mapa de alturas
    const alt = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) alt[y * W + x] = this.altura(x / S, y / S);
    // Distancia a la costa (para el agua poco profunda): pasada simple de chaflán
    const dist = new Float32Array(W * H).fill(99);
    for (let i = 0; i < W * H; i++) if (alt[i] > 0) dist[i] = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x > 0) dist[i] = Math.min(dist[i], dist[i - 1] + 1); if (y > 0) dist[i] = Math.min(dist[i], dist[i - W] + 1); if (x > 0 && y > 0) dist[i] = Math.min(dist[i], dist[i - W - 1] + 1.41); if (x < W - 1 && y > 0) dist[i] = Math.min(dist[i], dist[i - W + 1] + 1.41); }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (x < W - 1) dist[i] = Math.min(dist[i], dist[i + 1] + 1); if (y < H - 1) dist[i] = Math.min(dist[i], dist[i + W] + 1); if (x < W - 1 && y < H - 1) dist[i] = Math.min(dist[i], dist[i + W + 1] + 1.41); if (x > 0 && y < H - 1) dist[i] = Math.min(dist[i], dist[i + W - 1] + 1.41); }
    const C = {
      pradera: [[96, 112, 62], [122, 128, 74]], colinas: [[118, 104, 70], [142, 126, 86]], bosque: [[44, 70, 44], [66, 92, 56]],
      nieve: [[150, 156, 164], [204, 210, 218]], desierto: [[176, 140, 84], [206, 172, 108]], ciudadela: [[110, 112, 84], [136, 134, 98]]
    };
    const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, h = alt[i];
      let c;
      if (h <= 0) {
        // Mar: profundo → poco profundo junto a la costa, con vetas suaves
        const d = dist[i];
        const prof = Math.min(1, d / 26);
        c = mezcla([44, 96, 104], [14, 34, 46], prof);
        const veta = this.fbm(x / 40 + 3, y / 18, 3);
        c = mezcla(c, [10, 26, 36], Math.max(0, veta - 0.55) * 0.9);
        if (d < 2.2) c = mezcla(c, [150, 180, 170], 0.55 * (1 - d / 2.2));          // espuma
        else if (d > 5 && d < 6.4 && this.ruido(x / 6, y / 6) > 0.5) c = mezcla(c, [80, 130, 136], 0.25); // ola
      } else {
        const xs = x / S, ys = y / S, n = this.fbm(xs / 6, ys / 6, 3);
        const b = this.bioma(xs, ys, n);
        c = mezcla(C[b][0], C[b][1], this.fbm(xs / 9 + 7, ys / 9, 3));
        // relieve: luz desde el noroeste
        const hx = alt[i + 1 < W * H ? i + 1 : i] - alt[i > 0 ? i - 1 : i], hy = alt[i + W < W * H ? i + W : i] - alt[i >= W ? i - W : i];
        const montes = b === 'nieve' ? 2.2 : b === 'colinas' ? 1.5 : 1;
        const luz = Util.limitar(0.6 - (hx + hy) * 45 * montes, 0.2, 1);
        c = mezcla(c, [20, 16, 12], (1 - luz) * 0.55);
        c = mezcla(c, [255, 244, 214], Math.max(0, luz - 0.75) * 0.6);
        // cumbres nevadas
        if (b === 'nieve' && h > 0.32 + this.ruido(xs, ys) * 0.1) c = mezcla(c, [244, 246, 250], 0.35);
        // costa oscura
        if (h < 0.02) c = mezcla(c, [40, 34, 24], 0.65);
      }
      px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // Suaviza el terreno (aspecto pintado) y vuelve a marcar la costa
    const suave = Util.crearCanvas(W, H);
    suave.ctx.filter = 'blur(1.4px)'; suave.ctx.drawImage(canvas, 0, 0);
    ctx.drawImage(suave.canvas, 0, 0);
    // Detalles pintados: árboles en el bosque, picos, dunas
    let s = 11;
    const azar = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let n = 0; n < 1400; n++) {
      const x = azar() * W, y = azar() * H, i = Math.floor(y) * W + Math.floor(x);
      if (alt[i] <= 0.04) continue;
      const b = this.bioma(x / S, y / S, this.fbm(x / S / 6, y / S / 6, 3));
      if (b === 'bosque' || (b === 'pradera' && azar() < 0.18)) {
        ctx.fillStyle = 'rgba(14, 28, 14, 0.55)'; ctx.beginPath(); ctx.arc(x + 1, y + 1, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b === 'bosque' ? 'rgba(52, 86, 46, 0.95)' : 'rgba(70, 96, 52, 0.9)'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(140, 170, 100, 0.5)'; ctx.fillRect(x - 1, y - 1.5, 1.4, 1);
      } else if ((b === 'nieve' || b === 'colinas') && azar() < (b === 'nieve' ? 0.6 : 0.2)) {
        const w = 5 + azar() * 6, h = w * 0.9;
        ctx.fillStyle = 'rgba(30, 28, 30, 0.5)'; ctx.beginPath(); ctx.moveTo(x - w, y + 1); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y + 1); ctx.fill();
        ctx.fillStyle = b === 'nieve' ? 'rgba(236, 240, 246, 0.9)' : 'rgba(150, 130, 96, 0.9)';
        ctx.beginPath(); ctx.moveTo(x - w * 0.15, y - h * 0.4); ctx.lineTo(x, y - h); ctx.lineTo(x - w * 0.7, y); ctx.fill();
      } else if (b === 'desierto' && azar() < 0.35) {
        ctx.strokeStyle = 'rgba(120, 84, 40, 0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y + 4, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      }
    }
    // Viñeta y bruma en los bordes
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,10,16,0.6)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    return (this._fondo = canvas);
  },

  dibujarMundo(ctx, t) {
    const S = this.RES;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.fondo(), 0, 0);
    // Caminos
    for (const [a, b] of RUTAS_MUNDO) {
      const A = ZONAS_MUNDO[a], B = ZONAS_MUNDO[b];
      const abierto = this.desbloqueada(a) && this.desbloqueada(b);
      const mx = (A.x + B.x) / 2 + (B.y - A.y) * 0.12, my = (A.y + B.y) / 2 - (B.x - A.x) * 0.12;
      ctx.save();
      ctx.setLineDash([5, 4]); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(20, 14, 6, 0.7)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(A.x * S, A.y * S); ctx.quadraticCurveTo(mx * S, my * S, B.x * S, B.y * S); ctx.stroke();
      ctx.strokeStyle = abierto ? '#f0d08a' : 'rgba(200, 186, 150, 0.55)'; ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    // Marcador de la zona actual
    const z = ZONAS_MUNDO[this.zonaActual()];
    if (z) {
      const r = 14 + Math.sin(t * 3) * 2;
      ctx.strokeStyle = 'rgba(255, 90, 60, 0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(z.x * S, z.y * S, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 210, 120, 0.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(z.x * S, z.y * S, r + 5, 0, Math.PI * 2); ctx.stroke();
    }
  }
};

// Se pinta en segundo plano tras la carga para que abrir el mapa sea instantáneo
window.addEventListener('load', () => setTimeout(() => { try { MapaMundo.fondo(); } catch (e) { /* sin mapa */ } }, 6000));
