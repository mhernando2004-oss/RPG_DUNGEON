/* =====================================================================
   RED SIN SERVIDOR (P2P con PeerJS / WebRTC)
   ---------------------------------------------------------------------
   Para jugar desde GitHub Pages (o cualquier web estática): el jugador
   que crea la sala hace de servidor dentro de su propio navegador.
   Los demás se conectan directamente a él por WebRTC. PeerJS usa su
   servidor público gratuito solo para "presentar" a los navegadores
   (0.peerjs.com); los datos del juego van de navegador a navegador.

   SocketP2P imita la parte de Socket.IO que usa Red (on, once, emit,
   volatile.emit, disconnect), así el resto del código no cambia.
   SalaLocal es la misma lógica que servidor/servidor.js.
   ===================================================================== */
const P2P = {
  PREFIJO: 'torre100pisos-',
  MAX_JUGADORES: 8,
  LETRAS: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',

  /** Opciones de PeerJS. Por defecto, la nube gratuita de PeerJS.
      Para pruebas se puede usar un PeerServer propio: localStorage 'torreCienPisos.peerServer' = 'localhost:9000' */
  opciones() {
    let propio = null;
    try { propio = localStorage.getItem('torreCienPisos.peerServer'); } catch (e) { /* nada */ }
    if (!propio) return { debug: 0 };
    const [host, puerto] = propio.split(':');
    return { host, port: +(puerto || 443), path: '/', secure: location.protocol === 'https:' && host !== 'localhost', debug: 0 };
  },

  /** Identificador del mundo compartido: uno por cada web donde esté publicado el juego */
  idMundo() {
    const texto = location.origin + location.pathname.replace(/index\.html$/, '');
    let h = 5381;
    for (let i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0;
    return this.PREFIJO + 'mundo-' + h.toString(36);
  },

  codigo() { return Array.from({ length: 5 }, () => this.LETRAS[Math.floor(Math.random() * this.LETRAS.length)]).join(''); },

  traducirError(e) {
    const t = e && e.type;
    if (t === 'peer-unavailable') return 'No existe ninguna sala con ese código (o el anfitrión ya no está conectado).';
    if (t === 'network' || t === 'server-error' || t === 'socket-error') return 'No se pudo contactar con el servicio de conexión. Revisa tu internet.';
    if (t === 'browser-incompatible') return 'Tu navegador no admite conexiones directas (WebRTC).';
    return (e && e.message) || 'Error de conexión';
  }
};

/* ------------------------------ La sala (en el navegador del anfitrión) ------------------------------ */
class SalaLocal {
  constructor(codigo, idAnfitrion) {
    this.codigo = codigo;
    this.anfitrion = idAnfitrion;
    this.jugadores = new Map();   // id → { id, perfil, zona, estado, desde }
    this.canales = new Map();     // id → función(evento, datos) para hablarle a ese jugador
  }

  publico(j) { return { id: j.id, perfil: j.perfil, zona: j.zona, estado: j.estado }; }

  autoridades() {
    const res = {};
    for (const j of this.jugadores.values()) {
      if (!j.zona) continue;
      const actual = res[j.zona] && this.jugadores.get(res[j.zona]);
      if (!actual || j.desde < actual.desde) res[j.zona] = j.id;
    }
    return res;
  }

  a(id, ev, datos) { const c = this.canales.get(id); if (c) c(ev, datos); }
  todos(ev, datos, excepto) { for (const id of this.canales.keys()) if (id !== excepto) this.a(id, ev, datos); }

  entrar(id, perfil, canal) {
    if (this.jugadores.size >= P2P.MAX_JUGADORES) return { error: 'La sala está llena (máximo ' + P2P.MAX_JUGADORES + ' jugadores).' };
    const j = { id, perfil, zona: null, estado: null, desde: Date.now() };
    this.jugadores.set(id, j);
    this.canales.set(id, canal);
    this.todos('jugadorEntra', this.publico(j), id);
    return {
      ok: true, codigo: this.codigo, yo: id, anfitrion: this.anfitrion,
      jugadores: [...this.jugadores.values()].filter(x => x.id !== id).map(x => this.publico(x)),
      autoridades: this.autoridades()
    };
  }

  salir(id) {
    if (!this.jugadores.has(id)) return;
    this.jugadores.delete(id);
    this.canales.delete(id);
    this.todos('jugadorSale', { id, anfitrion: this.anfitrion });
    this.todos('autoridades', this.autoridades());
  }

  /** Lo mismo que hacen los socket.on(...) de servidor/servidor.js */
  manejar(id, ev, d, responder) {
    const j = this.jugadores.get(id);
    switch (ev) {
      case 'perfil': if (j) { j.perfil = d; this.todos('perfil', { id, perfil: d }, id); } break;
      case 'estado': {
        if (!j || !d) break;
        const cambio = j.zona !== d.zona;
        if (cambio) { j.zona = d.zona; j.desde = Date.now(); }
        j.estado = d;
        this.todos('estado', { id, ...d }, id);
        if (cambio) this.todos('autoridades', this.autoridades());
        break;
      }
      case 'consultar': { const a = this.autoridades()[d]; responder && responder(a && a !== id ? a : null); break; }
      case 'msg': {
        if (!j || !d || !d.tipo) break;
        const paquete = { de: id, tipo: d.tipo, datos: d.datos };
        if (d.a === 'sala') this.todos('msg', paquete, id);
        else if (d.a === 'zona') { for (const o of this.jugadores.values()) if (o.id !== id && o.zona === j.zona) this.a(o.id, 'msg', paquete); }
        else if (this.jugadores.has(d.a)) this.a(d.a, 'msg', paquete);
        break;
      }
      case 'salir': this.salir(id); break;
    }
  }
}

/* ------------------------------ "Socket" P2P ------------------------------ */
class SocketP2P {
  constructor() {
    this.oyentes = {};
    this.connected = false;
    this.volatile = this;          // como en Socket.IO: socket.volatile.emit(...)
    this.pendientes = {}; this.n = 0;
  }

  on(ev, fn) { (this.oyentes[ev] = this.oyentes[ev] || []).push(fn); }
  once(ev, fn) { const f = (d) => { this.oyentes[ev] = this.oyentes[ev].filter(x => x !== f); fn(d); }; this.on(ev, f); }
  disparar(ev, d) { for (const fn of [...(this.oyentes[ev] || [])]) fn(d); }

  /** Crea la sala: este navegador hace de servidor */
  /**
   * Hace de anfitrión. Con 'idFijo' (el mundo compartido) solo lo consigue el primero
   * en llegar; si ya hay otro, falla con e.type === 'unavailable-id'.
   */
  static async crearAnfitrion(idFijo) {
    const s = new SocketP2P();
    s.modo = 'anfitrion';
    if (idFijo) {
      s.peer = await SocketP2P.abrirPeer(idFijo);   // el error 'unavailable-id' sube tal cual
      s.codigo = 'MUNDO';
    } else {
      for (let intento = 0; intento < 4; intento++) {
        const codigo = P2P.codigo();
        try {
          s.peer = await SocketP2P.abrirPeer(P2P.PREFIJO + codigo);
          s.codigo = codigo;
          break;
        } catch (e) { if (!e || e.type !== 'unavailable-id') throw new Error(P2P.traducirError(e)); }
      }
    }
    if (!s.peer) throw new Error('No se pudo crear la sala, inténtalo otra vez.');
    s.id = s.peer.id;
    s.sala = new SalaLocal(s.codigo, s.id);
    s.connected = true;
    // Llegan invitados
    s.peer.on('connection', (conn) => {
      conn.on('data', (m) => {
        if (!m || !m.t) return;
        if (s.ultimoDe) s.ultimoDe.set(conn.peer, Date.now());
        if (m.t === '_latido') return;
        const responder = m.a ? (r) => { if (conn.open) conn.send({ t: '_ack', a: m.a, d: r }); } : null;
        if (m.t === 'unirse') {
          const r = s.sala.entrar(conn.peer, m.d && m.d.perfil, (ev, d) => { if (conn.open) conn.send({ t: ev, d }); });
          responder && responder(r);
          if (r.error) setTimeout(() => conn.close(), 300);
          return;
        }
        s.sala.manejar(conn.peer, m.t, m.d, responder);
      });
      conn.on('close', () => s.sala.salir(conn.peer));
      conn.on('error', () => s.sala.salir(conn.peer));
    });
    s.peer.on('disconnected', () => { try { if (!s.peer.destroyed) s.peer.reconnect(); } catch (e) { /* nada */ } });
    // Latido: cada 2 s (funciona aunque la pestaña esté en segundo plano)
    s.ultimoDe = new Map();
    s.latido = setInterval(() => {
      const ahora = Date.now();
      for (const conns of Object.values(s.peer.connections || {})) for (const c of conns) {
        if (!c.open) continue;
        c.send({ t: '_latido' });
        const ult = s.ultimoDe.get(c.peer) || ahora;
        if (!s.ultimoDe.has(c.peer)) s.ultimoDe.set(c.peer, ahora);
        if (ahora - ult > 12000) { s.ultimoDe.delete(c.peer); c.close(); s.sala.salir(c.peer); }
      }
    }, 2000);
    return s;
  }

  /** Se une a la sala de otro jugador */
  static async conectarInvitado(codigo, idCompleto) {
    const s = new SocketP2P();
    s.modo = 'invitado';
    try { s.peer = await SocketP2P.abrirPeer(); } catch (e) { throw new Error(P2P.traducirError(e)); }
    s.id = s.peer.id;
    s.conn = await new Promise((ok, mal) => {
      const conn = s.peer.connect(idCompleto || P2P.PREFIJO + codigo, { reliable: true, serialization: 'json' });
      const t = setTimeout(() => mal(new Error('El anfitrión no responde. ¿Tiene el juego abierto?')), 12000);
      conn.on('open', () => { clearTimeout(t); ok(conn); });
      s.peer.on('error', (e) => { clearTimeout(t); s.peer.destroy(); mal(new Error(P2P.traducirError(e))); });
    });
    s.connected = true;
    s.ultimo = Date.now();
    s.latido = setInterval(() => {
      if (!s.connected) return;
      if (s.conn.open) s.conn.send({ t: '_latido' });
      if (Date.now() - s.ultimo > 6000) { s.connected = false; try { s.conn.close(); } catch (e) { /* nada */ } s.disparar('disconnect'); }
    }, 1000);
    s.conn.on('data', (m) => {
      if (!m || !m.t) return;
      s.ultimo = Date.now();
      if (m.t === '_latido') return;
      if (m.t === '_ack') { const f = s.pendientes[m.a]; delete s.pendientes[m.a]; f && f(m.d); return; }
      s.disparar(m.t, m.d);
    });
    s.conn.on('close', () => { if (!s.connected) return; s.connected = false; s.disparar('disconnect'); });
    return s;
  }

  static abrirPeer(id) {
    return new Promise((ok, mal) => {
      if (!window.Peer) { mal(new Error('No se ha cargado PeerJS')); return; }
      const peer = id ? new window.Peer(id, P2P.opciones()) : new window.Peer(P2P.opciones());
      const t = setTimeout(() => { peer.destroy(); mal({ type: 'network' }); }, 10000);
      peer.on('open', () => { clearTimeout(t); ok(peer); });
      peer.on('error', (e) => { clearTimeout(t); peer.destroy(); mal(e); });
    });
  }

  emit(ev, d, ack) {
    if (this.modo === 'anfitrion') {
      if (ev === 'crear') {
        // El anfitrión entra en su propia sala; sus mensajes le llegan sin pasar por la red
        const r = this.sala.entrar(this.id, d, (e, x) => setTimeout(() => this.disparar(e, x), 0));
        ack && ack(r);
        return;
      }
      this.sala.manejar(this.id, ev, d, ack);
      return;
    }
    if (!this.conn || !this.conn.open) return;
    const a = ack ? ++this.n : 0;
    if (ack) this.pendientes[a] = ack;
    this.conn.send({ t: ev, d, a });
  }

  disconnect() {
    this.connected = false;
    clearInterval(this.latido);
    try {
      if (this.modo === 'anfitrion') for (const c of Object.values(this.peer.connections || {}).flat()) c.close();
      else if (this.conn) this.conn.close();
      this.peer.destroy();
    } catch (e) { /* nada */ }
  }
}
