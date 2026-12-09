/* =====================================================================
   BUZÓN
   Juego.datos.correo: lista de cartas { uid, remitente, asunto, texto,
   adjuntos: { oro, objetos: [[id, cant, rareza]], instancias: [...] },
   fecha, leida, reclamada }
   ===================================================================== */
const Correo = {
  lista() { return Juego.datos.correo; },
  noLeidas() { return Juego.datos ? Juego.datos.correo.filter(c => !c.leida).length : 0; },
  conAdjuntos(c) { const a = c.adjuntos || {}; return !!(a.oro || (a.objetos && a.objetos.length) || (a.instancias && a.instancias.length)); },

  /** Envía una carta (objeto con remitente, asunto, texto, adjuntos) */
  enviar(carta, op = {}) {
    const vars = Juego.valoresTexto();
    const nueva = {
      uid: Items.uid(),
      remitente: Util.rellenarTexto(carta.remitente, { ...vars, ...op.vars }),
      asunto: Util.rellenarTexto(carta.asunto, { ...vars, ...op.vars }),
      texto: Util.rellenarTexto(carta.texto, { ...vars, ...op.vars }),
      adjuntos: Util.copiaProfunda(carta.adjuntos || {}),
      fecha: Date.now(), leida: false, reclamada: false
    };
    Juego.datos.correo.unshift(nueva);
    if (Juego.datos.correo.length > 60) Juego.datos.correo.length = 60;
    if (!op.silencioso) { Notificaciones.mostrar('✉ Nueva carta: ' + nueva.asunto, 'info'); Audio.sonido('carta'); }
    HUD.refrescarAvisos();
    return nueva;
  },

  /** Envía una plantilla de datos/comercio.js (CARTAS). Las 'unica' solo una vez. */
  enviarPlantilla(id, op = {}) {
    const p = CARTAS[id];
    if (!p) return null;
    const enviadas = Juego.datos.cartasEnviadas;
    if (p.unica && enviadas[id]) return null;
    enviadas[id] = true;
    const carta = { ...p, adjuntos: op.adjuntos || p.adjuntos };
    return this.enviar(carta, op);
  },

  leer(uid) {
    const c = this.lista().find(x => x.uid === uid);
    if (c && !c.leida) { c.leida = true; HUD.refrescarAvisos(); }
    return c;
  },

  reclamar(uid) {
    const c = this.lista().find(x => x.uid === uid);
    if (!c || c.reclamada) return false;
    const a = c.adjuntos || {};
    const objetos = (a.objetos || []).map(([id, n, rareza]) => Items.crear(id, { cantidad: n, rareza: rareza || (Items.apilable(id) ? undefined : 'comun') }));
    const todos = [...objetos, ...(a.instancias || [])];
    // Comprobar espacio (los apilables que ya tienes no ocupan hueco nuevo)
    const necesarios = todos.filter(it => !(Items.apilable(it) && Inventario.lista().some(i => i.base === it.base))).length;
    if (necesarios > Inventario.huecosLibres()) {
      Notificaciones.mostrar('Necesitas ' + necesarios + ' huecos libres en el inventario', 'aviso');
      Audio.sonido('error');
      return false;
    }
    if (a.oro) Inventario.sumarOro(a.oro);
    for (const it of todos) Inventario.agregar(it, 1, { alBuzon: false });
    c.reclamada = true;
    c.leida = true;
    Juego.guardar(true);
    return true;
  },

  borrar(uid) {
    const c = this.lista().find(x => x.uid === uid);
    if (!c) return;
    if (this.conAdjuntos(c) && !c.reclamada) { Notificaciones.mostrar('Reclama los adjuntos antes de borrarla', 'aviso'); return; }
    Juego.datos.correo = this.lista().filter(x => x.uid !== uid);
  },

  reclamarTodo() {
    let n = 0;
    for (const c of [...this.lista()]) if (this.conAdjuntos(c) && !c.reclamada && this.reclamar(c.uid)) n++;
    if (!n) Notificaciones.mostrar('No hay nada que reclamar', 'info');
  },

  /** Recompensa diaria por iniciar sesión (una vez por día real) */
  comprobarDiaria() {
    const hoy = Util.fechaHoy();
    if (Juego.datos.ultimaDiaria === hoy) return;
    Juego.datos.ultimaDiaria = hoy;
    this.enviarPlantilla('diaria');
  },

  /** Cartas de lore que se desbloquean al llegar a ciertos pisos */
  comprobarLore(piso) {
    for (const [id, p] of Object.entries(CARTAS)) {
      if (p.condicion && p.condicion.piso && piso >= p.condicion.piso) this.enviarPlantilla(id);
    }
  }
};
