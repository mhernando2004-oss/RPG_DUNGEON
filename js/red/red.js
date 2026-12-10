/* =====================================================================
   RED: MULTIJUGADOR EN LÍNEA (cliente)
   ---------------------------------------------------------------------
   Habla con servidor/servidor.js por Socket.IO.
   - MUNDO COMPARTIDO: todos los que abren la misma web entran solos en
     el mismo mundo (hasta 8). El primero hace de anfitrión; si se va,
     otro toma el relevo (ver mantenerMundo y js/red/p2p.js).
   - Cada jugador envía su posición, zona y vida ~12 veces por segundo;
     los demás lo ven con su nombre y su barra de vida encima.
   - En cada zona hay una AUTORIDAD (quien lleva más tiempo en ella):
     su juego mueve a los monstruos y manda su estado a los demás.
     Los demás envían a la autoridad el daño que hacen; la autoridad
     les avisa cuando un monstruo les golpea (la esquiva se respeta).
   - Botín y experiencia: cada jugador recibe los suyos (instanciados).
   ===================================================================== */
const Red = {
  socket: null,
  conectado: false,         // dentro de una sala
  sala: null, yo: null, anfitrion: null,
  remotos: new Map(),       // id → JugadorRemoto
  autoridades: {},          // zona → id del jugador que manda
  tEnvio: 0, tEnemigos: 0, tPerfil: 0,
  esperandoPiso: null,
  claveServidor: 'torreCienPisos.servidor',

  /* ------------------------------ Conexión ------------------------------ */
  /** Dirección del servidor: la misma web si el juego se abrió desde él */
  urlServidor() {
    try { const g = localStorage.getItem(this.claveServidor); if (g) return g; } catch (e) { /* nada */ }
    return location.protocol.startsWith('http') ? location.origin : 'http://localhost:3000';
  },
  guardarUrl(url) { try { localStorage.setItem(this.claveServidor, url); } catch (e) { /* nada */ } },

  /** Carga la librería de Socket.IO que sirve el propio servidor */
  cargarCliente(url) {
    if (window.io) return Promise.resolve();
    return new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = url.replace(/\/$/, '') + '/socket.io/socket.io.js';
      s.onload = () => ok();
      s.onerror = () => { s.remove(); mal(new Error('No se encuentra el servidor en ' + url)); };
      document.head.appendChild(s);
    });
  },

  /**
   * Modo de conexión:
   *  'p2p'      → sin servidor (PeerJS). Es el modo de GitHub Pages: basta con pasar el enlace.
   *  'servidor' → servidor propio (carpeta servidor/). Se elige solo si el juego se abrió desde él.
   */
  async modo() {
    try { const g = localStorage.getItem('torreCienPisos.modoRed'); if (g) return g; } catch (e) { /* nada */ }
    if (this._modo) return this._modo;
    this._modo = 'p2p';
    // En GitHub Pages (o abriendo el archivo) nunca hay servidor propio
    if (location.protocol.startsWith('http') && !location.hostname.endsWith('github.io')) {
      try {
        const c = new AbortController(); setTimeout(() => c.abort(), 1500);
        const r = await fetch(location.origin + '/estado', { cache: 'no-store', signal: c.signal });
        const j = await r.json();
        if (j && j.ok && 'salas' in j) this._modo = 'servidor';
      } catch (e) { /* no hay servidor propio: P2P */ }
    }
    return this._modo;
  },

  async conectar() {
    const url = this.urlServidor();
    if (this.socket && this.socket.connected) return;
    await this.cargarCliente(url);
    this.socket = window.io(url, { transports: ['websocket', 'polling'], reconnectionAttempts: 3, timeout: 6000 });
    await new Promise((ok, mal) => {
      const t = setTimeout(() => mal(new Error('El servidor no responde')), 7000);
      this.socket.once('connect', () => { clearTimeout(t); ok(); });
      this.socket.once('connect_error', () => { clearTimeout(t); mal(new Error('No se pudo conectar con ' + url)); });
    });
    this.escuchar();
  },

  perfil() {
    const j = Juego.datos.jugador;
    return { nombre: j.nombre, clase: j.clase, apariencia: j.apariencia, equipo: Sprites.equipoDe(j), nivel: j.nivel, mascota: Mascotas.perfil(), version: CONFIG.VERSION_JUEGO };
  },

  async crearSala() {
    if (this.conectado) this.salir(true);
    if (await this.modo() === 'p2p') { this.socket = await SocketP2P.crearAnfitrion(); this.escuchar(); }
    else await this.conectar();
    const r = await new Promise(ok => this.socket.emit('crear', this.perfil(), ok));
    this.entrar(r);
    return r;
  },

  async unirse(codigo) {
    codigo = String(codigo || '').toUpperCase().trim();
    if (this.conectado) this.salir(true);
    if (await this.modo() === 'p2p') { this.socket = await SocketP2P.conectarInvitado(codigo); this.escuchar(); }
    else await this.conectar();
    const r = await new Promise((ok) => { this.socket.emit('unirse', { codigo, perfil: this.perfil() }, ok); setTimeout(() => ok({ error: 'La sala no responde.' }), 10000); });
    if (r.error) { this.socket.disconnect(); this.socket = null; throw new Error(r.error); }
    this.entrar(r);
    return r;
  },

  /** Viaja a la zona de un compañero */
  async irCon(id, silencioso) {
    const r = this.remotos.get(id);
    if (!r || !r.zona || !r.listo) { if (!silencioso) Notificaciones.mostrar('No se sabe dónde está ahora', 'aviso'); return; }
    if (r.zona === this.zonaActual()) { if (!silencioso) Notificaciones.mostrar('Ya estáis en la misma zona', 'info'); return; }
    if (Mundo.transicionando || Juego.estado !== 'mundo') return;
    if (Ventana.actual) Ventana.cerrar();
    if (Paneles.panelAbierto) Paneles.cerrarPanel();
    if (Juego.bloqueos.size) { if (!silencioso) Notificaciones.mostrar('Termina lo que estás haciendo primero', 'aviso'); return; }
    Notificaciones.mostrar('Viajando con ' + r.nombre + '…', 'info');
    if (r.zona.startsWith('torre:')) await Torre.entrar(+r.zona.slice(6));
    else if (MAPAS[r.zona]) {
      if (Torre.dentro()) Accion.recogerTodo();
      await Mundo.cambiarZona({ mapa: r.zona, x: r.x / CONFIG.TILE, y: r.y / CONFIG.TILE + 0.6, dir: r.dir || 'abajo' });
    }
  },

  entrar(r) {
    this.conectado = true;
    this.sala = r.codigo; this.yo = r.yo; this.anfitrion = r.anfitrion;
    this.autoridades = r.autoridades || {};
    this.remotos.clear();
    for (const p of r.jugadores) this.agregarRemoto(p);
    if (r.jugadores.length) Notificaciones.mostrar('Conectado al mundo: ' + r.jugadores.length + ' jugador(es) más en línea', 'exito');
    this.enviarEstado(true);
    document.body.classList.add('en-linea');
    HUD.actualizarRed();
  },

  salir(silencioso) {
    if (this.socket) { this.socket.emit('salir'); this.socket.disconnect(); }
    this.socket = null;
    this.conectado = false; this.sala = null; this.remotos.clear(); this.autoridades = {};
    document.body.classList.remove('en-linea');
    // Al volver a jugar solo, mi juego vuelve a mandar en mi zona
    if (Mundo.mapa) for (const e of Mundo.mapa.enemigos) if (e.vivo) { e.estado = e.agro ? 'perseguir' : 'vagar'; e.t = 0.3; }
    HUD.actualizarRed();
    if (!silencioso) Notificaciones.mostrar('Has salido del mundo en línea', 'info');
  },

  /* ------------------------------ Mensajes ------------------------------ */
  escuchar() {
    const s = this.socket;
    s.on('jugadorEntra', (p) => {
      this.agregarRemoto(p);
      Notificaciones.mostrar((p.perfil ? p.perfil.nombre : 'Alguien') + ' se ha unido a la sala', 'exito');
      Audio.sonido('abrir');
      this.enviarEstado(true);
      HUD.actualizarRed();
    });
    s.on('jugadorSale', ({ id, anfitrion }) => {
      const r = this.remotos.get(id);
      if (r) Notificaciones.mostrar(r.nombre + ' ha salido de la sala', 'info');
      this.remotos.delete(id);
      this.anfitrion = anfitrion;
      HUD.actualizarRed();
    });
    s.on('perfil', ({ id, perfil }) => { const r = this.remotos.get(id); if (r) r.ponerPerfil(perfil); });
    s.on('estado', (e) => {
      let r = this.remotos.get(e.id);
      if (!r) r = this.agregarRemoto({ id: e.id });
      r.recibirEstado(e);
    });
    s.on('autoridades', (a) => this.cambioAutoridad(a));
    s.on('msg', ({ de, tipo, datos }) => this.mensaje(de, tipo, datos));
    s.on('disconnect', () => {
      if (!this.conectado || this.socket !== s) return;
      this.conectado = false; this.remotos.clear(); this.autoridades = {};
      document.body.classList.remove('en-linea');
      try { s.disconnect(); } catch (e) { /* nada */ }
      this.socket = null;
      // Se vuelve a entrar en el mundo en un momento (si se fue el anfitrión, otro lo sustituye)
      this.proximoIntento = performance.now() + 300 + Math.random() * 1500;
      this.esperaIntento = 2;
      if (Mundo.mapa) for (const e of Mundo.mapa.enemigos) if (e.vivo) { e.estado = e.agro ? 'perseguir' : 'vagar'; e.t = 0.3; }
      HUD.actualizarRed();
    });
  },

  enviar(a, tipo, datos) { if (this.conectado) this.socket.emit('msg', { a, tipo, datos }); },

  agregarRemoto(p) {
    const r = new JugadorRemoto(p.id);
    if (p.perfil) r.ponerPerfil(p.perfil);
    if (p.estado) r.recibirEstado(p.estado, true);
    this.remotos.set(p.id, r);
    return r;
  },

  /* ------------------------------ Mundo compartido ------------------------------ */
  /**
   * Todos los que abren la misma web entran solos en el mismo mundo:
   * el primero hace de anfitrión; si se va, otro toma el relevo.
   * Se llama cada medio segundo desde el bucle; reintenta con espera creciente.
   */
  conectandoMundo: false, proximoIntento: 0, esperaIntento: 2,
  sinConexion() { try { return localStorage.getItem('torreCienPisos.sinConexion') === '1'; } catch (e) { return false; } },
  ponerSinConexion(v) {
    try { if (v) localStorage.setItem('torreCienPisos.sinConexion', '1'); else localStorage.removeItem('torreCienPisos.sinConexion'); } catch (e) { /* nada */ }
    if (v && this.conectado) this.salir(true);
    if (!v) { this.proximoIntento = 0; this.esperaIntento = 2; }
    HUD.actualizarRed();
  },

  async mantenerMundo() {
    if (this.conectado || this.conectandoMundo || this.sinConexion() || performance.now() < this.proximoIntento) return;
    this.conectandoMundo = true;
    HUD.actualizarRed();
    try {
      if (await this.modo() === 'p2p') await this.entrarMundoP2P();
      else await this.entrarMundoServidor();
      this.esperaIntento = 2;
    } catch (e) {
      this.ultimoError = e.message;
      // Reintento con espera creciente (2 s, 4 s, 8 s... hasta 60 s)
      this.proximoIntento = performance.now() + this.esperaIntento * 1000 * (0.7 + Math.random() * 0.6);
      this.esperaIntento = Math.min(60, this.esperaIntento * 2);
    }
    this.conectandoMundo = false;
    HUD.actualizarRed();
  },

  async entrarMundoP2P() {
    const id = P2P.idMundo();
    let socket;
    try {
      socket = await SocketP2P.crearAnfitrion(id);          // ¿soy el primero?
    } catch (e) {
      if (!e || e.type !== 'unavailable-id') throw new Error(P2P.traducirError(e));
      socket = await SocketP2P.conectarInvitado(null, id);  // ya hay mundo: me uno
    }
    this.socket = socket;
    this.escuchar();
    const r = await new Promise((ok) => {
      if (socket.modo === 'anfitrion') socket.emit('crear', this.perfil(), ok);
      else { socket.emit('unirse', { codigo: 'MUNDO', perfil: this.perfil() }, ok); setTimeout(() => ok({ error: 'El mundo no responde' }), 10000); }
    });
    if (r.error) { socket.disconnect(); this.socket = null; throw new Error(r.error); }
    this.entrar(r);
  },

  async entrarMundoServidor() {
    await this.conectar();
    const r = await new Promise(ok => this.socket.emit('mundo', this.perfil(), ok));
    if (r.error) throw new Error(r.error);
    this.entrar(r);
  },

  /* ------------------------------ Zonas y autoridad ------------------------------ */
  zonaActual() {
    if (!Mundo.mapa || Juego.estado !== 'mundo') return null;
    return Mundo.mapa.id === 'torre' ? 'torre:' + Torre.piso : Mundo.mapa.id;
  },

  /** ¿Mueve mi juego a los monstruos de mi zona? (siempre, si juego solo) */
  esAutoridad() {
    if (!this.conectado) return true;
    const a = this.autoridades[this.zonaActual()];
    return !a || a === this.yo;
  },

  remotosEnZona() {
    const z = this.zonaActual(), lista = [];
    if (!this.conectado || !z) return lista;
    for (const r of this.remotos.values()) if (r.zona === z && r.listo) lista.push(r);
    return lista;
  },

  cambioAutoridad(a) {
    const antes = this.esAutoridad();
    this.autoridades = a || {};
    const ahora = this.esAutoridad();
    if (!antes && ahora && Mundo.mapa) {
      // Tomo el relevo: mi juego empieza a mover a los monstruos desde donde estaban
      for (const e of Mundo.mapa.enemigos) if (e.vivo) { e.estado = e.agro ? 'perseguir' : 'vagar'; e.t = 0.2; e.cd = 0.6; e.aviso = null; }
    }
    // Dos jugadores entraron a la vez en un piso nuevo: el que no manda copia el piso del otro
    if (!ahora && Torre.dentro() && !this.pisoSincronizado) this.resincronizarPiso();
    HUD.actualizarRed();
  },

  /** Antes de entrar en un piso: si ya hay alguien dentro, se pide su piso (mismo mapa y monstruos) */
  async obtenerPiso(piso) {
    this.pisoSincronizado = false;
    if (!this.conectado) return null;
    const zona = 'torre:' + piso;
    const autoridad = await new Promise(ok => { this.socket.emit('consultar', zona, ok); setTimeout(() => ok(null), 2000); });
    if (!autoridad) { this.pisoSincronizado = true; return null; }
    const def = await new Promise(ok => {
      this.esperandoPiso = { piso, ok };
      this.enviar(autoridad, 'pedirPiso', { piso });
      setTimeout(() => { if (this.esperandoPiso) { this.esperandoPiso = null; ok(null); } }, 3000);
    });
    if (def) this.pisoSincronizado = true;
    return def;
  },

  async resincronizarPiso() {
    const autoridad = this.autoridades[this.zonaActual()];
    if (!autoridad) return;
    this.pisoSincronizado = true;
    const def = await new Promise(ok => {
      this.esperandoPiso = { piso: Torre.piso, ok };
      this.enviar(autoridad, 'pedirPiso', { piso: Torre.piso });
      setTimeout(() => { if (this.esperandoPiso) { this.esperandoPiso = null; ok(null); } }, 3000);
    });
    if (!def || !Torre.dentro()) return;
    MAPAS.torre = def;
    delete Mundo.cacheMapas.torre;
    const j = Mundo.jugador;
    Mundo.cargarMapa('torre', j.x / CONFIG.TILE, j.y / CONFIG.TILE, j.dir);
    this.aplicarEstadoPiso(def);
  },

  /** La autoridad envía su piso tal y como está ahora (monstruos vivos con su vida) */
  serializarPiso() {
    const def = Util.copiaProfunda(MAPAS.torre);
    def.enemigos = Mundo.mapa.enemigos.filter(e => e.vivo).map(e => ({
      nid: e.nid, id: e.id, x: e.x / CONFIG.TILE, y: e.y / CONFIG.TILE, jefe: e.jefe, elite: e.elite, vida: e.vida, fase: e.fase,
      cofre: e.cofre ? [e.cofre.x, e.cofre.y] : null
    }));
    return def;
  },

  aplicarEstadoPiso(def) {
    if (!Mundo.mapa || Mundo.mapa.id !== 'torre') return;
    for (const d of def.enemigos || []) {
      const e = Mundo.mapa.enemigos.find(x => x.nid === d.nid);
      if (!e) continue;
      if (d.vida !== undefined) e.vida = d.vida;
      if (d.fase) e.fase = d.fase;
      if (d.cofre) { const o = Torre.cofreEn(d.cofre[0], d.cofre[1]); if (o) { e.cofre = o; Torre.ocultarCofre(o); } }
    }
  },

  /* ------------------------------ Bucle ------------------------------ */
  actualizar(dt) {
    if (!this.conectado) return;
    for (const r of this.remotos.values()) r.actualizar(dt);
    this.tEnvio -= dt;
    if (this.tEnvio <= 0) { this.tEnvio = 1 / 12; this.enviarEstado(); }
    this.tPerfil -= dt;
    if (this.tPerfil <= 0) {
      this.tPerfil = 2;
      const p = JSON.stringify(this.perfil());
      if (p !== this._ultimoPerfil) { this._ultimoPerfil = p; this.socket.emit('perfil', JSON.parse(p)); }
    }
    // La autoridad reparte el estado de los monstruos
    if (Torre.dentro() && this.esAutoridad() && this.remotosEnZona().length) {
      this.tEnemigos -= dt;
      if (this.tEnemigos <= 0) { this.tEnemigos = 0.1; this.enviarEnemigos(); }
    }
  },

  enviarEstado(forzar) {
    const j = Mundo.jugador, d = Juego.datos;
    if (!this.conectado || !j || !d) return;
    const t = Accion.stats();
    this.socket.volatile.emit('estado', {
      zona: this.zonaActual(), x: Math.round(j.x * 10) / 10, y: Math.round(j.y * 10) / 10, dir: j.dir,
      mov: j.moviendose ? 1 : 0, vida: Math.max(0, d.jugador.vida / t.vida), muerto: j.muerto ? 1 : 0,
      esq: j.esquiva ? 1 : 0
    });
    if (forzar) this.socket.emit('perfil', this.perfil());
  },

  /** Instantánea compacta de los monstruos: [nid, x, y, vida, z, dirX, dirY, estado, agro, fase, aviso] */
  enviarEnemigos() {
    const lista = Mundo.mapa.enemigos.filter(e => e.vivo).map(e => [
      e.nid, Math.round(e.x), Math.round(e.y), Math.round(e.vida), Math.round(e.z),
      Math.round(e.dirX * 100), Math.round(e.dirY * 100), CODIGOS_ESTADO.indexOf(e.estado), e.agro ? 1 : 0, e.fase,
      e.aviso ? [e.aviso.tipo === 'circulo' ? 0 : 1, Math.round(e.aviso.x), Math.round(e.aviso.y), e.aviso.r || 0, e.aviso.dx || 0, e.aviso.dy || 0, e.aviso.largo || 0, e.aviso.ancho || 0, e.aviso.t, e.aviso.total, e.aviso.fuerte ? 1 : 0] : 0,
      e.aturdido > 0 ? 1 : 0
    ]);
    this.enviar('zona', 'enemigos', { piso: Torre.piso, lista });
  },

  recibirEnemigos(datos) {
    if (!Torre.dentro() || datos.piso !== Torre.piso || this.esAutoridad()) return;
    for (const f of datos.lista) {
      const e = Mundo.mapa.enemigos.find(x => x.nid === f[0]);
      if (!e || !e.vivo) continue;
      e.red = { x: f[1], y: f[2] };
      e.vida = f[3]; e.z = f[4]; e.dirX = f[5] / 100; e.dirY = f[6] / 100;
      e.estado = CODIGOS_ESTADO[f[7]] || 'vagar';
      if (f[8] && !e.agro) { e.agro = true; Bestiario.visto(e.id); Accion.alerta(e); }
      e.agro = !!f[8];
      if (f[9] > e.fase) { e.fase = f[9]; Accion.cambioFase(e, e.def.fases[e.fase]); }
      const a = f[10];
      e.aviso = a ? { tipo: a[0] ? 'linea' : 'circulo', x: a[1], y: a[2], r: a[3], dx: a[4], dy: a[5], largo: a[6], ancho: a[7], t: a[8], total: a[9], fuerte: !!a[10] } : null;
      e.aturdido = f[11] ? 0.15 : 0;
    }
  },

  /* ------------------------------ Golpes ------------------------------ */
  /** Si no mando en esta zona, el daño que hago se lo envío a quien manda */
  debeEnviarGolpe(e, dano, critico, op) {
    if (!this.conectado || this.esAutoridad() || op.remoto) return false;
    const o = op.origen || { x: Mundo.jugador.x - 7, y: Mundo.jugador.y - 7 };
    this.enviar(this.autoridades[this.zonaActual()], 'dano', {
      nid: e.nid, dano, critico, estado: op.estado || null, nivel: op.nivel || 1, aturdeSeg: op.aturdeSeg || 0,
      empuje: op.empuje || 40, origen: { x: Math.round(o.x), y: Math.round(o.y) }
    });
    return true;
  },

  /** La autoridad avisa a un compañero de que un monstruo le ha golpeado */
  golpeRemoto(r, e, mult, op) {
    this.enviar(r.id, 'golpe', { nid: e.nid, mult, op: { ignoraDefensa: op.ignoraDefensa || 0, estadoProb: op.estadoProb || null, origen: op.origen || null, empuje: op.empuje || 110 } });
    return 0;
  },

  enemigoMuerto(e) {
    if (this.esAutoridad()) this.enviar('zona', 'muerto', { nid: e.nid, piso: Torre.piso });
  },

  /** Efectos visuales compartidos (tajos, ondas, proyectiles...) */
  fx(tipo, datos) { if (this.conectado && this.remotosEnZona().length) this.enviar('zona', 'fx', { tipo, datos, zona: this.zonaActual() }); },

  mensaje(de, tipo, d) {
    const enTorre = Torre.dentro();
    switch (tipo) {
      case 'enemigos': this.recibirEnemigos(d); break;
      case 'pedirPiso':
        if (enTorre && Torre.piso === d.piso) this.enviar(de, 'piso', { piso: d.piso, def: this.serializarPiso() });
        break;
      case 'piso':
        if (this.esperandoPiso && this.esperandoPiso.piso === d.piso) { const f = this.esperandoPiso.ok; this.esperandoPiso = null; f(d.def); }
        break;
      case 'dano': {
        if (!enTorre || !this.esAutoridad()) break;
        const e = Mundo.mapa.enemigos.find(x => x.nid === d.nid);
        if (e && e.vivo) Accion.aplicarDanoEnemigo(e, d.dano, d.critico, { estado: d.estado, nivel: d.nivel, aturdeSeg: d.aturdeSeg, empuje: d.empuje, origen: d.origen, remoto: true });
        break;
      }
      case 'golpe': {
        if (!enTorre) break;
        const e = Mundo.mapa.enemigos.find(x => x.nid === d.nid);
        if (e) Accion.danarJugador(Mundo.jugador, e, d.mult, d.op);
        break;
      }
      case 'muerto': {
        if (!enTorre || d.piso !== Torre.piso) break;
        const e = Mundo.mapa.enemigos.find(x => x.nid === d.nid);
        if (e && e.vivo) Accion.matarEnemigo(e);
        break;
      }
      case 'nuevoEnemigo': {
        if (!enTorre || d.piso !== Torre.piso || Mundo.mapa.enemigos.some(x => x.nid === d.nid)) break;
        const o = d.cofre ? Torre.cofreEn(d.cofre[0], d.cofre[1]) : null;
        if (o) Torre.ocultarCofre(o);
        const e = new Enemigo({ id: d.id, nid: d.nid, x: d.x, y: d.y, cofre: o }, Torre.piso);
        e.agro = true; e.estado = 'perseguir';
        Mundo.mapa.enemigos.push(e);
        Torre.despejado = false;
        break;
      }
      case 'mimico': {
        if (!enTorre || !this.esAutoridad()) break;
        const o = Torre.cofreEn(d.x, d.y);
        if (o && !o.despierto) Torre.despertarMimico(o);
        break;
      }
      case 'fx': if (d.zona === this.zonaActual()) Accion.fxRemoto(d.tipo, d.datos, this.remotos.get(de)); break;
    }
  }
};

/** Estados de la IA codificados como números para las instantáneas */
const CODIGOS_ESTADO = ['vagar', 'perseguir', 'preparar', 'atacar', 'recuperar'];

/* ------------------------------ Jugador remoto ------------------------------ */
class JugadorRemoto extends Personaje {
  constructor(id) {
    super(0, 0, 'abajo');
    this.id = id;
    this.nombre = '???';
    this.perfil = null;
    this.zona = null;
    this.objetivo = null;
    this.vidaPct = 1;
    this.muerto = false;
    this.listo = false;
    this.anim = null;
  }

  ponerPerfil(p) {
    this.perfil = p; this.nombre = p.nombre;
    if (p && p.version && typeof Actualizaciones !== 'undefined') Actualizaciones.versionRemota(p.version);   // un amigo ya tiene la versión nueva
  }

  recibirEstado(e, inmediato) {
    const cambioZona = this.zona !== e.zona;
    this.zona = e.zona;
    this.objetivo = { x: e.x, y: e.y };
    if (!this.listo || cambioZona || inmediato || Util.distancia(this.x, this.y, e.x, e.y) > 80) { this.x = e.x; this.y = e.y; }
    this.listo = true;
    this.dir = e.dir;
    this.moviendose = !!e.mov || !!e.esq;
    this.vidaPct = e.vida;
    this.muerto = !!e.muerto;
  }

  /** Interpolación suave hacia la última posición recibida */
  actualizar(dt) {
    if (this.objetivo) {
      const k = 1 - Math.pow(0.0001, dt);
      this.x += (this.objetivo.x - this.x) * k;
      this.y += (this.objetivo.y - this.y) * k;
    }
    if (this.anim) { this.anim.t += dt; if (this.anim.t >= this.anim.dur) this.anim = null; }
    this.animar(dt);
    // Su mascota le sigue (solo visual)
    if (this.perfil && this.perfil.mascota) {
      const m = this.mascota || (this.mascota = { x: this.x - 12, y: this.y + 2 });
      const d = Iso.vMundo(...({ abajo: [0, 1], arriba: [0, -1], izquierda: [-1, 0], derecha: [1, 0] }[this.dir] || [0, 1]));
      const tx = this.x - d.x * 16 + (d.y ? -12 : 0), ty = this.y - d.y * 12 + 2;
      const k = 1 - Math.pow(0.02, dt);
      if (Util.distancia(m.x, m.y, this.x, this.y) > 200) { m.x = tx; m.y = ty; }
      m.mov = Math.hypot(tx - m.x, ty - m.y) > 3;
      if (Math.abs(tx - m.x) > 1) m.izq = tx < m.x;
      m.x += (tx - m.x) * k; m.y += (ty - m.y) * k;
    }
  }

  get caja() { return { x: this.x - 5, y: this.y - 5, w: 10, h: 6 }; }

  dibujar(ctx, cam) {
    if (!this.perfil) return;
    const op = { clase: this.perfil.clase, equipo: this.perfil.equipo };
    if (this.muerto) op.alpha = 0.45;
    if (this.anim) { const p = this.anim.t / this.anim.dur, f = Math.sin(p * Math.PI) * 2; op.dx = Math.round(Math.cos(this.anim.ang) * f); op.dy = Math.round(Math.sin(this.anim.ang) * f); }
    if (this.perfil.mascota && this.mascota && this.mascota.y < this.y) Mascotas.dibujarEn(ctx, cam, this.perfil.mascota.id, this.mascota.x, this.mascota.y, Juego.t, this.mascota.izq, this.mascota.mov);
    super.dibujar(ctx, cam, this.perfil.apariencia, op);
    if (this.perfil.mascota && this.mascota && this.mascota.y >= this.y) Mascotas.dibujarEn(ctx, cam, this.perfil.mascota.id, this.mascota.x, this.mascota.y, Juego.t, this.mascota.izq, this.mascota.mov);
  }
}

// Al cerrar la pestaña se avisa a los demás al momento (así otro toma el relevo enseguida)
window.addEventListener('pagehide', () => { if (Red.socket) { try { Red.socket.disconnect(); } catch (e) { /* nada */ } } });
