/* =====================================================================
   MUNDO
   Gestiona la zona actual: carga de mapas, transiciones con fundido,
   interacción con NPCs/objetos, burbujas de texto y el dibujado de
   toda la escena (suelo → objetos y personajes ordenados → efectos).
   ===================================================================== */
const Mundo = {
  mapa: null,
  jugador: null,
  cacheMapas: {},
  objetivo: null,          // con qué se puede interactuar ahora mismo
  transicionando: false,
  modoDecorado: false,     // pantalla de título: cámara automática, sin jugador
  burbujas: [],
  tiempoBurbuja: 4,

  obtenerMapa(id) {
    if (!this.cacheMapas[id]) this.cacheMapas[id] = new Mapa(id);
    return this.cacheMapas[id];
  },

  /** Carga una zona y coloca al jugador (x, y en tiles) */
  cargarMapa(id, x, y, dir) {
    this.mapa = this.obtenerMapa(id);
    this.limpiarBurbujas();
    Efectos.limpiar();
    Accion.reiniciar();
    Superpuesto.limpiar();
    for (const n of this.mapa.npcs) n.hablando = false;
    if (this.jugador) {
      this.jugador.x = x * CONFIG.TILE;
      this.jugador.y = y * CONFIG.TILE;
      this.jugador.dir = dir || 'abajo';
      const d = DIRECCIONES[this.jugador.dir];
      this.jugador.mira = { x: d.x, y: d.y };
      this.jugador.moviendose = false;
      Camara.centrar(this.jugador.x, this.jugador.y - 8, this.mapa);
    }
    Minimapa.preparar(this.mapa);
    document.body.classList.toggle('en-torre', id === 'torre');
    Audio.musica(MAPAS[id].musica || (id === 'gremio' ? 'gremio' : 'pueblo'));
    if (Juego.datos) {
      Object.assign(Juego.datos.mundo, { mapa: id, x, y, dir: dir || 'abajo' });
    }
  },

  /** Crea el jugador a partir de los datos de la partida */
  crearJugador() {
    const d = Juego.datos;
    this.jugador = new Jugador(d.mundo.x * CONFIG.TILE, d.mundo.y * CONFIG.TILE, d.mundo.dir);
  },

  /** Cambio de zona con fundido a negro y cartel con el nombre */
  async cambiarZona(destino, subtitulo) {
    if (this.transicionando) return;
    this.transicionando = true;
    Audio.sonido('puerta');
    await Paneles.fundido(() => {
      this.cargarMapa(destino.mapa, destino.x, destino.y, destino.dir);
    });
    Paneles.mostrarNombreZona(this.mapa.nombre, subtitulo || this.mapa.subtitulo);
    this.transicionando = false;
    Juego.guardar(true);
  },

  /* ----------------------------------------------------------------- */
  actualizar(dt, t) {
    if (!this.mapa) return;
    const j = this.jugador;

    // NPCs
    for (const n of this.mapa.npcs) n.actualizar(dt, this.modoDecorado ? null : j);

    if (this.modoDecorado || !j) {
      // Cámara que recorre el Claro lentamente en la pantalla de título
      const cx = this.mapa.anchoPx / 2 + Math.sin(t * 0.06) * this.mapa.anchoPx * 0.3;
      const cy = this.mapa.altoPx * 0.45 + Math.cos(t * 0.045) * this.mapa.altoPx * 0.22;
      Camara.seguir(cx, cy, this.mapa, dt);
      Efectos.actualizar(dt, this.mapa, Camara.vista, t);
      return;
    }

    const puedeMover = Juego.puedeMover();
    // En solitario, cualquier menú o diálogo congela el combate; en línea el mundo sigue
    const simular = Juego.estado === 'mundo' && !this.transicionando &&
      (Juego.bloqueos.size === 0 || (typeof Red !== 'undefined' && Red.conectado && !Juego.bloqueos.has('fundido')));
    if (puedeMover) Accion.entrada(dt, j);
    if (simular) j.actualizar(dt, this.mapa, this.mapa.npcs, puedeMover);
    else { j.moviendose = false; j.animar(dt); }
    Juego.datos.mundo.x = j.x / CONFIG.TILE;
    Juego.datos.mundo.y = j.y / CONFIG.TILE;
    Juego.datos.mundo.dir = j.dir;

    Camara.seguir(j.x, j.y - 8, this.mapa, dt);

    // Monstruos de la Torre y combate en tiempo real
    if (simular) {
      const objetivos = Accion.objetivos();
      const mando = Red.esAutoridad();
      for (const e of this.mapa.enemigos) { if (mando) e.actualizar(dt, this.mapa, objetivos); else e.interpolar(dt); }
      Accion.actualizarEstadosEnemigos(dt);
      Accion.actualizar(dt);
      // Los monstruos muertos se retiran al terminar su animación
      if (this.mapa.enemigos.some(e => !e.vivo && e.muriendo > 1)) this.mapa.enemigos = this.mapa.enemigos.filter(e => e.vivo || e.muriendo <= 1);
    }

    if (puedeMover && !j.muerto) {
      // Puertas, escaleras y portales
      // (solo al caminar o esquivar: el pasito de un ataque no te saca por una puerta)
      for (const p of this.mapa.puertas) {
        if (!(j.moviendose || j.esquiva) || !Util.rectsSeSolapan(j.caja, p.rect)) continue;
        if (p.destino) this.cambiarZona(p.destino);
        else if (p.accion === 'subir') Torre.subir();
        else if (p.accion === 'portal') Torre.salir('portal');
        break;
      }
      // Interacción: E / Intro (y Espacio fuera de la Torre, donde no se lucha)
      this.objetivo = this.buscarObjetivo();
      const usar = Entrada.consumir('usar') || (!Torre.dentro() && Entrada.consumir('atacar'));
      if (this.objetivo && usar) this.interactuar(this.objetivo);
    } else {
      this.objetivo = null;
    }

    this.actualizarBurbujas(dt);
    Efectos.actualizar(dt, this.mapa, Camara.vista, t);
  },

  /** Busca el interactuable más cercano delante del jugador */
  buscarObjetivo() {
    const j = this.jugador;
    const d = DIRECCIONES[j.dir];
    const frenteX = j.x + d.x * 10, frenteY = j.y - 4 + d.y * 10;
    let mejor = null, mejorDist = Infinity;
    for (const it of this.mapa.interactuables()) {
      const margen = CONFIG.ALCANCE_INTERACCION + (it.alcance || 0);
      const r = { x: it.rect.x - margen, y: it.rect.y - margen, w: it.rect.w + margen * 2, h: it.rect.h + margen * 2 };
      // Tiene que estar delante o muy cerca del centro del jugador
      if (!Util.puntoEnRect(frenteX, frenteY, r) && !Util.puntoEnRect(j.x, j.y - 4, { x: r.x + 6, y: r.y + 6, w: r.w - 12, h: r.h - 12 })) continue;
      const cx = it.rect.x + it.rect.w / 2, cy = it.rect.y + it.rect.h / 2;
      const dist = Util.distancia(frenteX, frenteY, cx, cy);
      if (dist < mejorDist) { mejorDist = dist; mejor = it; }
    }
    return mejor;
  },

  async interactuar(it) {
    if (it.tipo === 'npc') {
      const npc = it.npc;
      npc.hablando = true;
      npc.mirarA(this.jugador);
      this.quitarBurbuja(npc);
      Juego.datos.npcsHablados[npc.id] = (Juego.datos.npcsHablados[npc.id] || 0) + 1;
      Eventos.emitir('npcHablado', { id: npc.id });
      // Las misiones tienen prioridad (entregar u ofrecer)
      const dialogoMision = Misiones.dialogoNPC(npc.id);
      if (dialogoMision) await Dialogo.empezar(dialogoMision, { npc });
      else if (npc.def.dialogo) await Dialogo.abrir(npc.def.dialogo, { npc });
      else await Dialogo.abrirFrase(npc, npc.fraseAleatoria());
      npc.terminarConversacion();
    } else if (it.accion) {
      await ejecutarAccion(it.accion, null, { objeto: it.objeto });
    } else {
      await Dialogo.abrir(it.dialogo, { objeto: it.objeto });
    }
  },

  /** Aparta al jugador (al chocar con una barrera o al huir) */
  empujarJugador(dx, dy) {
    const j = this.jugador;
    const pasos = 8;
    for (let i = 0; i < pasos; i++) j.intentarMover(dx / pasos, dy / pasos, this.mapa, []);
  },

  empujarDesde(x, y, distancia) {
    const j = this.jugador;
    const dx = j.x - x, dy = j.y - y, d = Math.hypot(dx, dy) || 1;
    this.empujarJugador(dx / d * distancia, dy / d * distancia);
  },

  /* ------------------------- Burbujas de texto ------------------------- */
  actualizarBurbujas(dt) {
    this.tiempoBurbuja -= dt;
    if (this.tiempoBurbuja <= 0) {
      this.tiempoBurbuja = 4 + Math.random() * 5;
      const v = Camara.vista;
      const candidatos = this.mapa.npcs.filter(n => n.def.burbujas && !n.hablando &&
        !this.burbujas.some(b => b.npc === n) &&
        n.x > v.x + 10 && n.x < v.x + v.ancho - 10 && n.y > v.y + 30 && n.y < v.y + v.alto);
      if (candidatos.length) {
        const npc = Util.elegir(candidatos);
        const el = document.createElement('div');
        el.className = 'burbuja';
        el.textContent = Util.elegir(npc.def.burbujas);
        document.getElementById('capa-mundo').appendChild(el);
        this.burbujas.push({ npc, el, vida: 3.2 });
      }
    }
    for (let i = this.burbujas.length - 1; i >= 0; i--) {
      const b = this.burbujas[i];
      b.vida -= dt;
      if (b.vida <= 0) { b.el.remove(); this.burbujas.splice(i, 1); continue; }
      const p = Juego.aPantalla(b.npc.x, b.npc.y - (b.npc.sentado ? 22 : 26));
      b.el.style.left = p.x + 'px';
      b.el.style.top = p.y + 'px';
    }
  },

  quitarBurbuja(npc) {
    this.burbujas = this.burbujas.filter(b => { if (b.npc === npc) { b.el.remove(); return false; } return true; });
  },

  limpiarBurbujas() {
    for (const b of this.burbujas) b.el.remove();
    this.burbujas = [];
  },

  /** Aviso flotante "[E] Hablar" encima del objetivo */
  actualizarAviso() {
    const aviso = document.getElementById('aviso-interaccion');
    const boton = document.getElementById('boton-accion');
    const textoBoton = document.getElementById('boton-accion-texto');
    const it = this.objetivo;
    if (!it || this.modoDecorado) {
      aviso.classList.add('oculto');
      boton.classList.remove('disponible');
      textoBoton.textContent = '';
      return;
    }
    document.getElementById('aviso-texto').textContent = it.etiqueta;
    const ax = it.rect.x + it.rect.w / 2;
    const ay = it.tipo === 'npc' ? it.npc.y - (it.npc.sentado ? 22 : 25) : Objetos.limitesVisuales(it.objeto).y;
    const p = Juego.aPantalla(ax, ay);
    aviso.style.left = p.x + 'px';
    aviso.style.top = (p.y - 4) + 'px';
    aviso.classList.remove('oculto');
    boton.classList.add('disponible');
    textoBoton.textContent = it.etiqueta;
  },

  /* ----------------------------------------------------------------- */
  dibujar(ctx, t) {
    const mapa = this.mapa;
    if (!mapa) return;
    const cam = Camara.vista;
    ctx.fillStyle = mapa.exterior ? P.bosqueOscuro : '#0b0810';
    ctx.fillRect(0, 0, cam.ancho, cam.alto);

    // Suelo prerenderizado (solo la parte visible)
    const sx = Math.max(0, cam.x), sy = Math.max(0, cam.y);
    const sw = Math.min(cam.ancho, mapa.anchoPx - sx), sh = Math.min(cam.alto, mapa.altoPx - sy);
    if (sw > 0 && sh > 0) ctx.drawImage(mapa.suelo, sx, sy, sw, sh, sx - cam.x, sy - cam.y, sw, sh);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    // Capas fijas (fondo, paredes, suelo)
    for (const capa of ['fondo', 'pared', 'suelo']) {
      for (const o of mapa.objetos) if (o.capa === capa && !o.oculto && this.visible(o, cam)) Objetos.dibujar(ctx, o, t);
    }

    // Objetos y personajes ordenados por profundidad (Y de los pies)
    const lista = [];
    for (const o of mapa.objetos) if (o.capa === 'normal' && !o.oculto && this.visible(o, cam)) lista.push({ y: o.ordenY, o });
    for (const n of mapa.npcs) lista.push({ y: n.y, n });
    for (const e of mapa.enemigos) if (e.vivo || e.muriendo < 0.5) lista.push({ y: e.y, e });
    if (this.jugador && !this.modoDecorado) lista.push({ y: this.jugador.y, j: this.jugador });
    if (typeof Red !== 'undefined' && Red.conectado && !this.modoDecorado) for (const r of Red.remotosEnZona()) lista.push({ y: r.y, r });
    lista.sort((a, b) => a.y - b.y);
    ctx.restore();

    // Zonas de peligro y botín (por debajo de los personajes)
    if (!this.modoDecorado) Accion.dibujarSuelo(ctx, cam, t);

    for (const e of lista) {
      if (e.o) { ctx.save(); ctx.translate(-cam.x, -cam.y); Objetos.dibujar(ctx, e.o, t); ctx.restore(); }
      else if (e.n) e.n.dibujar(ctx, cam);
      else if (e.e) e.e.dibujar(ctx, cam);
      else if (e.j) this.dibujarJugador(ctx, cam);
      else if (e.r) e.r.dibujar(ctx, cam);
    }

    // Marcadores "!" (misión disponible) y "?" (lista para entregar)
    if (Juego.datos && !this.modoDecorado) {
      for (const n of mapa.npcs) {
        const marca = Misiones.marca(n.id);
        if (marca) this.dibujarExclamacion(ctx, n.x - cam.x, n.y - cam.y - (n.sentado ? 27 : 30) + Math.round(Math.sin(t * 4) * 1.5), marca);
      }
      this.dibujarMarcadorMision(ctx, cam, t);
    }

    // Resaltado dorado del objetivo
    if (this.objetivo && !this.modoDecorado) this.dibujarResaltado(ctx, cam, t);

    Efectos.dibujarParticulas(ctx, cam, t);
    Efectos.dibujarIluminacion(ctx, mapa, cam, t);
    // Tajos, proyectiles y rayos por encima de la oscuridad (se ven siempre vivos)
    if (!this.modoDecorado) Accion.dibujarEncima(ctx, cam, t);
  },

  dibujarJugador(ctx, cam) {
    const d = Juego.datos.jugador;
    this.jugador.dibujar(ctx, cam, d.apariencia, { clase: d.clase, equipo: Sprites.equipoDe(d) });
  },

  /** Rombo dorado sobre el objetivo de la misión seguida (o flecha en el borde) */
  dibujarMarcadorMision(ctx, cam, t) {
    const m = Misiones.marcadorEnMapa(this.mapa.id);
    if (!m) return;
    let x = m.x - cam.x, y = m.y - cam.y + Math.sin(t * 4) * 2;
    const margen = 10;
    const fuera = x < margen || y < margen || x > cam.ancho - margen || y > cam.alto - margen;
    x = Util.limitar(x, margen, cam.ancho - margen); y = Util.limitar(y, margen + 4, cam.alto - margen);
    x = Math.round(x); y = Math.round(y);
    const a = 0.75 + Math.sin(t * 6) * 0.25;
    ctx.fillStyle = P.contorno;
    for (let i = -4; i <= 4; i++) ctx.fillRect(x - (4 - Math.abs(i)) - 1, y + i, (4 - Math.abs(i)) * 2 + 3, 1);
    ctx.fillStyle = `rgba(242,193,78,${a})`;
    for (let i = -3; i <= 3; i++) ctx.fillRect(x - (3 - Math.abs(i)), y + i, (3 - Math.abs(i)) * 2 + 1, 1);
    if (fuera) { ctx.fillStyle = '#fff3c4'; ctx.fillRect(x, y, 1, 1); }
  },

  visible(o, cam) {
    const margen = 64;
    return o.px + o.w * 16 + margen > cam.x && o.px - margen < cam.x + cam.ancho &&
           o.py + o.h * 16 + margen > cam.y && o.py - margen * 2 < cam.y + cam.alto;
  },

  dibujarExclamacion(ctx, x, y, marca = '!') {
    x = Math.round(x); y = Math.round(y);
    if (marca === '?') {
      Pixel.rect(ctx, x - 3, y - 1, 7, 4, P.contorno); Pixel.rect(ctx, x + 1, y + 2, 3, 4, P.contorno); Pixel.rect(ctx, x - 1, y + 5, 3, 4, P.contorno); Pixel.rect(ctx, x - 1, y + 9, 3, 4, P.contorno);
      Pixel.rect(ctx, x - 2, y, 5, 2, '#7dffa0'); Pixel.rect(ctx, x + 2, y + 2, 1, 3, '#7dffa0'); Pixel.rect(ctx, x, y + 5, 2, 1, '#7dffa0'); Pixel.rect(ctx, x, y + 6, 1, 2, '#7dffa0'); Pixel.rect(ctx, x, y + 10, 1, 2, '#7dffa0');
      return;
    }
    ctx.fillStyle = P.contorno;
    ctx.fillRect(x - 2, y - 1, 5, 9); ctx.fillRect(x - 2, y + 9, 5, 4);
    ctx.fillStyle = P.dorado;
    ctx.fillRect(x - 1, y, 3, 7); ctx.fillRect(x - 1, y + 10, 3, 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(x - 1, y, 1, 3);
  },

  /** Esquinas doradas parpadeantes alrededor del objetivo (como el contorno de la imagen) */
  dibujarResaltado(ctx, cam, t) {
    const it = this.objetivo;
    let r;
    if (it.tipo === 'npc') r = { x: it.npc.x - 9, y: it.npc.y - (it.npc.sentado ? 21 : 24), w: 18, h: it.npc.sentado ? 20 : 26 };
    else r = Objetos.limitesVisuales(it.objeto);
    const a = 0.65 + Math.sin(t * 6) * 0.35;
    const x = Math.round(r.x - cam.x), y = Math.round(r.y - cam.y), w = Math.round(r.w), h = Math.round(r.h);
    const L = 4;
    ctx.fillStyle = `rgba(242,193,78,${a})`;
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      ctx.fillRect(sx > 0 ? cx : cx - L, cy - (sy > 0 ? 0 : 1), L, 1);
      ctx.fillRect(cx - (sx > 0 ? 0 : 1), sy > 0 ? cy : cy - L, 1, L);
    }
  }
};
