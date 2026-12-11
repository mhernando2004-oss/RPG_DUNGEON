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
    CONFIG.ESCARCHA = this.mapa.escarcha;
    if (Juego.datos && Juego.datos.flags && !Juego.datos.flags['visitado_' + id]) {
      Juego.datos.flags['visitado_' + id] = true;
      Eventos.emitir('zonaVisitada', { mapa: id });
    }
    this.limpiarBurbujas();
    Efectos.limpiar();
    Accion.reiniciar();
    Superpuesto.limpiar();
    for (const n of this.mapa.npcs) n.hablando = false;
    if (this.jugador) {
      this.jugador.x = x * CONFIG.TILE;
      this.jugador.y = y * CONFIG.TILE;
      this.jugador.dir = dir || 'abajo';
      // La dirección guardada es de pantalla: mirar "abajo" en pantalla es (+1, +1) en el mundo
      const d = { abajo: [1, 1], arriba: [-1, -1], izquierda: [-1, 1], derecha: [1, -1] }[this.jugador.dir] || [1, 1];
      this.jugador.mira = { x: d[0] * 0.7071, y: d[1] * 0.7071 };
      this.jugador.moviendose = false;
      Camara.centrar(this.jugador.x - 8, this.jugador.y - 8, this.mapa);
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
    try {
      await Paneles.fundido(() => {
        this.cargarMapa(destino.mapa, destino.x, destino.y, destino.dir);
      });
    } catch (e) {
      // Si un mapa falla al cargarse, se vuelve al Claro en vez de dejar la pantalla en negro
      console.error('No se pudo cargar el mapa', destino.mapa, e);
      this.transicionando = false;
      if (destino.mapa !== 'claro') {
        Notificaciones.mostrar('Algo ha fallado al cargar la zona. Te llevamos de vuelta al Claro.', 'aviso');
        return this.cambiarZona({ mapa: 'claro', ...MAPAS.claro.puntos.frenteTorre, dir: 'abajo' });
      }
      return;
    }
    Paneles.mostrarNombreZona(this.mapa.nombre, subtitulo || this.mapa.subtitulo);
    this.transicionando = false;
    if (typeof MapaMundo !== 'undefined') MapaMundo.alLlegar(destino.mapa);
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

    Camara.seguir(j.x - 8, j.y - 8, this.mapa, dt);

    // Monstruos de la Torre y combate en tiempo real
    if (simular) {
      const objetivos = Accion.objetivos();
      const mando = Red.esAutoridad();
      for (const e of this.mapa.enemigos) { if (mando) e.actualizar(dt, this.mapa, objetivos); else e.interpolar(dt); }
      Accion.actualizarEstadosEnemigos(dt);
      Accion.actualizar(dt);
      Mascotas.actualizar(dt);
      // Los monstruos muertos se retiran al terminar su animación
      if (this.mapa.enemigos.some(e => !e.vivo && e.muriendo > 1)) this.mapa.enemigos = this.mapa.enemigos.filter(e => e.vivo || e.muriendo <= 1);
    }

    if (puedeMover && !j.muerto) {
      // Puertas, escaleras y portales
      // (solo al caminar o esquivar: el pasito de un ataque no te saca por una puerta)
      for (const p of this.mapa.puertas) {
        if (!(j.moviendose || j.esquiva) || !Util.rectsSeSolapan(j.caja, p.rect)) continue;
        if (p.destino && p.destino.bloqueo && !(p.destino.bloqueo.flag && Juego.datos.flags[p.destino.bloqueo.flag])) {
          // Camino cerrado: aviso y un pasito atrás
          if (!this._tAvisoBloqueo || Juego.t - this._tAvisoBloqueo > 1.5) { Notificaciones.mostrar(p.destino.bloqueo.texto, 'aviso'); Audio.sonido('error'); this._tAvisoBloqueo = Juego.t; }
          const dv = j.mira || { x: 0, y: 1 };
          this.empujarJugador(-dv.x * 12, -dv.y * 12);
          break;
        }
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
    const d = j.mira || DIRECCIONES[j.dir];
    const frenteX = j.x + d.x * 11, frenteY = j.y - 4 + d.y * 11;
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
      const p = Juego.aPantallaAlto(b.npc.x, b.npc.y, b.npc.sentado ? 24 : 30);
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
    let p;
    if (it.tipo === 'npc') p = Juego.aPantallaAlto(it.npc.x, it.npc.y, it.npc.sentado ? 22 : 28);
    else if (it.objeto && it.objeto._tope) {
      const v = Camara.vista, tp = it.objeto._tope;
      p = { x: (tp.x - v.x) * Juego.escalaCSS, y: (tp.y - v.y) * Juego.escalaCSS };
    } else p = Juego.aPantallaAlto(it.rect.x + it.rect.w / 2, it.rect.y + it.rect.h / 2, 18);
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
    if (!mapa.escena) EscenaIso.construir(mapa);

    // Personajes y monstruos (se ordenan junto a muros, árboles y objetos)
    const din = [];
    const dec = this.modoDecorado;
    for (const n of mapa.npcs) din.push(this.dinamico(n, () => n.dibujar(ctx, cam), n.sentado ? 22 : 27, 20));
    for (const e of mapa.enemigos) if (e.vivo || e.muriendo < 0.5) din.push(this.dinamico(e, () => e.dibujar(ctx, cam), e.tam + 6 + e.z, e.tam + 6));
    if (this.jugador && !dec) {
      const d = this.dinamico(this.jugador, () => this.dibujarJugador(ctx, cam), 27, 20);
      d.jugador = true; din.push(d);
    }
    if (Mascotas.ent && !dec) din.push(this.dinamico(Mascotas.ent, () => Mascotas.dibujar(ctx, cam, t), 22, 14));
    if (typeof Red !== 'undefined' && Red.conectado && !dec) for (const r of Red.remotosEnZona()) din.push(this.dinamico(r, () => r.dibujar(ctx, cam), 27, 30));

    EscenaIso.dibujar(ctx, mapa, cam, t, din, () => { if (!dec) Accion.dibujarSuelo(ctx, cam, t); });

    // Marcadores "!" (misión disponible) y "?" (lista para entregar)
    if (Juego.datos && !this.modoDecorado) {
      for (const n of mapa.npcs) {
        const marca = Misiones.marca(n.id);
        if (marca) { const q = Iso.pant(n.x, n.y, cam); this.dibujarExclamacion(ctx, q.x, q.y - (n.sentado ? 27 : 31) + Math.round(Math.sin(t * 4) * 1.5), marca); }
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

  /** Caja de orden y límites en pantalla de algo que se mueve */
  dinamico(e, dibujar, alto, ancho) {
    const p = Iso.p(e.x, e.y);
    return {
      minX: e.x - 4, maxX: e.x + 4, minY: e.y - 3, maxY: e.y + 3,
      sx0: p.x - ancho / 2 - 2, sx1: p.x + ancho / 2 + 2, sy0: p.y - alto - 4, sy1: p.y + 4, dibujar
    };
  },

  dibujarJugador(ctx, cam) {
    const d = Juego.datos.jugador;
    this.jugador.dibujar(ctx, cam, d.apariencia, { clase: d.clase, equipo: Sprites.equipoDe(d) });
  },

  /** Rombo dorado sobre el objetivo de la misión seguida (o flecha en el borde) */
  dibujarMarcadorMision(ctx, cam, t) {
    const m = Misiones.marcadorEnMapa(this.mapa.id);
    if (!m) return;
    const q = Iso.pant(m.x, m.y, cam);
    let x = q.x, y = q.y - 10 + Math.sin(t * 4) * 2;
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
           o.py + o.h * 16 + margen > cam.y && o.py - (o.margen ? o.margen[0] + 16 : margen * 2) < cam.y + cam.alto;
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

  /** Resaltado dorado del objetivo: esquinas alrededor del NPC o rombo en el suelo bajo el objeto */
  dibujarResaltado(ctx, cam, t) {
    const it = this.objetivo;
    const a = 0.6 + Math.sin(t * 6) * 0.4;
    ctx.fillStyle = `rgba(242,193,78,${a})`;
    if (it.tipo === 'npc') {
      const q = Iso.pant(it.npc.x, it.npc.y, cam);
      const h = it.npc.sentado ? 21 : 27, x = q.x - 10, y = q.y - h, w = 20, L = 4;
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
        ctx.fillRect(sx > 0 ? cx : cx - L, cy - (sy > 0 ? 0 : 1), L, 1);
        ctx.fillRect(cx - (sx > 0 ? 0 : 1), sy > 0 ? cy : cy - L, 1, L);
      }
      return;
    }
    // Rombo en el suelo alrededor de la zona de interacción
    const r = it.rect, m = 2;
    const esq = [[r.x - m, r.y - m], [r.x + r.w + m, r.y - m], [r.x + r.w + m, r.y + r.h + m], [r.x - m, r.y + r.h + m]].map(([x, y]) => Iso.pant(x, y, cam));
    for (let i = 0; i < 4; i++) Iso.lineaPixel(ctx, esq[i], esq[(i + 1) % 4], 3);
  }
};
