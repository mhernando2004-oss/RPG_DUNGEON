/* =====================================================================
   ACCIÓN: COMBATE EN TIEMPO REAL
   ---------------------------------------------------------------------
   - Ataque básico de cada clase (combos cuerpo a cuerpo o proyectiles)
   - Habilidades 1-4 con maná y enfriamiento en segundos
   - Esquiva (Shift) con invulnerabilidad breve
   - Proyectiles, golpes en área, estados alterados, botín en el suelo
   - Sensaciones: destello, empuje, temblor de cámara, parón (hit-stop)
     y números de daño flotantes (graficos/superpuesto.js)
   Las decisiones de los monstruos están en mundo/enemigos.js.
   ===================================================================== */
/** Trazos que se dibujan sobre el suelo (bajo los personajes) */
const TRAZOS_SUELO = new Set(['onda', 'giro', 'marca', 'runa', 'grieta', 'quemadura']);

const Accion = {
  proyectiles: [],
  trazos: [],        // efectos visuales breves: tajos, rayos, ondas
  lluvias: [],       // meteoros / lluvia de flechas pendientes
  botin: [],         // monedas y objetos en el suelo
  estelas: [],       // siluetas de la esquiva
  parada: 0,         // hit-stop (segundos con el mundo congelado)
  camaraLenta: 0,
  _stats: null, _tStats: 0,
  _avisoMana: 0,

  /** Añade un efecto visual (y lo comparte con los compañeros de la zona) */
  agregarTrazo(tr, remoto) {
    this.trazos.push(tr);
    if (!remoto && typeof Red !== 'undefined' && Red.conectado) {
      const { sigue, alImpactar, ...datos } = tr;
      Red.fx('trazo', datos);
    }
  },

  /** Efectos que llegan de otro jugador: solo se ven, no hacen daño */
  fxRemoto(tipo, d, autor) {
    if (tipo === 'trazo') {
      this.agregarTrazo({ ...d, t: 0 }, true);
      if (autor && (d.tipo === 'tajo' || d.tipo === 'giro') && Util.distancia(d.x, d.y, autor.x - 7, autor.y - 7) < 4) autor.anim = { t: 0, dur: 0.18, ang: d.ang || 0 };
    } else if (tipo === 'proyectil') {
      const def = PROYECTILES[d.tipo];
      if (!def) return;
      this.proyectiles.push({ tipo: d.tipo, def, propio: 'visual', x: d.x, y: d.y, vx: Math.cos(d.ang) * def.velocidad, vy: Math.sin(d.ang) * def.velocidad, ang: d.ang, recorrido: 0, golpeados: new Set(), t: 0, atraviesa: d.atraviesa });
      if (autor && d.jugador) autor.anim = { t: 0, dur: 0.14, ang: d.ang };
    } else if (tipo === 'anuncio') {
      this.anunciar(d.texto, d.color);
    }
  },

  /** Al cambiar de zona se limpia todo lo que estaba en el aire */
  reiniciar() {
    this.proyectiles.length = 0; this.trazos.length = 0; this.lluvias.length = 0;
    this.botin.length = 0; this.estelas.length = 0;
    this.parada = 0; this.camaraLenta = 0;
    const j = Mundo.jugador;
    if (j) { j.esquiva = null; j.anim = null; j.giro = null; j.vx = j.vy = 0; j.estados = []; j.aturdido = 0; }
    HUD.barraJefe(null);
    HUD.actualizarEstados();
  },

  /** Factor de tiempo del mundo (parón al golpear y cámara lenta al morir) */
  escalaTiempo(dt) {
    if (this.parada > 0) { this.parada -= dt; return 0.06; }
    if (this.camaraLenta > 0) { this.camaraLenta -= dt; return 0.35; }
    return 1;
  },

  /** Estadísticas del jugador (con caché: Stats.total es costoso) */
  stats() {
    if (!this._stats || Juego.t - this._tStats > 0.25) {
      const s = Stats.total(Juego.datos.jugador);
      const j = Mundo.jugador;
      if (j) for (const m of j.mods) s[m.stat] = (s[m.stat] || 0) + m.valor;
      this._stats = s; this._tStats = Juego.t;
    }
    return this._stats;
  },
  invalidar() { this._stats = null; },

  enCombate() {
    return Torre.dentro() && Mundo.mapa.enemigos.some(e => e.vivo && e.agro);
  },

  /** Jugadores a los que pueden atacar los monstruos (la red añade los remotos) */
  objetivos() {
    const lista = [];
    if (Mundo.jugador && !Mundo.jugador.muerto) lista.push(Mundo.jugador);
    if (typeof Red !== 'undefined' && Red.conectado) for (const r of Red.remotosEnZona()) lista.push(r);
    return lista;
  },

  /* =============================== Bucle =============================== */
  /** Lógica que avanza siempre (aunque haya un menú abierto): elixires y regeneración */
  actualizarSiempre(dt) {
    const d = Juego.datos;
    if (!d || Juego.estado !== 'mundo') return;
    const jd = d.jugador;
    // Elixires: duran segundos de juego
    if (jd.buffs.length) {
      let cambio = false;
      for (const b of jd.buffs) { b.restante = (b.restante ?? 120) - dt; if (b.restante <= 0) cambio = true; }
      if (cambio) {
        jd.buffs = jd.buffs.filter(b => b.restante > 0);
        Notificaciones.mostrar('El efecto de un elixir se ha agotado', 'info');
        this.invalidar(); HUD.actualizar();
      }
    }
  },

  /** Lógica de combate (solo con el mundo en marcha) */
  actualizar(dt) {
    const j = Mundo.jugador, d = Juego.datos;
    if (!j || !d) return;
    const jd = d.jugador, t = this.stats();

    // Regeneración
    const calma = !this.enCombate();
    jd.mana = Math.min(t.mana, jd.mana + t.mana * (calma ? COMBATE.REGEN_MANA_CALMA : COMBATE.REGEN_MANA) * dt);
    if (!j.muerto) {
      const regen = !Torre.dentro() ? COMBATE.REGEN_VIDA_CALMA : (calma ? COMBATE.REGEN_VIDA_TORRE : 0);
      if (regen) jd.vida = Math.min(t.vida, jd.vida + t.vida * regen * dt);
    }

    // Temporizadores del jugador
    j.cdAtaque = Math.max(0, j.cdAtaque - dt);
    j.tCombo = Math.max(0, j.tCombo - dt);
    j.cdEsquiva = Math.max(0, j.cdEsquiva - dt);
    j.cdPocion = Math.max(0, j.cdPocion - dt);
    j.invulnerable = Math.max(0, j.invulnerable - dt);
    j.flash = Math.max(0, j.flash - dt);
    for (const k in j.cdHab) j.cdHab[k] = Math.max(0, j.cdHab[k] - dt);
    if (j.anim) { j.anim.t += dt; if (j.anim.t >= j.anim.dur) j.anim = null; }
    if (j.mods.length) {
      for (const m of j.mods) m.t -= dt;
      const antes = j.mods.length;
      j.mods = j.mods.filter(m => m.t > 0);
      if (j.mods.length !== antes) this.invalidar();
    }
    this.actualizarEstadosJugador(j, jd, t, dt);
    if (j.giro) this.actualizarGiro(j, dt);
    if (j.esquiva && j.esquiva.ataque) this.golpesEmbestida(j);
    if (j.esquiva && Math.random() < 0.7) this.estelas.push({ x: j.x, y: j.y, dir: j.dir, f: j.fotograma, t: 0 });

    // Mundo
    this.actualizarProyectiles(dt);
    this.actualizarLluvias(dt);
    this.actualizarBotin(dt, j);
    for (let i = this.trazos.length - 1; i >= 0; i--) { const tr = this.trazos[i]; tr.t += dt; if (tr.t >= tr.dur) this.trazos.splice(i, 1); }
    for (let i = this.estelas.length - 1; i >= 0; i--) { this.estelas[i].t += dt; if (this.estelas[i].t > 0.25) this.estelas.splice(i, 1); }
    if (Red.esAutoridad()) this.separarEnemigos();

    // Luces dinámicas: proyectiles brillantes y una pequeña luz alrededor del jugador en la Torre
    const luces = Efectos.lucesDinamicas;
    luces.length = 0;
    if (Torre.dentro()) luces.push({ x: j.x - 8, y: j.y - 8, radio: 70, intensidad: 0.75, color: '#ffd9a0' });
    for (const p of this.proyectiles) if (p.def.luz) luces.push({ x: p.x, y: p.y, radio: 28, intensidad: 0.8, color: p.def.color });
    for (const tr of this.trazos) if (tr.luz) luces.push({ x: tr.x, y: tr.y, radio: tr.luz * (1 - tr.t / tr.dur), intensidad: 0.9, color: tr.color });

    // Muerte
    if (jd.vida <= 0 && !j.muerto) this.morirJugador(j);
    HUD.actualizarBarras();
  },

  /* ============================ Entrada del jugador ============================ */
  /** Ataques, habilidades, esquiva y pociones (solo si el jugador puede moverse) */
  entrada(dt, j) {
    if (j.muerto || j.aturdido > 0) return;
    if (Entrada.consumir('esquivar')) this.esquivar(j);
    if (Entrada.consumir('pocion')) this.beberPocion('vida');
    if (Entrada.consumir('pocionMana')) this.beberPocion('mana');
    if (Entrada.consumir('antidoto')) this.usarConsumible('antidoto');
    if (Entrada.consumir('bomba')) this.usarConsumible('bomba_fuego');
    if (!Torre.dentro()) return;
    for (let i = 0; i < 4; i++) if (Entrada.consumir('habilidad' + (i + 1))) this.usarHabilidad(i);
    // Mantener pulsado ataca sin parar; un toque rápido entre golpes queda "en cola"
    if (Entrada.consumir('atacar')) j.colaAtaque = 0.2;
    if (Entrada.mantenido('atacar')) j.colaAtaque = Math.max(j.colaAtaque, 0.05);
    if (j.colaAtaque > 0) {
      j.colaAtaque -= dt;
      if (j.cdAtaque <= 0 && !j.esquiva && !j.giro) { this.atacar(j); j.colaAtaque = 0; }
    }
  },

  /** Dirección de apuntado: ratón si se usa, si no el enemigo más cercano o hacia donde mira */
  apuntar(j) {
    const ox = j.x - 7, oy = j.y - 7;
    if (Entrada.ratonActivo()) {
      const m = Juego.aMundo(Entrada.raton.x, Entrada.raton.y);
      return Math.atan2(m.y - oy, m.x - ox);
    }
    const e = this.enemigoCercano(ox, oy, COMBATE.AUTOAPUNTADO, j.mira);
    if (e) return Math.atan2(e.cy - oy, e.cx - ox);
    return Math.atan2(j.mira.y, j.mira.x);
  },

  /** Punto del suelo apuntado (habilidades de zona) */
  puntoApuntado(j, maximo = 120) {
    if (Entrada.ratonActivo()) {
      const m = Juego.aMundo(Entrada.raton.x, Entrada.raton.y);
      const dx = m.x - j.x, dy = m.y - j.y, d = Math.hypot(dx, dy);
      if (d > maximo) return { x: j.x + dx / d * maximo, y: j.y + dy / d * maximo };
      return m;
    }
    const e = this.enemigoCercano(j.x - 7, j.y - 7, maximo + 20, j.mira);
    if (e) return { x: e.x, y: e.y };
    return { x: j.x + j.mira.x * 60, y: j.y + j.mira.y * 60 };
  },

  /** Enemigo vivo más cercano (da preferencia a los que están delante) */
  enemigoCercano(x, y, radio, mira) {
    if (!Mundo.mapa) return null;
    let mejor = null, mejorP = Infinity;
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo) continue;
      const dx = e.cx - x, dy = e.cy - y, d = Math.hypot(dx, dy);
      if (d > radio) continue;
      const delante = mira ? (dx * mira.x + dy * mira.y) / (d || 1) : 0;
      const p = d - delante * 30;
      if (p < mejorP) { mejorP = p; mejor = e; }
    }
    return mejor;
  },

  orientar(j, ang) {
    j.dir = Personaje.direccionDe(Math.cos(ang), Math.sin(ang), j.dir);
    j.mira = { x: Math.cos(ang), y: Math.sin(ang) };
  },

  /* ------------------------------ Ataque básico ------------------------------ */
  atacar(j) {
    const clase = Juego.datos.jugador.clase;
    const est = ESTILOS_ATAQUE[clase] || ESTILOS_ATAQUE.guerrero;
    const t = this.stats();
    const ang = this.apuntar(j);
    this.orientar(j, ang);
    const cadencia = est.cadencia * (1 - Math.min(0.3, t.velocidad * 0.007));
    if (est.tipo === 'corte') {
      const i = j.tCombo > 0 ? (j.combo + 1) % est.combo.length : 0;
      const final = i === est.combo.length - 1;
      j.combo = i;
      j.tCombo = est.ventanaCombo + cadencia;
      j.cdAtaque = final ? cadencia * 1.6 : cadencia;
      j.anim = { t: 0, dur: 0.18, ang, tipo: 'corte' };
      // un pequeño paso adelante en cada golpe
      j.vx += Math.cos(ang) * (final ? 70 : 40); j.vy += Math.sin(ang) * (final ? 70 : 40);
      this.corte(j, ang, {
        alcance: est.alcance * (final ? 1.15 : 1), arco: est.arco * (final ? 1.25 : 1), mult: est.combo[i],
        empuje: est.empuje[i], color: est.color, final, sentido: i % 2 ? -1 : 1
      });
      Audio.sonido('tajo');
    } else {
      j.cdAtaque = cadencia;
      j.anim = { t: 0, dur: 0.14, ang, tipo: 'disparo' };
      this.disparar(j, est.proyectil, ang, { mult: est.mult });
      Audio.sonido(est.proyectil === 'flecha' ? 'flecha' : 'magia');
    }
  },

  /** Golpe en arco delante del jugador */
  corte(j, ang, op) {
    const ox = j.x - 7, oy = j.y - 7;
    this.agregarTrazo({ tipo: 'tajo', x: ox, y: oy, ang, alcance: op.alcance, arco: op.arco, color: op.color || '#ffffff',
      t: 0, dur: op.final ? 0.2 : 0.15, grueso: op.final || op.grande, sentido: op.sentido || 1, sigue: j });
    const mitad = (op.arco * Math.PI / 180) / 2;
    let golpes = 0;
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo) continue;
      const dx = e.cx - ox, dy = e.cy - oy, d = Math.hypot(dx, dy);
      if (d > op.alcance + e.radio) continue;
      if (d > 8 && Math.abs(Util.difAngulo(Math.atan2(dy, dx), ang)) > mitad) continue;
      this.danarEnemigo(e, op.mult, { ...op, origen: { x: ox, y: oy } });
      golpes++;
    }
    if (golpes && op.final) Camara.temblor(2.5, 0.12);
    return golpes;
  },

  /** Esquiva: un impulso rápido con invulnerabilidad */
  esquivar(j) {
    if (j.cdEsquiva > 0 || j.esquiva) return;
    const E = COMBATE.ESQUIVA;
    const eje = Entrada.ejeMundo();
    let dx = eje.x, dy = eje.y;
    if (!dx && !dy) { dx = j.mira.x; dy = j.mira.y; }
    const d = Math.hypot(dx, dy) || 1;
    j.esquiva = { t: E.duracion, vx: dx / d * E.velocidad, vy: dy / d * E.velocidad };
    j.cdEsquiva = E.enfriamiento;
    j.invulnerable = Math.max(j.invulnerable, E.invulnerable);
    j.giro = null;
    Audio.sonido('esquiva');
    this.polvo(j.x, j.y, 4);
  },

  beberPocion(tipo) {
    const j = Mundo.jugador, jd = Juego.datos.jugador, t = this.stats();
    if (j.cdPocion > 0) return;
    const ids = tipo === 'vida' ? ['pocion', 'pocion_pequena'] : ['pocion_mana'];
    if (tipo === 'vida' && jd.vida >= t.vida) { Notificaciones.mostrar('Tienes la vida al máximo', 'info'); return; }
    if (tipo === 'mana' && jd.mana >= t.mana) { Notificaciones.mostrar('Tienes el maná al máximo', 'info'); return; }
    // Poción pequeña si basta; la grande si falta mucha vida
    const falta = t.vida - jd.vida;
    const orden = tipo === 'vida' && falta < 110 ? ['pocion_pequena', 'pocion'] : ids;
    const it = orden.map(id => jd.inventario.find(x => x.base === id)).find(Boolean);
    if (!it) { Notificaciones.mostrar(tipo === 'vida' ? 'No te quedan pociones de vida' : 'No te quedan pociones de maná', 'aviso'); Audio.sonido('error'); return; }
    const e = Items.base(it).efecto;
    Inventario.quitar(it.uid, 1);
    j.cdPocion = COMBATE.ENFRIAMIENTO_POCION;
    if (e.curar) { const c = Math.min(e.curar, t.vida - jd.vida); jd.vida += c; Superpuesto.numero(...Iso.va(j.x, j.y, 22), '+' + Math.round(c), 'cura'); }
    if (e.mana) { const c = Math.min(e.mana, t.mana - jd.mana); jd.mana += c; Superpuesto.numero(...Iso.va(j.x, j.y, 22), '+' + Math.round(c), 'mana'); }
    this.chispas(j.x - 8, j.y - 8, e.mana ? '#8fd3ff' : '#7dffa0', 10, -30);
    Audio.sonido('curar');
    Eventos.emitir('objetoUsado', { id: it.base });
    HUD.actualizar();
  },

  /** Objetos de uso rápido: F bomba de fuego (hacia el ratón) y G antídoto */
  usarConsumible(id) {
    const jd = Juego.datos.jugador, j = Mundo.jugador;
    const it = jd.inventario.find(x => x.base === id);
    if (!it) { Notificaciones.mostrar('No te queda ' + CATALOGO[id].nombre.toLowerCase(), 'aviso'); Audio.sonido('error'); return; }
    if (id === 'antidoto') {
      if (!j.estados.length && jd.vida >= this.stats().vida) { Notificaciones.mostrar('No lo necesitas ahora', 'info'); return; }
      if (j.cdPocion > 0) return;
      j.cdPocion = COMBATE.ENFRIAMIENTO_POCION;
    }
    Inventario.usar(it.uid);
    HUD.actualizar();
  },

  /* ------------------------------ Habilidades ------------------------------ */
  /** Las 4 habilidades activas aprendidas, en el orden del árbol */
  barra() {
    const jd = Juego.datos.jugador;
    return Object.keys(HABILIDADES).filter(id => HABILIDADES[id].clase === jd.clase && HABILIDADES[id].tipo === 'activa').slice(0, 4);
  },
  aprendida(id) { return (Juego.datos.jugador.habilidades[id] || 0) > 0; },

  usarHabilidad(ranura) {
    const j = Mundo.jugador, jd = Juego.datos.jugador;
    const id = this.barra()[ranura];
    if (!id) return;
    const h = HABILIDADES[id], rt = HABILIDADES_RT[id];
    if (!this.aprendida(id)) {
      if (Juego.t - this._avisoMana > 1.2) { Notificaciones.mostrar(h.nombre + ': se aprende a nivel ' + h.requiere.nivel + ' (tecla K)', 'info'); this._avisoMana = Juego.t; }
      Audio.sonido('error'); return;
    }
    if (j.cdHab[id] > 0 || j.esquiva) { Audio.sonido('error'); return; }
    const nivel = Progresion.nivelHabilidad(id);
    const coste = Progresion.valor(h.coste, nivel);
    if (jd.mana < coste) {
      if (Juego.t - this._avisoMana > 1.2) { Notificaciones.mostrar('No tienes maná suficiente', 'aviso'); this._avisoMana = Juego.t; }
      Audio.sonido('error'); HUD.sinMana(ranura);
      return;
    }
    jd.mana -= coste;
    j.cdHab[id] = rt.enfriamiento;
    Eventos.emitir('habilidadUsada', { id });
    const e = h.efecto;
    const op = { mult: e.dano ? Progresion.valor(e.dano, nivel) : 0, estado: e.estado, nivel, criticoExtra: e.criticoExtra ? Progresion.valor(e.criticoExtra, nivel) : 0, aturdeSeg: rt.aturdeSeg };
    const ang = this.apuntar(j);
    this.orientar(j, ang);
    j.anim = { t: 0, dur: 0.22, ang, tipo: 'habilidad' };
    const despertar = nivel >= 3;          // nivel 3: la habilidad «despierta» y gana un efecto extra
    const ox = j.x - 7, oy = j.y - 7;
    if (despertar) this.trazos.push({ tipo: 'destello', x: ox, y: oy, r: 26, color: rt.color || '#fff3c4', t: 0, dur: 0.25 });
    switch (rt.forma) {
      case 'corte': {
        this.corte(j, ang, { ...op, alcance: rt.alcance, arco: rt.arco, empuje: rt.empuje, color: rt.color, grande: true, final: true });
        Camara.temblor(rt.temblor || 3, 0.15);
        const fx = j.x + Math.cos(ang) * rt.alcance * 0.55, fy = j.y + Math.sin(ang) * rt.alcance * 0.55;
        this.chispas(ox + Math.cos(ang) * 18, oy + Math.sin(ang) * 18, rt.color, 10);
        this.agregarTrazo({ tipo: 'destello', x: ox + Math.cos(ang) * 16, y: oy + Math.sin(ang) * 16, r: 22, color: rt.color, t: 0, dur: 0.2 });
        if (id === 'golpe_brutal' || id === 'golpe_aturdidor') {
          // golpe contra el suelo: grietas y polvo
          this.agregarTrazo({ tipo: 'grieta', x: fx, y: fy, r: rt.alcance * 0.7, n: 7, ang, color: id === 'golpe_brutal' ? '#ff5a3c' : '#ffd85a', t: 0, dur: 1.4, suelo: true });
          this.polvo(fx, fy, 6);
        }
        if (despertar && id === 'golpe_brutal') {
          // Onda de choque: un segundo frente más largo y estrecho
          this.agregarTrazo({ tipo: 'tajo', x: ox + Math.cos(ang) * 14, y: oy + Math.sin(ang) * 14, ang, alcance: rt.alcance * 1.4, arco: 70, color: '#ff5a3c', t: 0, dur: 0.22, grueso: true, sentido: -1 });
          for (const e of Mundo.mapa.enemigos) {
            if (!e.vivo) continue;
            const dx = e.cx - ox, dy = e.cy - oy, d = Math.hypot(dx, dy);
            if (d > rt.alcance * 1.8 + e.radio || Math.abs(Util.difAngulo(Math.atan2(dy, dx), ang)) > 0.6) continue;
            this.danarEnemigo(e, op.mult * 0.5, { ...op, origen: { x: ox, y: oy }, empuje: 120, color: '#ff5a3c' });
          }
        }
        if (despertar && id === 'golpe_aturdidor') {
          for (const e of Mundo.mapa.enemigos) if (e.vivo && Util.distancia(fx - 7, fy - 7, e.cx, e.cy) < 36 + e.radio) e.aturdido = Math.max(e.aturdido, (e.jefe ? 0.4 : 1.4));
          this.agregarTrazo({ tipo: 'onda', x: fx, y: fy, r: 36, color: '#ffd85a', t: 0, dur: 0.35, suelo: true });
        }
        if (despertar && id === 'hoja_envenenada') {
          for (const e of Mundo.mapa.enemigos) if (e.vivo && Util.distancia(fx - 7, fy - 7, e.cx, e.cy) < 42 + e.radio) this.aplicarEstado(e, { ...h.efecto.estado, prob: 1 }, nivel);
          this.agregarTrazo({ tipo: 'runa', x: fx, y: fy, r: 30, color: '#7dd36a', t: 0, dur: 0.8, suelo: true });
        }
        Audio.sonido('critico');
        break;
      }
      case 'giro':
        j.giro = { n: rt.golpes + (despertar ? 1 : 0), t: 0, cada: 0.17, radio: rt.radio, atrae: despertar, op: { ...op, color: rt.color } };
        this.agregarTrazo({ tipo: 'runa', x: j.x, y: j.y, r: rt.radio, color: rt.color, t: 0, dur: 0.75, giro: 6, suelo: true });
        Audio.sonido('tajo');
        break;
      case 'proyectil': {
        const n = (rt.n || 1) + (despertar ? (id === 'abanico' ? 4 : id === 'multidisparo' ? 2 : 0) : 0);
        const apertura = ((rt.apertura || 0) + (despertar && id === 'multidisparo' ? 14 : 0)) * Math.PI / 180;
        const opP = { ...op };
        if (despertar && id === 'bola_fuego') opP.radioExplota = 40;
        if (despertar && id === 'disparo_cargado') opP.explotaAlFinal = 26;
        if (despertar && id === 'flecha_venenosa') opP.nubeVeneno = 34;
        for (let i = 0; i < n; i++) {
          const a = n === 1 ? ang : apertura >= Math.PI * 2 ? ang + i * (Math.PI * 2 / n) : ang - apertura / 2 + apertura * i / (n - 1);
          this.disparar(j, rt.proyectil, a, opP);
        }
        const col = (PROYECTILES[rt.proyectil] || {}).color || '#ffffff';
        this.agregarTrazo({ tipo: 'destello', x: ox + Math.cos(ang) * 8, y: oy + Math.sin(ang) * 8, r: id === 'disparo_cargado' ? 26 : 16, color: col, t: 0, dur: 0.18 });
        if (id === 'abanico') VFX.anillo(ox, oy, '#dfe6f0', 12, 90);
        Audio.sonido(rt.proyectil.startsWith('flecha') ? 'flecha' : 'magia');
        break;
      }
      case 'rayo': this.rayo(j, ang, despertar ? { ...rt, saltos: rt.saltos + 2 } : rt, op); break;
      case 'lluvia': {
        const p = this.puntoApuntado(j, 130);
        const n = rt.impactos + (despertar ? (rt.tipo === 'meteoro' ? 3 : 6) : 0);
        this.lluvias.push({ x: p.x, y: p.y, n, cada: rt.duracion / n, t: 0, radio: rt.radio, dispersion: rt.dispersion, tipo: rt.tipo, color: rt.color, op });
        this.agregarTrazo({ tipo: 'marca', x: p.x, y: p.y, r: rt.dispersion + rt.radio * 0.5, color: rt.color, t: 0, dur: rt.duracion + 0.3, suelo: true });
        this.agregarTrazo({ tipo: 'runa', x: p.x, y: p.y, r: rt.dispersion + rt.radio * 0.5 + 4, color: rt.color, t: 0, dur: rt.duracion + 0.5, giro: 1.2, suelo: true });
        Audio.sonido('magia');
        break;
      }
      case 'embestida':
        j.esquiva = { t: 0.2, vx: Math.cos(ang) * rt.distancia / 0.2, vy: Math.sin(ang) * rt.distancia / 0.2, ataque: { ...op, golpeados: new Set(), color: rt.color } };
        j.invulnerable = Math.max(j.invulnerable, 0.25);
        if (despertar) j.cdEsquiva = 0;
        this.agregarTrazo({ tipo: 'destello', x: ox, y: oy, r: 18, color: rt.color, t: 0, dur: 0.16 });
        Audio.sonido('esquiva');
        break;
      case 'sombra': this.golpeSombrio(j, ang, rt, op, despertar); break;
      case 'buff': {
        for (const [k, v] of Object.entries(e.buff.stats)) j.mods.push({ stat: k, valor: Progresion.valor(v, nivel), t: rt.duracion });
        this.invalidar();
        this.agregarTrazo({ tipo: 'onda', x: j.x, y: j.y, r: 40, color: rt.color, t: 0, dur: 0.4, luz: 60, suelo: true });
        this.agregarTrazo({ tipo: 'pilar', x: ox, y: oy + 7, color: rt.color, ancho: 18, alto: 80, t: 0, dur: 0.7 });
        this.agregarTrazo({ tipo: 'runa', x: j.x, y: j.y, r: 26, color: rt.color, t: 0, dur: 1.1, giro: 2.5, suelo: true });
        VFX.ascuas(ox, oy, rt.color, 18, 40);
        if (despertar) {
          const t2 = this.stats(), c = Math.min(Math.round(t2.vida * 0.1), t2.vida - jd.vida);
          if (c > 0) { jd.vida += c; Superpuesto.numero(...Iso.va(j.x, j.y, 34), '+' + c, 'cura'); }
        }
        Superpuesto.numero(...Iso.va(j.x, j.y, 26), '¡' + h.nombre + '!', 'buff');
        Audio.sonido('nivel');
        break;
      }
      case 'cura': {
        const t = this.stats();
        const c = Math.min(Math.round(t.vida * Progresion.valor(e.curarPct, nivel)), t.vida - jd.vida);
        jd.vida += c;
        if (e.limpiar) j.estados = [];
        if (despertar) { j.mods.push({ stat: 'defensa', valor: Math.round(t.defensa * 0.3) + 3, t: 6 }); this.invalidar(); }
        Superpuesto.numero(...Iso.va(j.x, j.y, 22), '+' + c, 'cura');
        this.agregarTrazo({ tipo: 'onda', x: j.x, y: j.y, r: 30, color: rt.color, t: 0, dur: 0.5, luz: 50, suelo: true });
        this.agregarTrazo({ tipo: 'pilar', x: ox, y: oy + 7, color: rt.color, ancho: 14, alto: 70, t: 0, dur: 0.8 });
        this.agregarTrazo({ tipo: 'runa', x: j.x, y: j.y, r: 22, color: rt.color, t: 0, dur: 1.2, giro: -2, suelo: true });
        VFX.ascuas(ox, oy + 4, rt.color, 20, 34);
        Audio.sonido('curar');
        break;
      }
    }
    HUD.actualizarBarras(true);
  },

  /** Torbellino: varios golpes circulares seguidos */
  actualizarGiro(j, dt) {
    const g = j.giro;
    g.t -= dt;
    if (g.t > 0) return;
    g.t = g.cada; g.n--;
    j.anim = { t: 0, dur: g.cada, ang: Math.random() * 6.28, tipo: 'giro' };
    this.agregarTrazo({ tipo: 'giro', x: j.x, y: j.y, r: g.radio, color: g.op.color, t: 0, dur: 0.17, suelo: true });
    const a0 = Math.random() * Math.PI * 2;
    for (const k of [0, Math.PI]) this.agregarTrazo({ tipo: 'tajo', x: j.x - 7, y: j.y - 7, ang: a0 + k, alcance: g.radio * 0.8, arco: 160, color: g.op.color, t: 0, dur: 0.17, grueso: true, sentido: 1, sigue: j });
    const ox = j.x - 7, oy = j.y - 7;
    if (g.atrae) for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo || e.jefe) continue;
      const dx = ox - e.cx, dy = oy - e.cy, d = Math.hypot(dx, dy);
      if (d < g.radio * 2.2 && d > 10) { e.vx += dx / d * 55; e.vy += dy / d * 55; }
    }
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo || Util.distancia(ox, oy, e.cx, e.cy) > g.radio + e.radio) continue;
      this.danarEnemigo(e, g.op.mult, { ...g.op, empuje: 70, origen: { x: ox, y: oy } });
    }
    Audio.sonido('tajo');
    if (g.n <= 0) j.giro = null;
  },

  /** Puñalada: daña a todo lo que atraviesa la embestida */
  golpesEmbestida(j) {
    const a = j.esquiva.ataque;
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo || a.golpeados.has(e) || Util.distancia(j.x - 7, j.y - 7, e.cx, e.cy) > 12 + e.radio) continue;
      a.golpeados.add(e);
      this.danarEnemigo(e, a.mult, { ...a, empuje: 60, origen: { x: j.x - 7, y: j.y - 7 } });
      this.agregarTrazo({ tipo: 'tajo', x: e.cx, y: e.cy, ang: Math.atan2(j.esquiva.vy, j.esquiva.vx) + 0.6, alcance: 14, arco: 90, color: a.color, t: 0, dur: 0.15, grueso: true, sentido: 1 });
    }
  },

  /** Descarga: rayo instantáneo que salta entre enemigos */
  rayo(j, ang, rt, op) {
    const ox = j.x - 7, oy = j.y - 7;
    // El primer enemigo cerca de la línea de disparo
    let primero = null, mejor = Infinity;
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo) continue;
      const dx = e.cx - ox, dy = e.cy - oy;
      const a = dx * Math.cos(ang) + dy * Math.sin(ang);              // distancia a lo largo del rayo
      const p = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));   // distancia perpendicular
      if (a < 0 || a > rt.alcance || p > 12 + e.radio) continue;
      if (a < mejor) { mejor = a; primero = e; }
    }
    const puntos = [{ x: ox + Math.cos(ang) * 6, y: oy + Math.sin(ang) * 6 }];
    if (!primero) puntos.push({ x: ox + Math.cos(ang) * rt.alcance, y: oy + Math.sin(ang) * rt.alcance });
    else {
      const golpeados = new Set([primero]);
      let actual = primero;
      puntos.push({ x: actual.cx, y: actual.cy });
      this.danarEnemigo(actual, op.mult, { ...op, origen: { x: ox, y: oy }, empuje: 40 });
      for (let s = 0; s < rt.saltos; s++) {
        let sig = null, dmin = rt.radioSalto;
        for (const e of Mundo.mapa.enemigos) {
          if (!e.vivo || golpeados.has(e)) continue;
          const d = Util.distancia(actual.cx, actual.cy, e.cx, e.cy);
          if (d < dmin) { dmin = d; sig = e; }
        }
        if (!sig) break;
        golpeados.add(sig);
        puntos.push({ x: sig.cx, y: sig.cy });
        this.danarEnemigo(sig, op.mult * 0.75, { ...op, origen: { x: actual.cx, y: actual.cy }, empuje: 30 });
        actual = sig;
      }
    }
    this.agregarTrazo({ tipo: 'rayo', puntos, color: rt.color, t: 0, dur: 0.22, x: puntos[1].x, y: puntos[1].y, luz: 60 });
    for (const q of puntos.slice(1)) this.trazos.push({ tipo: 'destello', x: q.x, y: q.y, r: 18, color: rt.color, t: 0, dur: 0.2 });
    Camara.temblor(2, 0.1);
    Audio.sonido('rayo');
  },

  /** Golpe sombrío: aparece detrás del enemigo y apuñala */
  golpeSombrio(j, ang, rt, op, despertar) {
    const e = this.enemigoCercano(j.x - 7, j.y - 7, rt.alcance, { x: Math.cos(ang), y: Math.sin(ang) });
    this.humo(j.x, j.y - 6);
    if (e) {
      const dx = e.x - j.x, dy = e.y - j.y, d = Math.hypot(dx, dy) || 1;
      const nx = e.x + dx / d * 14, ny = e.y + dy / d * 10;
      if (!Mundo.mapa.colisiona({ x: nx - 5, y: ny - 5, w: 10, h: 6 })) { j.x = nx; j.y = ny; }
      const a2 = Math.atan2(e.cy - (j.y - 7), e.cx - (j.x - 7));
      this.orientar(j, a2);
      this.humo(j.x, j.y - 6);
      this.corte(j, a2, { ...op, alcance: 24, arco: 140, empuje: 90, color: rt.color, grande: true, final: true });
      this.agregarTrazo({ tipo: 'destello', x: e.cx, y: e.cy, r: 20, color: rt.color, t: 0, dur: 0.22 });
      if (despertar) setTimeout(() => {
        if (!Mundo.jugador || !e.vivo) return;
        this.corte(Mundo.jugador, a2 + 0.9, { ...op, mult: op.mult * 0.6, alcance: 24, arco: 140, empuje: 60, color: '#e0b0ff', grande: true, final: true, sentido: -1 });
      }, 140);
      Camara.temblor(3, 0.12);
    } else {
      this.corte(j, ang, { ...op, alcance: 24, arco: 140, empuje: 90, color: rt.color, grande: true, final: true });
    }
    Audio.sonido('critico');
  },

  /* ------------------------------ Proyectiles ------------------------------ */
  disparar(j, tipo, ang, op) {
    const def = PROYECTILES[tipo];
    if (typeof Red !== 'undefined') Red.fx('proyectil', { tipo, x: Math.round(j.x - 7 + Math.cos(ang) * 6), y: Math.round(j.y - 7 + Math.sin(ang) * 6), ang, jugador: 1 });
    this.proyectiles.push({
      tipo, def, propio: 'jugador', x: j.x - 7 + Math.cos(ang) * 6, y: j.y - 7 + Math.sin(ang) * 6,
      vx: Math.cos(ang) * def.velocidad, vy: Math.sin(ang) * def.velocidad, ang,
      recorrido: 0, golpeados: new Set(), op, t: 0
    });
  },

  dispararEnemigo(e, tipo, dx, dy) {
    const def = PROYECTILES[tipo];
    const d = Math.hypot(dx, dy) || 1;
    if (typeof Red !== 'undefined') Red.fx('proyectil', { tipo, x: Math.round(e.cx + dx / d * 6), y: Math.round(e.cy + dy / d * 6), ang: Math.atan2(dy, dx), atraviesa: e.ia.atraviesa });
    this.proyectiles.push({
      tipo, def, propio: 'enemigo', autor: e, x: e.cx + dx / d * 6, y: e.cy + dy / d * 6,
      vx: dx / d * def.velocidad, vy: dy / d * def.velocidad, ang: Math.atan2(dy, dx),
      recorrido: 0, golpeados: new Set(), atraviesa: e.ia.atraviesa, t: 0
    });
    Audio.sonido('magia');
  },

  /** Anillo de proyectiles alrededor de un monstruo (jefe) */
  anilloEnemigo(e, tipo, n) {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n + Math.random() * 0.2;
      this.dispararEnemigo(e, tipo, Math.cos(a), Math.sin(a));
    }
  },

  actualizarProyectiles(dt) {
    const mapa = Mundo.mapa, j = Mundo.jugador;
    for (let i = this.proyectiles.length - 1; i >= 0; i--) {
      const p = this.proyectiles[i];
      p.t += dt;
      const vel = Math.hypot(p.vx, p.vy);
      p.x += p.vx * dt; p.y += p.vy * dt; p.recorrido += vel * dt;
      let fin = p.recorrido > p.def.alcance;
      // Muros (se comprueba a la altura de los pies)
      if (!fin && !p.atraviesa && mapa.colisiona({ x: p.x + 5, y: p.y + 5, w: 2, h: 2 })) fin = true;
      // Estela
      if (p.def.estela && Math.random() < 0.8) Efectos.crear({ tipo: 'fx', x: p.x, y: p.y, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 10, max: 0.3, color: p.def.estela, tam: 2 });
      if (!fin && p.propio === 'visual') {
        for (const e of mapa.enemigos) if (e.vivo && !p.def.perfora && Util.distancia(p.x, p.y, e.cx, e.cy) <= p.def.radio + e.radio) { fin = true; break; }
      } else if (!fin && p.propio === 'jugador') {
        for (const e of mapa.enemigos) {
          if (!e.vivo || p.golpeados.has(e)) continue;
          if (Util.distancia(p.x, p.y, e.cx, e.cy) > p.def.radio + e.radio) continue;
          p.golpeados.add(e);
          if (p.def.explota) { fin = true; break; }
          this.danarEnemigo(e, p.op.mult, { ...p.op, origen: { x: p.x - p.vx * 0.05, y: p.y - p.vy * 0.05 }, empuje: p.def.perfora ? 50 : 35, color: p.def.color });
          if (p.op.nubeVeneno) {
            for (const o of mapa.enemigos) if (o.vivo && o !== e && Util.distancia(o.cx, o.cy, e.cx, e.cy) < p.op.nubeVeneno + o.radio) this.aplicarEstado(o, { id: 'veneno', prob: 1, turnos: 3 }, p.op.nivel || 1);
            this.agregarTrazo({ tipo: 'runa', x: e.cx, y: e.cy, r: p.op.nubeVeneno, color: '#7dd36a', t: 0, dur: 0.7 });
          }
          this.chispas(p.x, p.y, p.def.color, 4);
          if (!p.def.perfora) { fin = true; break; }
        }
      } else if (!fin && p.propio === 'enemigo' && Red.esAutoridad()) {
        for (const obj of this.objetivos()) {
          if (Util.distancia(p.x, p.y, obj.x - 7, obj.y - 7) > p.def.radio + 5) continue;
          if (this.danarJugador(obj, p.autor, 1, { estadoProb: p.tipo === 'escupitajo' ? { id: 'veneno', prob: 0.6, turnos: 3 } : p.tipo === 'lava' ? { id: 'quemadura', prob: 0.5, turnos: 2 } : null, origen: { x: p.x - p.vx, y: p.y - p.vy } }) !== null) { fin = true; break; }
        }
      }
      if (fin) {
        if (p.def.explota && p.propio === 'jugador') this.explosion(p.x, p.y, (p.op && p.op.radioExplota) || p.def.explota, p.op, p.def.color);
        else if (p.propio === 'jugador' && p.op && p.op.explotaAlFinal) this.explosion(p.x, p.y, p.op.explotaAlFinal, { ...p.op, mult: p.op.mult * 0.6 }, '#ffd85a');
        else if (p.def.explota && p.propio === 'visual') this.chispas(p.x, p.y, p.def.color, 12);
        else this.chispas(p.x, p.y, p.def.color, 3);
        this.proyectiles.splice(i, 1);
      }
    }
  },

  /** Explosión en área (bola de fuego, bomba, meteoros) */
  explosion(x, y, radio, op, color = '#f08a24', suelo = false) {
    // Si el punto es del suelo (meteoros, bombas), el centro "visual" está a la altura del pecho
    this.agregarTrazo({ tipo: 'onda', x, y, r: radio, color, t: 0, dur: 0.3, luz: radio * 2.5, relleno: true, suelo });
    this.agregarTrazo({ tipo: 'quemadura', x, y, r: radio * 0.8, color, t: 0, dur: 2.2, suelo });
    if (suelo) { x -= 6; y -= 6; }
    this.trazos.push({ tipo: 'destello', x, y, r: radio * 1.2, color, t: 0, dur: 0.22 });
    VFX.ascuas(x, y, color, 8, 26);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 70;
      Efectos.crear({ tipo: 'fx', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 60, roce: 0.05, max: 0.35 + Math.random() * 0.3, color: '#fff3c4', color2: color, tam: 3 });
    }
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo || Util.distancia(x, y, e.cx, e.cy) > radio + e.radio) continue;
      this.danarEnemigo(e, op.mult, { ...op, origen: { x, y }, empuje: 90 });
    }
    Camara.temblor(3, 0.15);
    Audio.sonido('explosion');
  },

  /** Meteoros y lluvia de flechas: impactos repartidos en el tiempo */
  actualizarLluvias(dt) {
    for (let i = this.lluvias.length - 1; i >= 0; i--) {
      const l = this.lluvias[i];
      l.t -= dt;
      while (l.t <= 0 && l.n > 0) {
        l.t += l.cada; l.n--;
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * l.dispersion;
        const x = l.x + Math.cos(a) * r, y = l.y + Math.sin(a) * r;
        // El impacto se ve caer y golpea un instante después
        this.agregarTrazo({ tipo: l.tipo === 'meteoro' ? 'meteoro' : 'flechaCae', x, y, color: l.color, t: 0, dur: 0.22, alImpactar: () => {
          if (l.tipo === 'meteoro') this.explosion(x, y, l.radio, l.op, l.color, true);
          else {
            for (const e of Mundo.mapa.enemigos) if (e.vivo && Util.distancia(x, y, e.x, e.y) <= l.radio + e.radio) this.danarEnemigo(e, l.op.mult * 0.45, { ...l.op, origen: { x, y: y - 20 }, empuje: 15 });
            this.polvo(x, y, 2);
          }
        } });
      }
      if (l.n <= 0) this.lluvias.splice(i, 1);
    }
    // Los trazos con impacto se resuelven al terminar
    for (const tr of this.trazos) if (tr.alImpactar && tr.t + dt >= tr.dur) { const f = tr.alImpactar; tr.alImpactar = null; f(); }
  },

  /* ------------------------------ Daño a monstruos ------------------------------ */
  calcularDano(ataque, critico, defensa, mult, op = {}) {
    const def = defensa * (1 - (op.ignoraDefensa || 0));
    let dano = ataque * mult * 50 / (50 + Math.max(0, def));
    dano *= 0.9 + Math.random() * 0.2;
    const esCritico = Math.random() * 100 < critico + (op.criticoExtra || 0);
    if (esCritico) dano *= COMBATE.CRITICO_MULT;
    return { dano: Math.max(1, Math.round(dano)), critico: esCritico };
  },

  /**
   * Golpe del jugador a un monstruo.
   * op: { origen, empuje, estado, nivel, aturdeSeg, criticoExtra }
   */
  danarEnemigo(e, mult, op = {}) {
    if (!e.vivo || !mult) return;
    const t = this.stats();
    const r = this.calcularDano(t.ataque, t.critico, e.stat('defensa'), mult, op);
    this.aplicarDanoEnemigo(e, r.dano, r.critico, op);
  },

  /** Aplica un daño ya calculado (lo usa también la red para los golpes de otros jugadores) */
  aplicarDanoEnemigo(e, dano, critico, op = {}) {
    if (!e.vivo) return;
    // Sensaciones inmediatas (también en línea aunque el daño lo confirme otro jugador)
    if (!op.remoto) {
      e.flash = 0.12;
      Superpuesto.numero(...Iso.va(e.cx, e.cy, 10), String(dano), critico ? 'critico' : 'dano');
      this.chispas(e.cx, e.cy, critico ? '#ffd85a' : (op.color || '#ffffff'), critico ? 9 : 5);
      if (this.trazos.length < 80) this.trazos.push({ tipo: 'impacto', x: e.cx, y: e.cy, color: critico ? '#ffd85a' : (op.color || '#fff3c4'), critico, t: 0, dur: critico ? 0.24 : 0.16 });
      if (!op.mascota) {
        this.parada = Math.max(this.parada, critico ? 0.07 : 0.035);
        if (critico) Camara.temblor(2.5, 0.1);
      }
      Audio.sonido(critico ? 'critico' : 'golpe');
    } else e.flash = 0.1;
    e.ultimoGolpe = Juego.t;
    if (typeof Red !== 'undefined' && Red.debeEnviarGolpe(e, dano, critico, op)) return;
    e.vida -= dano;
    if (!e.agro && Mundo.jugador) e.activarAgro(Mundo.jugador);
    // Empuje (los jefes y golems apenas se mueven)
    const o = op.origen || { x: Mundo.jugador.x - 7, y: Mundo.jugador.y - 7 };
    const dx = e.cx - o.x, dy = e.cy - o.y, d = Math.hypot(dx, dy) || 1;
    const resistencia = e.jefe ? 0.08 : e.ia.tipo === 'pesado' ? 0.3 : 1;
    const emp = (op.empuje || 40) * resistencia * (critico ? 1.3 : 1);
    e.vx += dx / d * emp; e.vy += dy / d * emp;
    // Un golpe fuerte interrumpe al monstruo que se preparaba
    if (emp >= 90 && e.estado === 'preparar' && !e.jefe) { e.estado = 'recuperar'; e.t = 0.3; e.aviso = null; e.z = 0; }
    // Estados alterados
    if (op.estado) this.aplicarEstado(e, op.estado, op.nivel || 1);
    if (op.aturdeSeg && Math.random() < (op.estado && op.estado.id === 'aturdimiento' ? 1 : 0.6)) e.aturdido = Math.max(e.aturdido, op.aturdeSeg * (e.jefe ? 0.25 : 1));
    if (e.vida <= 0) this.matarEnemigo(e);
    else e.comprobarFase();
  },

  aplicarEstado(e, estado, nivel) {
    const prob = Progresion.valor(estado.prob, nivel);
    if (Math.random() > prob) return;
    if (estado.id === 'aturdimiento') {
      e.aturdido = Math.max(e.aturdido, ESTADOS_RT.aturdimiento.segundos * (e.jefe ? 0.3 : 1));
      Superpuesto.numero(...Iso.va(e.cx, e.cy, 16), 'Aturdido', 'estado-aturdimiento');
      return;
    }
    const seg = Progresion.valor(estado.turnos, nivel) * ESTADOS_RT.segPorTurno;
    const potencia = Math.max(2, Math.round(this.stats().ataque * ESTADOS_RT.sangrado.potencia));
    const ex = e.estados.find(x => x.id === estado.id);
    if (ex) { ex.t = Math.max(ex.t, seg); ex.potencia = potencia; }
    else { e.estados.push({ id: estado.id, t: seg, tick: ESTADOS_RT[estado.id].cada, potencia }); Superpuesto.numero(...Iso.va(e.cx, e.cy, 16), ESTADOS[estado.id].nombre, 'estado-' + estado.id); }
  },

  /** Daño por estados de los monstruos (lo llama Mundo cada fotograma) */
  actualizarEstadosEnemigos(dt) {
    if (typeof Red !== 'undefined' && !Red.esAutoridad()) return;   // en línea, los aplica quien manda
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo || !e.estados.length) continue;
      for (const s of e.estados) {
        s.t -= dt; s.tick -= dt;
        if (s.tick <= 0) {
          const def = ESTADOS_RT[s.id];
          s.tick += def.cada;
          const dano = s.id === 'sangrado' ? s.potencia : Math.max(1, Math.round(e.max * def.pctVida * (e.jefe ? 0.35 : 1)));
          e.vida -= dano;
          Superpuesto.numero(...Iso.va(e.cx + (Math.random() - 0.5) * 8, e.cy, 6), String(dano), 'estado-' + s.id);
          Efectos.crear({ tipo: 'fx', x: e.cx, y: e.cy, vx: 0, vy: -20, max: 0.4, color: def.color, tam: 2 });
          if (e.vida <= 0) { this.matarEnemigo(e); break; }
        }
      }
      e.estados = e.estados.filter(s => s.t > 0);
    }
  },

  matarEnemigo(e) {
    if (!e.vivo) return;
    e.vivo = false; e.muriendo = 0; e.aviso = null; e.estados = [];
    const d = e.def;
    Audio.sonido('muerte');
    // Estallido de partículas con los colores del monstruo
    const colores = Object.values(d.paleta);
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 60;
      Efectos.crear({ tipo: 'fx', x: e.cx, y: e.cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 120, roce: 0.1, max: 0.5 + Math.random() * 0.4, color: Util.elegir(colores), tam: 2 });
    }
    if (typeof Red !== 'undefined' && Red.conectado) Red.enemigoMuerto(e);   // solo lo envía quien manda
    this.recompensas(e);
  },

  /** XP, oro, botín y eventos al derrotar a un monstruo */
  recompensas(e) {
    const d = e.def, piso = Torre.piso || 1;
    const jd = Juego.datos.jugador;
    Bestiario.derrotado(e.id);
    Eventos.emitir('enemigoDerrotado', { id: e.id, piso, jefe: e.jefe });
    const f = d.sinEscalado ? 1 : 1 + TORRE.escaladoXP * (piso - 1);
    const xp = Math.round(d.xp * f * (e.elite ? COMBATE.ELITE.xp : 1) * COMBATE.MULT_XP);
    Progresion.ganarXP(xp);
    Superpuesto.numero(...Iso.va(e.cx, e.cy, 18), '+' + xp + ' XP', 'xp');
    // Botín al suelo
    const suerte = jd.buffs.reduce((s, b) => s * (b.botin || 1), 1) * (e.elite ? COMBATE.ELITE.botin : 1);
    const oro = Math.max(1, Math.round(Util.aleatorioEntero(d.oro[0], d.oro[1]) * f * ECONOMIA.MULT_ORO));
    const monedas = Math.min(5, 1 + Math.floor(oro / 12));
    for (let i = 0; i < monedas; i++) this.soltar(e.x, e.y, { oro: Math.round(oro / monedas) + (i === 0 ? oro % monedas : 0) });
    for (const [id, prob, n] of d.botin) if (Math.random() < prob * suerte * ECONOMIA.MULT_BOTIN) this.soltar(e.x, e.y, { item: Items.crear(id, { cantidad: n }) });
    if (Math.random() < (d.probEquipo ? d.probEquipo * 0.4 : ECONOMIA.PROB_EQUIPO) * suerte) this.soltar(e.x, e.y, { item: Torre.equipoAleatorio(piso, suerte * (d.jefe ? 4 : 1)) });
    if (d.equipoGarantizado) {
      const propios = d.equipoGarantizado.filter(id => !CATALOGO[id].clases || CATALOGO[id].clases.includes(jd.clase));
      this.soltar(e.x, e.y, { item: Torre.equipoAleatorio(piso, 4, d.rarezaMinima, propios) });
    }
    for (const extra of Misiones.botinExtra(e.id)) this.soltar(e.x, e.y, { item: Items.crear(extra) });
    // Huevos de mascota (muy raros)
    const probLobezno = (e.id === 'lobo' ? 0.02 : 0) + (e.elite ? 0.012 : 0) + (e.jefe ? 0.05 : 0);
    if (Math.random() < probLobezno * suerte) this.soltar(e.x, e.y, { item: Items.crear('huevo_lobezno') });
    if (e.jefe && Math.random() < 0.12 * suerte) this.soltar(e.x, e.y, { item: Items.crear('huevo_dragoncito') });
    if (e.elite && piso >= 15 && Math.random() < 0.003 * suerte) this.soltar(e.x, e.y, { item: Items.crear('huevo_dragoncito') });
    Mascotas.ganarXP(e);
    if (e.cofre) Torre.cofreTrasMimico(e.cofre);
    if (e.jefe) this.jefeDerrotado(e);
    // ¿Ha terminado la pelea?
    if (!Mundo.mapa.enemigos.some(o => o.vivo && o.agro)) {
      Eventos.emitir('combateGanado', { piso, jefe: e.jefe });
      Audio.musica(MAPAS.torre ? MAPAS.torre.musica || 'torre' : 'torre');
    }
    Torre.comprobarDespejado();
    Juego.guardar(true);
  },

  jefeDerrotado(e) {
    this.camaraLenta = 1.4;
    Camara.temblor(6, 0.6);
    HUD.barraJefe(null);
    Audio.sonido('victoria');
    Eventos.emitir('jefeDerrotado', { id: e.id, piso: Torre.piso });
    this.anunciar('¡' + e.def.nombre + ' ha caído!', '#f2c14e');
    Notificaciones.mostrar('Guardián del piso ' + Torre.piso + ' derrotado', 'especial', { etiqueta: 'Victoria' });
    const piso = Torre.piso;
    Correo.enviarPlantilla(piso >= 20 ? 'lore_jefe20' : 'lore_jefe10');
    // (la Prueba se completa al encender la hoguera de la Cumbre, tras la puerta del piso 20)
    // Últimas palabras del guardián (escena breve)
    if (e.def.despedida) setTimeout(() => {
      if (!Torre.dentro() || Dialogo.abierto) return;
      Dialogo.empezar({ hablante: { nombre: e.def.nombre, icono: 'espada' }, inicio: 'a', nodos: { a: { texto: e.def.despedida, fin: true } } }, {});
    }, 1900);
  },

  cambioFase(e, f) {
    Audio.sonido('fase');
    Camara.temblor(5, 0.5);
    this.parada = 0.25;
    this.anunciar(f.texto, f.tinte || '#b9a3ff');
    this.agregarTrazo({ tipo: 'onda', x: e.x - 8, y: e.y - 8, r: 70, color: f.tinte || '#7d5cff', t: 0, dur: 0.6, luz: 120 });
    e.aturdido = 0; e.estado = 'recuperar'; e.t = 0.8; e.aviso = null;
  },

  /* ------------------------------ Ataques de monstruos ------------------------------ */
  corteEnemigo(e, alcance, arco, mult, op = {}) {
    const ang = Math.atan2(e.dirY, e.dirX);
    this.agregarTrazo({ tipo: 'tajo', x: e.cx, y: e.cy, ang, alcance, arco, color: e.jefe ? '#b9a3ff' : '#ff9a8a', t: 0, dur: 0.16, grueso: e.jefe, sentido: Math.random() < 0.5 ? 1 : -1 });
    const mitad = arco * Math.PI / 360;
    for (const j of this.objetivos()) {
      const dx = (j.x - 7) - e.cx, dy = (j.y - 7) - e.cy, d = Math.hypot(dx, dy);
      if (d > alcance + 5) continue;
      if (d > 8 && Math.abs(Util.difAngulo(Math.atan2(dy, dx), ang)) > mitad) continue;
      this.danarJugador(j, e, mult, { estadoProb: op.estado || this.estadoHabilidad(e), origen: { x: e.cx, y: e.cy } });
    }
    Audio.sonido('tajo');
  },

  areaEnemigo(e, x, y, radio, mult, op = {}) {
    this.agregarTrazo({ tipo: 'onda', x, y, r: radio, color: op.vacio ? '#7d5cff' : '#d8c0a0', t: 0, dur: 0.35, relleno: true, luz: op.vacio ? radio * 2 : 0, suelo: true });
    if (op.temblor) Camara.temblor(op.temblor, 0.25);
    if (op.polvo || op.temblor) for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      Efectos.crear({ tipo: 'fx', x: x + Math.cos(a) * radio * 0.8, y: y + Math.sin(a) * radio * 0.8, vx: Math.cos(a) * 20, vy: -15 - Math.random() * 15, g: 40, max: 0.5, color: op.vacio ? '#7d5cff' : '#a89c80', tam: 2 });
    }
    for (const j of this.objetivos()) {
      const dx = (j.x - x) / radio, dy = (j.y - y) / radio;
      if (dx * dx + dy * dy > 1.15) continue;
      this.danarJugador(j, e, mult, { ignoraDefensa: op.ignoraDefensa, estadoProb: op.estado || this.estadoHabilidad(e), origen: { x, y }, empuje: op.vacio ? 220 : 120 });
    }
    Audio.sonido(op.vacio ? 'explosion' : 'recibir');
  },

  contactoEnemigo(e, mult) {
    for (const j of this.objetivos()) {
      if (e.golpeado && e.golpeado.has(j)) continue;
      if (Util.distancia(j.x, j.y, e.x, e.y) > e.radio + 7) continue;
      if (e.golpeado) e.golpeado.add(j);
      this.danarJugador(j, e, mult, { estadoProb: this.estadoHabilidad(e), origen: { x: e.x, y: e.y - 6 }, empuje: 150 });
    }
  },

  /** Probabilidad de que el ataque de un monstruo aplique el estado de su habilidad */
  estadoHabilidad(e) {
    const h = (e.def.habilidades || [])[0];
    if (!h || !h.estado || Math.random() > h.prob + 0.15) return null;
    return h.estado;
  },

  /**
   * Golpe de un monstruo al jugador.
   * Devuelve null si no le afecta (esquivando/invulnerable), o el daño.
   */
  danarJugador(j, e, mult, op = {}) {
    if (j !== Mundo.jugador) return typeof Red !== 'undefined' ? Red.golpeRemoto(j, e, mult, op) : null;
    if (j.muerto) return null;
    if (j.invulnerable > 0) {
      if (j.esquiva) Superpuesto.numero(...Iso.va(j.x, j.y, 24), 'Esquiva', 'esquiva');
      return null;
    }
    const jd = Juego.datos.jugador, t = this.stats();
    const r = this.calcularDano(e.stat('ataque') * COMBATE.DANO_ENEMIGOS * (e.jefe ? COMBATE.DANO_JEFES : 1), e.stat('critico'), t.defensa, mult, op);
    jd.vida = Math.max(0, jd.vida - r.dano);
    j.invulnerable = COMBATE.INVULNERABLE_TRAS_GOLPE;
    j.flash = COMBATE.INVULNERABLE_TRAS_GOLPE;
    const o = op.origen || { x: e.x, y: e.y };
    const dx = j.x - o.x, dy = j.y - o.y, d = Math.hypot(dx, dy) || 1;
    const emp = op.empuje || 110;
    j.vx += dx / d * emp; j.vy += dy / d * emp;
    j.giro = null;
    Superpuesto.numero(...Iso.va(j.x, j.y, 24), '-' + r.dano, r.critico ? 'recibidoCritico' : 'recibido');
    Camara.temblor(r.critico ? 4 : 2.5, 0.18);
    this.parada = Math.max(this.parada, 0.05);
    this.chispas(j.x - 8, j.y - 8, '#ff5a5a', 6);
    HUD.dolor();
    Audio.sonido('recibir');
    if (op.estadoProb) this.estadoJugador(j, op.estadoProb);
    HUD.actualizarBarras(true);
    if (jd.vida <= 0) this.morirJugador(j);
    return r.dano;
  },

  estadoJugador(j, estado) {
    if (Math.random() > (Array.isArray(estado.prob) ? estado.prob[0] : estado.prob)) return;
    if (estado.id === 'aturdimiento') {
      j.aturdido = 0.7;
      Superpuesto.numero(...Iso.va(j.x, j.y, 30), 'Aturdido', 'estado-aturdimiento');
      return;
    }
    const turnos = Array.isArray(estado.turnos) ? estado.turnos[0] : estado.turnos;
    const seg = turnos * ESTADOS_RT.segPorTurno;
    const ex = j.estados.find(s => s.id === estado.id);
    if (ex) ex.t = Math.max(ex.t, seg);
    else { j.estados.push({ id: estado.id, t: seg, tick: ESTADOS_RT[estado.id].cada }); Superpuesto.numero(...Iso.va(j.x, j.y, 30), ESTADOS[estado.id].nombre, 'estado-' + estado.id); }
    HUD.actualizarEstados();
  },

  actualizarEstadosJugador(j, jd, t, dt) {
    if (j.aturdido > 0) j.aturdido -= dt;
    if (!j.estados.length) return;
    for (const s of j.estados) {
      s.t -= dt; s.tick -= dt;
      if (s.tick > 0 || j.muerto) continue;
      const def = ESTADOS_RT[s.id];
      s.tick += def.cada;
      const dano = Math.max(1, Math.round(t.vida * (s.id === 'sangrado' ? 0.02 : def.pctVida * 0.8) * COMBATE.DANO_ESTADOS));
      jd.vida = Math.max(0, jd.vida - dano);
      Superpuesto.numero(...Iso.va(j.x + (Math.random() - 0.5) * 8, j.y, 20), '-' + dano, 'estado-' + s.id);
    }
    const antes = j.estados.length;
    j.estados = j.estados.filter(s => s.t > 0);
    if (antes !== j.estados.length) HUD.actualizarEstados();
  },

  /** El jugador cae: cámara lenta, fundido y vuelta al Gremio */
  async morirJugador(j) {
    if (j.muerto) return;
    j.muerto = true;
    j.esquiva = null; j.giro = null; j.estados = [];
    this.camaraLenta = 1.2;
    Audio.sonido('derrota');
    Camara.temblor(5, 0.4);
    this.anunciar('Has caído...', '#e0484f');
    await Util.esperar(1700);
    if (Torre.dentro()) await Torre.salir('muerte');
    j.muerto = false;
    j.invulnerable = 1.5;
  },

  /* ------------------------------ Botín en el suelo ------------------------------ */
  soltar(x, y, contenido) {
    const a = Math.random() * Math.PI * 2, v = 25 + Math.random() * 40;
    const it = contenido.item;
    const rareza = it && !Items.apilable(it) ? it.rareza : null;
    this.botin.push({
      x, y, z: 4, vz: 70 + Math.random() * 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6,
      oro: contenido.oro || 0, item: it || null, rareza, t: 0, fase: Math.random() * 6
    });
  },

  actualizarBotin(dt, j) {
    const mapa = Mundo.mapa;
    for (let i = this.botin.length - 1; i >= 0; i--) {
      const b = this.botin[i];
      b.t += dt;
      // Salto inicial con rebote
      if (b.z > 0 || b.vz > 0) {
        b.vz -= 260 * dt; b.z += b.vz * dt;
        const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
        if (!mapa.colisiona({ x: nx - 1, y: ny - 1, w: 2, h: 2 })) { b.x = nx; b.y = ny; }
        if (b.z <= 0) { b.z = 0; b.vz = b.vz < -40 ? -b.vz * 0.35 : 0; b.vx *= 0.5; b.vy *= 0.5; }
      }
      if (b.t < 0.45 || j.muerto) continue;
      const d = Util.distancia(b.x, b.y, j.x, j.y - 2);
      if (d < COMBATE.IMAN_BOTIN) {
        const vel = 60 + (COMBATE.IMAN_BOTIN - d) * 5;
        b.x += (j.x - b.x) / (d || 1) * vel * dt;
        b.y += (j.y - 2 - b.y) / (d || 1) * vel * dt;
      }
      if (d < COMBATE.RECOGER_BOTIN) { this.recoger(b, j); this.botin.splice(i, 1); }
    }
  },

  recoger(b, j) {
    if (b.oro) {
      Inventario.sumarOro(b.oro, false);
      Superpuesto.numero(...Iso.va(j.x, j.y, 26), '+' + b.oro + ' oro', 'oro');
      Audio.sonido('moneda');
    }
    if (b.item) {
      const base = Items.base(b.item);
      const equipo = !Items.apilable(b.item);
      Inventario.agregar(b.item, 1, { silencioso: !equipo });
      if (!equipo) Superpuesto.numero(...Iso.va(j.x, j.y, 30), '+' + (b.item.cantidad || 1) + ' ' + base.nombre, 'botin');
      Audio.sonido(equipo && Items.indiceRareza(b.item.rareza) >= 2 ? 'raro' : 'recoger');
    }
    HUD.actualizar();
  },

  /** Al salir de la Torre, lo que quedaba en el suelo va a la mochila */
  recogerTodo() {
    const j = Mundo.jugador;
    if (!j) return;
    for (const b of this.botin) this.recoger(b, j);
    this.botin.length = 0;
  },

  /* ------------------------------ Varios ------------------------------ */
  /** Evita que los monstruos se amontonen en el mismo punto */
  separarEnemigos() {
    const lista = Mundo.mapa.enemigos;
    // Los monstruos no se meten dentro del jugador: se les aparta un poco
    const jugadores = this.objetivos();
    for (const e of lista) {
      if (!e.vivo || e.z > 4) continue;
      for (const j of jugadores) {
        const dx = e.x - j.x, dy = e.y - j.y, d = Math.hypot(dx, dy), min = e.radio + 4;
        if (d >= min) continue;
        if (d === 0) { e.mover(1, 0, Mundo.mapa); continue; }
        e.mover(dx / d * (min - d), dy / d * (min - d), Mundo.mapa);
      }
    }
    for (let a = 0; a < lista.length; a++) {
      const e = lista[a];
      if (!e.vivo) continue;
      for (let b = a + 1; b < lista.length; b++) {
        const o = lista[b];
        if (!o.vivo) continue;
        const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy), min = e.radio + o.radio;
        if (d >= min || d === 0) continue;
        const emp = (min - d) * 0.5;
        o.mover(dx / d * emp, dy / d * emp, Mundo.mapa);
        e.mover(-dx / d * emp, -dy / d * emp, Mundo.mapa);
      }
    }
  },

  /** "!" sobre el monstruo que te ha visto */
  alerta(e) {
    Superpuesto.numero(...Iso.va(e.cx, e.cy, e.tam * 0.6 - 6), '!', 'alerta');
    if (e.jefe) {
      Audio.musica('jefe');
      HUD.barraJefe(e);
      this.anunciar(e.def.fases[0].texto, '#b9a3ff');
    } else if (!this.enCombate()) Audio.sonido('encuentro');
  },

  anunciar(texto, color, compartir) {
    HUD.anuncio(texto, color);
    if (compartir && typeof Red !== 'undefined') Red.fx('anuncio', { texto, color });
  },

  chispas(x, y, color, n, vy = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 60;
      Efectos.crear({ tipo: 'fx', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + vy, roce: 0.02, max: 0.2 + Math.random() * 0.25, color, tam: 2 });
    }
  },

  polvo(x, y, n, color = '#b8ad98') {
    for (let i = 0; i < n; i++) Efectos.crear({ tipo: 'fx', x: x + (Math.random() - 0.5) * 6, y: y - 1, vx: (Math.random() - 0.5) * 30, vy: -8 - Math.random() * 10, roce: 0.05, max: 0.4, color, tam: 2 });
  },

  humo(x, y) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      Efectos.crear({ tipo: 'fx', x, y, vx: Math.cos(a) * 30, vy: Math.sin(a) * 20 - 10, roce: 0.02, max: 0.45, color: '#4a3a5a', color2: '#2a2035', tam: 3 });
    }
  },

  /* =============================== Dibujo =============================== */
  /** Bajo las entidades: avisos de peligro, marcas de zona y botín */
  dibujarSuelo(ctx, cam, t) {
    for (const e of Mundo.mapa.enemigos) e.dibujarAviso(ctx, cam);
    const marcas = this.trazos.filter(tr => tr.tipo === 'marca');
    if (marcas.length) {
      ctx.save();
      Iso.planoSuelo(ctx, cam);
      for (const tr of marcas) {
        const a = 0.35 + Math.sin(t * 12) * 0.15;
        ctx.strokeStyle = Util.rgba(tr.color, a); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = Util.rgba(tr.color, 0.08); ctx.fill();
      }
      ctx.restore();
    }
    // Trazos que van pegados al suelo: primero manchas y grietas, luego runas, ondas y giros
    ctx.save();
    Iso.planoSuelo(ctx, cam);
    for (const tr of this.trazos) if (tr.tipo === 'quemadura' || tr.tipo === 'grieta') this.dibujarTrazoSuelo(ctx, tr, t);
    for (const tr of this.trazos) if (tr.tipo === 'runa' || tr.tipo === 'onda' || tr.tipo === 'giro') this.dibujarTrazoSuelo(ctx, tr, t);
    ctx.restore();
    for (const b of this.botin) this.dibujarBotin(ctx, b, cam, t);
  },

  dibujarBotin(ctx, b, cam, t) {
    const q = Iso.pant(b.x, b.y, cam);
    const x = q.x, y = Math.round(q.y - b.z - (b.z === 0 ? Math.sin(t * 4 + b.fase) * 1 : 0));
    Pixel.sombra(ctx, q.x, q.y, 3, 1);
    if (b.oro) {
      Pixel.rect(ctx, x - 2, y - 4, 4, 4, '#7a5418');
      Pixel.rect(ctx, x - 1, y - 4, 2, 4, P.dorado);
      Pixel.rect(ctx, x - 2, y - 3, 4, 2, P.dorado);
      ctx.fillStyle = '#fff3c4'; ctx.fillRect(x - 1, y - 4, 1, 1);
      return;
    }
    const col = b.rareza ? COLOR_RAREZA[b.rareza] : '#e8e2cc';
    // Haz de luz para el equipo bueno
    if (b.rareza && Items.indiceRareza(b.rareza) >= 2) {
      const g = ctx.createLinearGradient(0, y - 34, 0, y);
      g.addColorStop(0, Util.rgba(col, 0)); g.addColorStop(1, Util.rgba(col, 0.5));
      ctx.fillStyle = g; ctx.fillRect(x - 2, y - 34, 4, 32);
      ctx.fillStyle = Util.rgba(col, 0.25 + Math.sin(t * 5 + b.fase) * 0.1);
      Pixel.elipse(ctx, x, q.y, 7, 3, ctx.fillStyle);
    }
    const icono = Items.lienzoIcono(b.item);
    if (icono && icono.width > 12) {
      const e = Math.min(1, 16 / Math.max(icono.width, icono.height)), w = Math.round(icono.width * e), h = Math.round(icono.height * e);
      ctx.drawImage(icono, Math.round(x - w / 2), Math.round(y - h + 1), w, h);
    } else if (icono) ctx.drawImage(icono, x - 6, y - 11, 12, 12);
    else { Pixel.rect(ctx, x - 2, y - 5, 5, 5, col); }
    if (b.rareza) {
      ctx.fillStyle = Util.rgba(col, 0.5 + Math.sin(t * 6 + b.fase) * 0.3);
      ctx.fillRect(x - 1, y - 14 + Math.round(Math.sin(t * 3 + b.fase)), 2, 2);
    }
  },

  /** Encima de las entidades: tajos, proyectiles, rayos, impactos */
  dibujarEncima(ctx, cam, t) {
    // Siluetas de la esquiva
    const jd = Juego.datos && Juego.datos.jugador;
    if (jd) for (const s of this.estelas) {
      ctx.globalAlpha = 0.35 * (1 - s.t / 0.25);
      const spr = Sprites.obtener(jd.apariencia, { dir: s.dir, fotograma: s.f, clase: jd.clase, equipo: Sprites.equipoDe(jd) });
      const q = Iso.pant(s.x, s.y, cam);
      ctx.drawImage(spr, q.x - 10, q.y - 23);
    }
    ctx.globalAlpha = 1;
    for (const p of this.proyectiles) this.dibujarProyectil(ctx, p, cam, t);
    for (const tr of this.trazos) if (!TRAZOS_SUELO.has(tr.tipo)) this.dibujarTrazo(ctx, tr, cam, t);
  },

  dibujarProyectil(ctx, p, cam) {
    const q = Iso.pant(p.x, p.y, cam), x = q.x, y = q.y, d = p.def;
    // Sombra en el suelo (da sensación de altura)
    const sq = Iso.pant(p.x + 7, p.y + 7, cam);
    ctx.fillStyle = 'rgba(10,8,20,0.28)'; ctx.fillRect(sq.x - 2, sq.y, 4, 1);
    const ds = Iso.vPant(Math.cos(p.ang), Math.sin(p.ang)), l = Math.hypot(ds.x, ds.y) || 1;
    if (d.forma === 'flecha') {
      const a = d.gira ? p.t * 25 : Math.atan2(ds.y / l, ds.x / l);
      const cx = Math.cos(a), sy = Math.sin(a);
      ctx.strokeStyle = d.color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(Math.round(x - cx * 6) + 0.5, Math.round(y - sy * 6) + 0.5); ctx.lineTo(Math.round(x + cx * 3) + 0.5, Math.round(y + sy * 3) + 0.5); ctx.stroke();
      ctx.fillStyle = d.punta; ctx.fillRect(Math.round(x + cx * 3) - 1, Math.round(y + sy * 3) - 1, 2, 2);
      if (!d.gira) { ctx.fillStyle = '#f4f1e8'; ctx.fillRect(Math.round(x - cx * 6), Math.round(y - sy * 6), 1, 1); }
      return;
    }
    const r = d.radio * 0.65;
    ctx.fillStyle = Util.rgba(d.color, 0.3);
    ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.nucleo || '#ffffff';
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  },

  /** Trazos sobre el plano del suelo (el contexto ya está en coordenadas del mundo) */
  dibujarTrazoSuelo(ctx, tr, t) {
    if (tr.tipo === 'runa') return VFX.runa(ctx, tr, t);
    if (tr.tipo === 'grieta') return VFX.grieta(ctx, tr);
    if (tr.tipo === 'quemadura') return VFX.quemadura(ctx, tr);
    const p = tr.t / tr.dur;
    // Los trazos se guardan a la altura del pecho: su sitio en el suelo está 6-7 px "abajo-derecha"
    const x = tr.suelo ? tr.x : tr.x + 6, y = tr.suelo ? tr.y : tr.y + 6;
    if (tr.tipo === 'giro') {
      const alpha = 1 - p, a0 = p * Math.PI * 4;
      ctx.strokeStyle = Util.rgba(tr.color, 0.8 * alpha); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, tr.r, a0, a0 + Math.PI * 1.4); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y, tr.r + 1, a0, a0 + Math.PI * 1.4); ctx.stroke();
    } else if (tr.tipo === 'onda') {
      const r = tr.r * (0.3 + p * 0.7), alpha = 1 - p;
      if (tr.relleno) { ctx.fillStyle = Util.rgba(tr.color, 0.3 * alpha); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = Util.rgba(tr.color, alpha); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.6})`; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(x, y, r * 0.96, 0, Math.PI * 2); ctx.stroke();
    }
  },

  dibujarTrazo(ctx, tr, cam) {
    const p = tr.t / tr.dur;
    if (tr.sigue) { tr.x = tr.sigue.x - 7; tr.y = tr.sigue.y - 7; }
    ctx.save();
    switch (tr.tipo) {
      case 'tajo': {
        if (VFX.tajo(ctx, tr, cam)) break;
        // (sin atlas) Media luna vectorial que barre el arco del golpe sobre un plano horizontal
        Iso.planoSuelo(ctx, cam);
        ctx.translate(-0, 0);
        const x = tr.x, y = tr.y;
        const mitad = tr.arco * Math.PI / 360;
        const ini = tr.ang - mitad * tr.sentido, fin = tr.ang + mitad * tr.sentido;
        const barrido = Math.min(1, p * 2.2);
        const actual = ini + (fin - ini) * barrido;
        const desde = ini + (fin - ini) * Math.max(0, barrido - 0.75);
        const alpha = 1 - Math.max(0, p - 0.45) / 0.55;
        const r = tr.alcance * (0.75 + p * 0.25);
        const a0 = Math.min(desde, actual), a1 = Math.max(desde, actual);
        ctx.lineCap = 'round';
        ctx.strokeStyle = Util.rgba(tr.color, 0.3 * alpha); ctx.lineWidth = tr.grueso ? 8 : 6;
        ctx.beginPath(); ctx.arc(x, y, r * 0.78, a0, a1); ctx.stroke();
        ctx.strokeStyle = Util.rgba(tr.color, 0.95 * alpha); ctx.lineWidth = tr.grueso ? 3.5 : 2.5;
        ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x, y, r + 1, a0, a1); ctx.stroke();
        break;
      }
      case 'rayo': {
        const alpha = 1 - p;
        const pts = tr.puntos.map(q => Iso.pant(q.x, q.y, cam));
        for (const [ancho, col] of [[4, Util.rgba(tr.color, 0.35 * alpha)], [2, Util.rgba(tr.color, alpha)], [1, `rgba(255,255,255,${alpha})`]]) {
          ctx.strokeStyle = col; ctx.lineWidth = ancho;
          ctx.beginPath();
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            if (i === 0) ctx.moveTo(a.x, a.y);
            const pasos = 5, len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            for (let s = 1; s <= pasos; s++) {
              const jit = s === pasos ? 0 : (Math.sin(tr.t * 90 + s * 7 + i) * 4);
              const nx = a.x + (b.x - a.x) * s / pasos, ny = a.y + (b.y - a.y) * s / pasos;
              ctx.lineTo(nx + (-(b.y - a.y) / len) * jit, ny + ((b.x - a.x) / len) * jit);
            }
          }
          ctx.stroke();
        }
        VFX.ramasRayo(ctx, pts, tr);
        break;
      }
      case 'impacto': VFX.impacto(ctx, tr, cam); break;
      case 'destello': VFX.destello(ctx, tr, cam); break;
      case 'pilar': VFX.pilar(ctx, tr, cam); break;
      case 'meteoro': {
        const q = Iso.pant(tr.x, tr.y, cam);
        const alto = 110 * (1 - p);
        const mx = q.x + alto * 0.45, my = q.y - alto;
        ctx.strokeStyle = Util.rgba(tr.color, 0.5); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(mx + 10, my - 20); ctx.lineTo(mx, my); ctx.stroke();
        ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(mx, my, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = Util.rgba(tr.color, 0.25); ctx.beginPath(); ctx.ellipse(q.x, q.y, 12 * p, 6 * p, 0, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'flechaCae': {
        const q = Iso.pant(tr.x, tr.y, cam);
        const alto = 80 * (1 - p);
        ctx.strokeStyle = '#c08a52'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(q.x + 0.5, Math.round(q.y - alto - 7)); ctx.lineTo(q.x + 0.5, Math.round(q.y - alto)); ctx.stroke();
        ctx.fillStyle = '#dfe6f0'; ctx.fillRect(q.x, Math.round(q.y - alto), 1, 2);
        break;
      }
    }
    ctx.restore();
  }
};
