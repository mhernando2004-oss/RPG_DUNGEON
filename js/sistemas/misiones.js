/* =====================================================================
   MISIONES, RANGOS DEL GREMIO, LOGROS Y BESTIARIO
   Escuchan los eventos del juego (nucleo/eventos.js) y actualizan su
   progreso solos.
   Juego.datos.misiones = { activas: {id: {progreso: []}}, completadas: {id: veces},
                            seguida, diarias: { fecha, ids, hechas } }
   ===================================================================== */
const NPC_SERVICIOS = new Set(['recepcionista', 'mercader', 'herrero', 'alquimista', 'posadera', 'banquero', 'entrenador', 'guardia']);

const Misiones = {
  get m() { return Juego.datos.misiones; },

  iniciar() {
    // Cada evento hace avanzar los objetivos que le correspondan
    const mapa = {
      enemigoDerrotado: (d, o) => (o.tipo === 'matar' && o.enemigo === d.id) || o.tipo === 'matarCualquiera',
      objetoForjado: (d, o) => o.tipo === 'forjar' || o.tipo === 'mejorarOForjar',
      mejora: (d, o) => o.tipo === 'mejorarOForjar' && d.exito,
      habilidadAprendida: (d, o) => o.tipo === 'habilidad',
      pisoDespejado: (d, o) => o.tipo === 'despejar',
      posada: (d, o) => o.tipo === 'posada',
      cofreAbierto: (d, o) => o.tipo === 'cofre',
      habilidadUsada: (d, o) => o.tipo === 'usarHabilidad',
      npcHablado: (d, o) => o.tipo === 'hablar',
      jefeDerrotado: (d, o) => o.tipo === 'jefe' && o.piso === d.piso
    };
    for (const [evento, coincide] of Object.entries(mapa)) {
      Eventos.escuchar(evento, (d) => this.avanzar((o) => coincide(d, o)));
    }
    Eventos.escuchar('*', () => { if (Juego.datos) { HUD.actualizarSeguimiento(); } });
  },

  def(id) { return MISIONES[id] || DIARIAS.find(d => d.id === id); },

  /** Misión a seguir cuando la actual termina: principal > secundaria > tablón > diaria */
  siguienteSeguida() {
    const prio = { principal: 0, secundaria: 1, tablon: 2 };
    const ids = Object.keys(this.m.activas).sort((a, b) => (prio[(MISIONES[a] || {}).tipo] ?? 3) - (prio[(MISIONES[b] || {}).tipo] ?? 3));
    return ids[0] || null;
  },

  /** Estado: bloqueada | disponible | activa | lista | completada */
  estado(id) {
    const def = this.def(id), m = this.m;
    if (m.activas[id]) return this.objetivosCumplidos(id) ? 'lista' : 'activa';
    if (m.completadas[id] && !def.repetible) return 'completada';
    const r = def.requiere || {};
    if (r.mision && !m.completadas[r.mision]) return 'bloqueada';
    if (r.rango && RANGOS.findIndex(x => x.letra === Juego.datos.jugador.rango) < RANGOS.findIndex(x => x.letra === r.rango)) return 'bloqueada';
    if (r.piso && Juego.datos.records.pisoMaximo < r.piso) return 'bloqueada';
    if (r.nivel && Juego.datos.jugador.nivel < r.nivel) return 'bloqueada';
    return 'disponible';
  },

  /** Valor actual de un objetivo */
  valorObjetivo(id, i) {
    const o = this.def(id).objetivos[i];
    const act = this.m.activas[id];
    if (o.tipo === 'piso') return Math.min(o.piso, Juego.datos.records.pisoMaximo) >= o.piso ? 1 : 0;
    if (o.tipo === 'recolectar') return Math.min(o.cantidad, Inventario.contar(o.objeto));
    if (o.tipo === 'visitar') return Juego.datos.flags['visitado_' + o.mapa] ? 1 : 0;
    return act ? act.progreso[i] || 0 : 0;
  },
  metaObjetivo(o) { return o.tipo === 'piso' || o.tipo === 'jefe' || o.tipo === 'visitar' ? 1 : (o.cantidad || 1); },
  objetivosCumplidos(id) { return this.def(id).objetivos.every((o, i) => this.valorObjetivo(id, i) >= this.metaObjetivo(o)); },

  avanzar(coincide) {
    for (const [id, act] of Object.entries(this.m.activas)) {
      const def = this.def(id);
      def.objetivos.forEach((o, i) => {
        if (coincide(o)) {
          const antes = this.objetivosCumplidos(id);
          act.progreso[i] = Math.min(this.metaObjetivo(o), (act.progreso[i] || 0) + 1);
          if (!antes && this.objetivosCumplidos(id)) {
            Notificaciones.mostrar('✔ Misión lista: ' + def.nombre, 'exito');
            Audio.sonido('raro');
            if (def.tipo === 'diaria') this.entregar(id);
          }
        }
      });
    }
  },

  aceptar(id) {
    if (this.estado(id) !== 'disponible') return false;
    const def = this.def(id);
    this.m.activas[id] = { progreso: def.objetivos.map(() => 0) };
    const prio = (x) => ({ principal: 0, secundaria: 1, tablon: 2 })[(MISIONES[x] || {}).tipo] ?? 3;
    if (!this.m.seguida || !this.m.activas[this.m.seguida] || prio(id) < prio(this.m.seguida)) this.m.seguida = id;
    Notificaciones.mostrar('Nueva misión: ' + def.nombre, 'info');
    Audio.sonido('carta');
    HUD.actualizarSeguimiento();
    Juego.guardar(true);
    return true;
  },

  abandonar(id) {
    delete this.m.activas[id];
    if (this.m.seguida === id) this.m.seguida = this.siguienteSeguida();
    HUD.actualizarSeguimiento();
  },

  entregar(id) {
    if (this.estado(id) !== 'lista') return false;
    const def = this.def(id);
    // Los objetos de recolección se entregan
    for (const o of def.objetivos) if (o.tipo === 'recolectar') Inventario.quitar(o.objeto, o.cantidad);
    delete this.m.activas[id];
    this.m.completadas[id] = (this.m.completadas[id] || 0) + 1;
    if (this.m.seguida === id) this.m.seguida = this.siguienteSeguida();
    const r = def.recompensa || {};
    Notificaciones.mostrar('¡Misión completada: ' + def.nombre + '!', 'especial');
    Audio.sonido('victoria');
    if (r.oro) Inventario.sumarOro(r.oro);
    for (const [obj, n, rareza] of r.objetos || []) Inventario.agregar(Items.apilable(obj) ? obj : Items.crear(obj, { rareza: rareza || 'comun' }), n || 1);
    if (r.xp) Progresion.ganarXP(r.xp);
    if (r.puntos) this.sumarPuntos(r.puntos);
    Eventos.emitir('misionCompletada', { id, tipo: def.tipo });
    HUD.actualizarSeguimiento();
    Juego.guardar(true);
    return true;
  },

  /* ------------------------- Rangos ------------------------- */
  sumarPuntos(n) {
    const d = Juego.datos;
    d.puntosGremio += n;
    Notificaciones.mostrar('+' + n + ' puntos de gremio', 'info');
    let idx = RANGOS.findIndex(r => r.letra === d.jugador.rango);
    while (idx + 1 < RANGOS.length && d.puntosGremio >= PUNTOS_RANGO[RANGOS[idx + 1].letra]) {
      idx++;
      d.jugador.rango = RANGOS[idx].letra;
      Notificaciones.mostrar('¡Ascenso! Ahora eres rango ' + RANGOS[idx].letra, 'especial');
      Audio.sonido('epico');
      Correo.enviarPlantilla('rango', { adjuntos: { oro: 80 * idx, objetos: [['pocion', idx], idx >= 3 ? ['polvo_estelar', 1] : ['mineral_hierro', 3]] } });
      Eventos.emitir('rangoSubido', { rango: RANGOS[idx].letra });
    }
    HUD.actualizar();
  },

  /* ------------------------- Diarias ------------------------- */
  comprobarDiarias() {
    const hoy = Util.fechaHoy();
    const dia = this.m.diarias;
    if (dia.fecha === hoy) return;
    for (const id of dia.ids || []) delete this.m.activas[id];
    const ids = [...DIARIAS].sort(() => Math.random() - 0.5).slice(0, DIARIAS_POR_DIA).map(d => d.id);
    this.m.diarias = { fecha: hoy, ids };
    for (const id of ids) { delete this.m.completadas[id]; this.m.activas[id] = { progreso: this.def(id).objetivos.map(() => 0) }; }
  },

  /* ------------------------- NPCs ------------------------- */
  /** Marca sobre el NPC: '?' si puedes entregar, '!' si te ofrece algo */
  marca(npcId) {
    let marca = null;
    for (const [id, def] of Object.entries(MISIONES)) {
      if (def.entregar === npcId && this.estado(id) === 'lista') return '?';
      if (def.dador === npcId && this.estado(id) === 'disponible' && def.tipo !== 'tablon') marca = '!';
    }
    return marca;
  },

  /** Diálogo de misión de un NPC (o null si no tiene nada que decir de misiones) */
  dialogoNPC(npcId) {
    const lista = Object.entries(MISIONES).filter(([, d]) => d.tipo !== 'tablon');
    const lista1 = lista.find(([id, d]) => d.entregar === npcId && this.estado(id) === 'lista');
    if (lista1) {
      const [id, d] = lista1;
      return { hablante: npcId, inicio: 'a', nodos: { a: { texto: d.textos.completar, accion: 'entregarMision', param: id, fin: true } } };
    }
    const oferta = lista.find(([id, d]) => d.dador === npcId && this.estado(id) === 'disponible');
    if (oferta) {
      const [id, d] = oferta;
      return { hablante: npcId, inicio: 'a', nodos: {
        a: { texto: d.textos.oferta, opciones: [
          { texto: 'Acepto (' + d.nombre + ')', accion: 'aceptarMision', param: id, fin: true },
          { texto: 'Ahora no', ir: 'no' }
        ] },
        no: { texto: ['Si cambias de idea, aquí estaré.'], fin: true }
      } };
    }
    if (!NPC_SERVICIOS.has(npcId)) {
      const activa = lista.find(([id, d]) => d.dador === npcId && this.estado(id) === 'activa');
      if (activa) return { hablante: npcId, inicio: 'a', nodos: { a: { texto: [activa[1].textos.progreso], fin: true } } };
    }
    return null;
  },

  /** Objetos de misión que sueltan los enemigos mientras la misión está activa */
  botinExtra(enemigoId) {
    const extra = [];
    for (const id of Object.keys(this.m.activas)) {
      const b = MISIONES[id] && MISIONES[id].botin;
      if (b && b.enemigo === enemigoId && Inventario.contar(b.objeto) === 0 && !extra.includes(b.objeto) && Math.random() < b.prob) extra.push(b.objeto);
    }
    return extra;
  },

  /* ------------------------- Seguimiento y marcador ------------------------- */
  seguida() { const id = this.m.seguida; return id && this.m.activas[id] ? id : null; },

  /** Texto del objetivo pendiente de la misión seguida */
  textoSeguimiento() {
    const id = this.seguida();
    if (!id) return null;
    const def = this.def(id);
    if (this.estado(id) === 'lista') return { nombre: def.nombre, texto: 'Entrégala a ' + this.nombreEntrega(def) };
    const i = def.objetivos.findIndex((o, k) => this.valorObjetivo(id, k) < this.metaObjetivo(o));
    const o = def.objetivos[i];
    const meta = this.metaObjetivo(o);
    return { nombre: def.nombre, texto: o.texto + (meta > 1 ? ` (${this.valorObjetivo(id, i)}/${meta})` : '') };
  },

  nombreEntrega(def) {
    if (def.entregar === 'tablon') return 'el tablón del gremio';
    if (!def.entregar) return 'nadie';
    const n = NPCS.find(x => x.id === def.entregar);
    return n ? n.nombre : def.entregar;
  },

  /** Punto del mundo al que apunta el marcador {mapa, x, y} en píxeles */
  destino() {
    const id = this.seguida();
    if (!id) return null;
    const def = this.def(id);
    const T = CONFIG.TILE;
    const npc = (nid) => { const n = NPCS.find(x => x.id === nid); return n ? { mapa: n.mapa, x: n.x * T, y: (n.y - 1.4) * T } : null; };
    if (this.estado(id) === 'lista') return def.entregar === 'tablon' ? { mapa: 'gremio', x: 4 * T, y: 2.4 * T } : npc(def.entregar);
    const o = def.objetivos.find((ob, k) => this.valorObjetivo(id, k) < this.metaObjetivo(ob));
    if (!o) return null;
    const torre = Torre.dentro() ? this.destinoEnTorre() : { mapa: 'claro', ...MAPAS.claro.puntos.entradaTorre };
    switch (o.tipo) {
      case 'forjar': case 'mejorarOForjar': return npc('herrero');
      case 'habilidad': return npc('entrenador');
      case 'posada': return npc('posadera');
      case 'hablar': return null;
      case 'visitar': return Torre.dentro() ? null : (Mundo.mapa && Mundo.mapa.id === o.mapa ? null : { mapa: 'claro', x: 8 * T, y: 29.5 * T });
      default: return torre;
    }
  },

  destinoEnTorre() {
    const T = CONFIG.TILE;
    const enemigo = Mundo.mapa.enemigos.find(e => e.vivo);
    if (enemigo) return { mapa: 'torre', x: enemigo.x, y: enemigo.y - 22 };
    const esc = Mundo.mapa.objetos.find(o => o.tipo === 'escalera');
    return esc ? { mapa: 'torre', x: esc.px + 16, y: esc.py - 20 } : null;
  },

  /** Si el destino está en otro mapa, apunta a la puerta que lleva hacia él */
  marcadorEnMapa(mapaActual) {
    const d = this.destino();
    if (!d) return null;
    if (d.mapa === mapaActual) return d;
    const T = CONFIG.TILE;
    if (mapaActual === 'gremio') return { x: 13 * T, y: 16.2 * T };            // salida del gremio
    if (mapaActual !== 'torre' && mapaActual !== 'claro') {                  // banco, posada, habitación: a la salida
      const s = Mundo.mapa.objetos.find(o => o.tipo === 'salida');
      return s ? { x: s.px + s.w * T / 2, y: s.py - 4 } : null;
    }
    if (mapaActual === 'torre') {
      const p = Mundo.mapa.objetos.find(o => o.tipo === 'portal');
      return p ? { x: p.px + 16, y: p.py - 4 } : null;
    }
    if (mapaActual === 'claro') {
      if (d.mapa === 'gremio') { const p = MAPAS.claro.puntos.puertaGremio; return { x: p.x * T, y: (p.y - 0.8) * T }; }              // puerta del gremio
      if (d.mapa === 'torre') return { ...MAPAS.claro.puntos.entradaTorre };
    }
    return null;
  }
};

/* =========================== BESTIARIO =========================== */
const Bestiario = {
  entrada(id) {
    const b = Juego.datos.bestiario;
    if (!b[id]) b[id] = { visto: false, derrotados: 0 };
    return b[id];
  },
  visto(id) { this.entrada(id).visto = true; },
  derrotado(id) {
    const e = this.entrada(id);
    e.visto = true;
    e.derrotados++;
    if (e.derrotados === 1) Notificaciones.mostrar('Bestiario: ' + ENEMIGOS[id].nombre + ' registrado', 'info');
  },
  completo() {
    return Object.entries(ENEMIGOS).filter(([, e]) => e.pisos[0] <= TORRE.pisosDisponibles)
      .every(([id]) => (Juego.datos.bestiario[id] || {}).derrotados > 0);
  }
};

/* =========================== LOGROS =========================== */
const Logros = {
  iniciar() {
    Eventos.escuchar('*', () => this.programar());
  },

  programar() {
    if (this._pendiente) return;
    this._pendiente = setTimeout(() => { this._pendiente = null; this.comprobar(); }, 300);
  },

  cumple(l) {
    const d = Juego.datos, j = d.jugador, c = l.cond, est = d.estadisticas;
    switch (c.tipo) {
      case 'piso': return d.records.pisoMaximo >= c.valor;
      case 'nivel': return j.nivel >= c.valor;
      case 'oro': return j.oro >= c.valor;
      case 'stat': return (est[c.clave] || 0) >= c.valor;
      case 'bestiario': return ((d.bestiario[c.enemigo] || {}).derrotados || 0) >= c.valor;
      case 'rango': return RANGOS.findIndex(r => r.letra === j.rango) >= RANGOS.findIndex(r => r.letra === c.valor);
      case 'rareza': return (est.rarezaMaxima || 0) >= c.valor;
      case 'set': return Stats.setsActivos(j).some(s => s.piezas >= c.valor);
      case 'bestiarioCompleto': return Bestiario.completo();
      default: return false;
    }
  },

  comprobar() {
    const d = Juego.datos;
    if (!d || !d.flags.registrado) return;
    // Rareza máxima conseguida (equipo actual + mochila)
    const todos = [...d.jugador.inventario, ...Object.values(d.jugador.equipo).filter(Boolean), ...d.almacen.items];
    for (const it of todos) if (!Items.apilable(it)) d.estadisticas.rarezaMaxima = Math.max(d.estadisticas.rarezaMaxima || 0, Items.indiceRareza(it.rareza));
    for (const l of LOGROS) {
      if (d.logros[l.id] || !this.cumple(l)) continue;
      d.logros[l.id] = Date.now();
      Notificaciones.mostrar('🏆 Logro: ' + l.nombre, 'especial');
      if (l.titulo && !d.jugador.titulos.includes(l.titulo)) {
        d.jugador.titulos.push(l.titulo);
        Notificaciones.mostrar('Nuevo título: «' + l.titulo + '»', 'exito');
      }
      Audio.sonido('epico');
    }
  }
};
