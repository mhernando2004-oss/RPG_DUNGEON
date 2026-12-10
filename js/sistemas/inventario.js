/* =====================================================================
   INVENTARIO Y EQUIPO
   Juego.datos.jugador.inventario: lista de instancias (máx. capacidad)
   Juego.datos.jugador.equipo: { arma, casco, armadura, ... }
   Los objetos apilables (consumibles, materiales, gemas) ocupan 1 hueco.
   Si el inventario está lleno, lo que recibes se manda al buzón.
   ===================================================================== */
const ORDEN_TIPOS = ['arma', 'casco', 'armadura', 'guantes', 'botas', 'anillo', 'amuleto', 'consumible', 'gema', 'material', 'mision'];

const Inventario = {
  get j() { return Juego.datos.jugador; },
  lista() { return this.j.inventario; },
  huecosLibres() { return this.j.capacidad - this.j.inventario.length; },
  buscar(uid) { return this.j.inventario.find(i => i.uid === uid); },
  contar(id) { return this.j.inventario.filter(i => i.base === id).reduce((n, i) => n + (i.cantidad || 1), 0); },

  /** ¿Cabe este objeto? (los apilables caben si ya hay una pila) */
  cabe(id) {
    if (Items.apilable(id) && this.j.inventario.some(i => i.base === id)) return true;
    return this.huecosLibres() > 0;
  },

  /**
   * Añade un objeto (id o instancia). Devuelve true si entró en el inventario.
   * op.silencioso: sin notificación · op.alBuzon: si no cabe, al buzón (por defecto sí)
   */
  agregar(objeto, cantidad = 1, op = {}) {
    const item = typeof objeto === 'string' ? Items.crear(objeto, { cantidad, rareza: op.rareza }) : objeto;
    if (!item) return false;
    const b = Items.base(item);
    let entro = false;
    if (Items.apilable(item)) {
      const pila = this.j.inventario.find(i => i.base === item.base);
      if (pila) { pila.cantidad += item.cantidad; entro = true; }
    }
    if (!entro && this.huecosLibres() > 0) { if (!Items.apilable(item) && !op.silencioso) item.nuevo = true; this.j.inventario.push(item); entro = true; }

    if (!entro) {
      if (op.alBuzon !== false) {
        Correo.enviar({ remitente: 'Sistema', asunto: 'Inventario lleno', texto: 'No te cabía en la mochila, así que te lo hemos guardado aquí.', adjuntos: { instancias: [item] } }, { silencioso: true });
        Notificaciones.mostrar('Inventario lleno: ' + b.nombre + ' enviado al buzón', 'aviso');
      }
      return false;
    }
    if (!op.silencioso) this.notificarObtenido(item);
    Eventos.emitir('objetoObtenido', { id: item.base, cantidad: item.cantidad || 1, rareza: item.rareza });
    HUD.refrescarAvisos();
    return true;
  },

  notificarObtenido(item) {
    const b = Items.base(item);
    const icono = Items.icono(item);
    if (Items.apilable(item)) { Notificaciones.mostrar(b.nombre + (item.cantidad > 1 ? ' ×' + item.cantidad : ''), 'info', { icono }); return; }
    const r = Items.rareza(item), i = Items.indiceRareza(r.id);
    if (i >= 3) { Notificaciones.mostrar(b.nombre + ' · ' + r.nombre, 'rareza-' + r.id, { icono }); Audio.sonido('raro'); }
    else Notificaciones.mostrar(b.nombre + (i >= 2 ? ' · ' + r.nombre : ''), 'rareza-' + r.id, { icono });
  },

  /** Quita una cantidad de un objeto apilable por id, o una instancia por uid */
  quitar(idOUid, cantidad = 1) {
    const inv = this.j.inventario;
    const porUid = inv.findIndex(i => i.uid === idOUid);
    if (porUid >= 0) {
      const it = inv[porUid];
      if (it.cantidad && it.cantidad > cantidad) it.cantidad -= cantidad; else inv.splice(porUid, 1);
      return true;
    }
    let restante = cantidad;
    for (let k = inv.length - 1; k >= 0 && restante > 0; k--) {
      if (inv[k].base !== idOUid) continue;
      const c = inv[k].cantidad || 1;
      if (c > restante) { inv[k].cantidad -= restante; restante = 0; }
      else { restante -= c; inv.splice(k, 1); }
    }
    return restante === 0;
  },

  tieneMateriales(lista) { return lista.every(([id, n]) => this.contar(id) >= n); },
  gastarMateriales(lista) { for (const [id, n] of lista) this.quitar(id, n); },

  /* ------------------------- Oro ------------------------- */
  sumarOro(n, notificar = true) {
    this.j.oro = Math.max(0, this.j.oro + n);
    if (n > 0) Juego.datos.estadisticas.oroGanado = (Juego.datos.estadisticas.oroGanado || 0) + n;
    if (notificar && n) Notificaciones.mostrar((n > 0 ? '+' : '') + n + ' oro', 'oro');
    if (n > 0) Audio.sonido('moneda');
    Eventos.emitir('oroCambiado', { oro: this.j.oro });
    HUD.actualizar();
  },

  pagar(n) {
    if (this.j.oro < n) { Notificaciones.mostrar('No tienes oro suficiente', 'aviso'); Audio.sonido('error'); return false; }
    this.sumarOro(-n, false);
    return true;
  },

  /* ------------------------- Equipo ------------------------- */
  equipar(uid) {
    const it = this.buscar(uid);
    if (!it) return false;
    const motivo = Items.motivoNoEquipar(it, this.j);
    if (motivo) { Notificaciones.mostrar(motivo, 'aviso'); Audio.sonido('error'); return false; }
    const hueco = Items.base(it).tipo;
    const anterior = this.j.equipo[hueco];
    const idx = this.j.inventario.indexOf(it);
    if (anterior) anterior.hueco = it.hueco;   // lo que te quitas ocupa la casilla de lo que te pones
    delete it.hueco;
    if (anterior) this.j.inventario.splice(idx, 1, anterior);
    else this.j.inventario.splice(idx, 1);
    this.j.equipo[hueco] = it;
    Stats.ajustar(this.j);
    Audio.sonido('equipar');
    Eventos.emitir('objetoEquipado', { id: it.base, rareza: it.rareza, mejora: it.mejora });
    HUD.actualizar();
    return true;
  },

  /** destino: casilla de la mochila donde dejarlo (opcional, si está libre) */
  desequipar(hueco, destino) {
    const it = this.j.equipo[hueco];
    if (!it) return false;
    if (this.huecosLibres() <= 0) { Notificaciones.mostrar('No tienes hueco en el inventario', 'aviso'); return false; }
    this.j.equipo[hueco] = null;
    it.hueco = Number.isInteger(destino) && !this.j.inventario.some(x => x.hueco === destino) ? destino : null;
    this.j.inventario.push(it);
    this.asignarHuecos();
    Stats.ajustar(this.j);
    Audio.sonido('equipar');
    HUD.actualizar();
    return true;
  },

  /** Objeto equipado en el mismo hueco (para comparar) */
  equipadoComparable(it) {
    const b = Items.base(it);
    return TIPOS_EQUIPO.includes(b.tipo) ? this.j.equipo[b.tipo] : null;
  },

  /* ------------------------- Acciones ------------------------- */
  vender(uid, cantidad) {
    const it = this.buscar(uid);
    if (!it) return false;
    if (it.bloqueado) { Notificaciones.mostrar('Está bloqueado: desbloquéalo para venderlo', 'aviso'); return false; }
    if (Items.base(it).tipo === 'mision') { Notificaciones.mostrar('No puedes vender objetos de misión', 'aviso'); return false; }
    const n = cantidad || it.cantidad || 1;
    const precio = Items.precioVenta(it) * n;
    this.quitar(uid, n);
    this.sumarOro(precio);
    Eventos.emitir('objetoVendido', { id: it.base });
    return true;
  },

  tirar(uid) {
    const it = this.buscar(uid);
    if (!it) return false;
    if (it.bloqueado) { Notificaciones.mostrar('Está bloqueado', 'aviso'); return false; }
    this.quitar(uid, it.cantidad || 1);
    Notificaciones.mostrar('Has tirado ' + Items.base(it).nombre, 'info');
    return true;
  },

  alternarBloqueo(uid) {
    const it = this.buscar(uid) || Object.values(this.j.equipo).find(e => e && e.uid === uid);
    if (it) it.bloqueado = !it.bloqueado;
  },

  ordenar() {
    this.j.inventario.sort((a, b) => {
      const ba = Items.base(a), bb = Items.base(b);
      return ORDEN_TIPOS.indexOf(ba.tipo) - ORDEN_TIPOS.indexOf(bb.tipo) ||
        Items.indiceRareza(b.rareza) - Items.indiceRareza(a.rareza) ||
        (bb.nivel || 0) - (ba.nivel || 0) || ba.nombre.localeCompare(bb.nombre);
    });
    this.j.inventario.forEach((it, i) => { it.hueco = i; });
  },

  /* ---------------------- Casillas de la mochila ----------------------
     Cada objeto guarda su casilla (it.hueco) para poder colocarlo donde
     quieras arrastrándolo. Los que no tienen casilla van a la primera libre. */
  asignarHuecos() {
    const usados = new Set();
    for (const it of this.j.inventario) {
      if (Number.isInteger(it.hueco) && it.hueco >= 0 && it.hueco < this.j.capacidad && !usados.has(it.hueco)) usados.add(it.hueco);
      else it.hueco = null;
    }
    let libre = 0;
    for (const it of this.j.inventario) if (it.hueco == null) { while (usados.has(libre)) libre++; it.hueco = libre; usados.add(libre); }
  },

  /** Mueve un objeto a otra casilla (si está ocupada, se intercambian) */
  moverA(uid, destino) {
    const it = this.buscar(uid);
    if (!it || !Number.isInteger(destino) || destino < 0 || destino >= this.j.capacidad) return false;
    const otro = this.j.inventario.find(x => x !== it && x.hueco === destino);
    if (otro) otro.hueco = it.hueco;
    it.hueco = destino;
    Audio.sonido('click');
    return true;
  },

  ampliar() {
    if (this.j.capacidad >= CAPACIDAD_MAXIMA) { Notificaciones.mostrar('La mochila ya no se puede ampliar más', 'aviso'); return false; }
    const precio = PRECIO_AMPLIAR(this.j.capacidad);
    if (!this.pagar(precio)) return false;
    this.j.capacidad += 5;
    Notificaciones.mostrar('Mochila ampliada: ' + this.j.capacidad + ' huecos', 'exito');
    return true;
  },

  /** Usa un consumible fuera de combate */
  usar(uid) {
    const it = this.buscar(uid);
    if (!it) return false;
    const b = Items.base(it), e = b.efecto || {};
    const t = Stats.total(this.j);
    if (e.dano) {
      // Bomba: se lanza hacia donde apuntas (solo en la Torre)
      if (!Torre.dentro()) { Notificaciones.mostrar('Solo se puede usar en la Torre', 'aviso'); return false; }
      this.quitar(uid, 1);
      if (Ventana.actual) Ventana.cerrar();
      const j = Mundo.jugador, p = Accion.puntoApuntado(j, 90);
      Accion.explosion(p.x, p.y, 30, { mult: 1.4 + Torre.piso * 0.05, estado: { id: e.estado, prob: 0.8, turnos: 2 }, nivel: 1 }, '#f08a24', true);
      return true;
    }
    if (e.mascota) {
      if (!Mascotas.desbloquear(e.mascota)) return false;
      this.quitar(uid, 1);
      HUD.actualizar();
      return true;
    }
    if (e.retorno) {
      if (!Torre.dentro()) { Notificaciones.mostrar('Solo funciona dentro de la Torre', 'aviso'); return false; }
      this.quitar(uid, 1);
      Ventana.cerrar();
      Torre.salir('retorno');
      return true;
    }
    let usado = false;
    if (e.curar && this.j.vida < t.vida) { this.j.vida = Math.min(t.vida, this.j.vida + e.curar); usado = true; }
    if (e.mana && this.j.mana < t.mana) { this.j.mana = Math.min(t.mana, this.j.mana + e.mana); usado = true; }
    if (e.buff) {
      this.j.buffs = this.j.buffs.filter(x => x.id !== e.buff.id);
      this.j.buffs.push({ ...e.buff, restante: e.buff.segundos });
      Accion.invalidar();
      Notificaciones.mostrar(e.buff.nombre + ' activo durante ' + Util.formatearDuracion(e.buff.segundos), 'exito');
      usado = true;
    }
    if (e.limpiar) { if (Mundo.jugador) { Mundo.jugador.estados = []; HUD.actualizarEstados(); } usado = true; }
    if (!usado) { Notificaciones.mostrar('Ahora no lo necesitas', 'info'); return false; }
    this.quitar(uid, 1);
    Audio.sonido('curar');
    HUD.actualizar();
    return true;
  }
};
