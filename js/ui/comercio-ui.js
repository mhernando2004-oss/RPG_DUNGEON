/* =====================================================================
   TIENDAS (mercader y alquimista) Y BANCO / ALMACÉN
   ===================================================================== */
const TiendaUI = {
  tienda: null,
  seleccion: null,

  abrir(id) {
    this.tienda = TIENDAS[id];
    this.seleccion = null;
    Ventana.abrir({
      id: 'tienda', titulo: this.tienda.nombre,
      pestanas: [{ id: 'comprar', nombre: 'Comprar' }, { id: 'vender', nombre: 'Vender' }],
      render: (c, v) => v.pestana === 'comprar' ? this.renderComprar(c) : this.renderVender(c)
    });
  },

  /** Objetos disponibles según tu récord en la Torre */
  stock() {
    const record = Juego.datos.records.pisoMaximo;
    return this.tienda.stock.filter(s => (s.piso || 0) <= record);
  },

  renderComprar(cuerpo) {
    const j = Juego.datos.jugador;
    const filas = this.stock().map(s => {
      const b = CATALOGO[s.id];
      const precio = Items.precioCompra(s.id, s.rareza);
      const muestra = Items.crear(s.id, { rareza: s.rareza || 'comun' });
      muestra.bonus = {};
      const tip = UI.tip(muestra, { precioCompra: precio });
      const puede = j.oro >= precio;
      const nivelOk = !b.nivel || b.nivel <= j.nivel;
      const apilable = Items.apilable(s.id);
      return `<div class="fila-tienda" data-tip="${tip}">
        <img class="icono-fila" src="${Items.icono(s.id)}">
        <div class="fila-info"><b class="r-texto-comun">${UI.esc(b.nombre)}</b><small>${NOMBRES_TIPO[b.tipo]}${b.nivel ? ' · Nv ' + b.nivel : ''}${b.clases ? ' · ' + b.clases.map(c => CLASES[c].nombre).join('/') : ''}${apilable ? ' · tienes ' + Inventario.contar(s.id) : ''}</small></div>
        <span class="precio ${puede ? '' : 'falta'}">${precio} oro</span>
        <span class="fila-botones">
          <button class="boton boton-mini" data-accion="comprar" data-valor="${s.id}|1" ${puede ? '' : 'disabled'}>Comprar</button>
          ${apilable ? `<button class="boton boton-mini" data-accion="comprar" data-valor="${s.id}|5" ${j.oro >= precio * 5 ? '' : 'disabled'}>×5</button>` : ''}
        </span>
        ${!nivelOk ? '<span class="aviso-nivel">Nv ' + b.nivel + '</span>' : ''}
      </div>`;
    }).join('');
    const proximos = this.tienda.stock.filter(s => (s.piso || 0) > Juego.datos.records.pisoMaximo).length;
    cuerpo.innerHTML = `
      <p class="saludo-tienda">«${UI.esc(this.tienda.saludo)}»</p>
      <div class="lista-tienda desplazable">${filas}</div>
      <div class="inv-pie"><span>Oro: <b>${j.oro}</b> · Mochila: <b>${j.inventario.length}/${j.capacidad}</b></span>
      ${proximos ? `<span class="pista">${proximos} artículos más al subir la Torre</span>` : ''}</div>`;
    UI.acciones(cuerpo, { comprar: (v) => this.comprar(...v.split('|')) });
  },

  comprar(id, n) {
    n = +n;
    const precio = Items.precioCompra(id) * n;
    if (!Inventario.cabe(id)) { Notificaciones.mostrar('No te cabe en la mochila', 'aviso'); return; }
    if (!Inventario.pagar(precio)) return;
    if (Items.apilable(id)) Inventario.agregar(id, n);
    else for (let i = 0; i < n; i++) Inventario.agregar(Items.crear(id, { rareza: 'comun' }));
    Audio.sonido('moneda');
    Eventos.emitir('objetoComprado', { id, cantidad: n });
    Ventana.refrescar();
  },

  renderVender(cuerpo) {
    const j = Juego.datos.jugador;
    const sel = this.seleccion && Inventario.buscar(this.seleccion);
    const vendibles = j.inventario.filter(i => Items.base(i).tipo !== 'mision');
    const comunes = j.inventario.filter(i => !Items.apilable(i) && i.rareza === 'comun' && !i.bloqueado);
    cuerpo.innerHTML = `
      <div class="rejilla-items desplazable">${vendibles.map(it => UI.slot(it, { seleccionado: sel && sel.uid === it.uid })).join('') || '<p class="vacio-texto">No tienes nada que vender.</p>'}</div>
      <div class="inv-pie"><span>Oro: <b>${j.oro}</b></span>
        <button class="boton boton-mini" data-accion="venderComunes" ${comunes.length ? '' : 'disabled'}>Vender equipo común (${comunes.length})</button></div>
      <div class="detalle">${sel ? `<div class="detalle-info">${UI.tooltip(sel)}</div><div class="detalle-botones">
        <button class="boton boton-dorado" data-accion="vender" ${sel.bloqueado ? 'disabled' : ''}>Vender ${sel.cantidad > 1 ? '1' : ''} (${Items.precioVenta(sel)} oro)</button>
        ${sel.cantidad > 1 ? `<button class="boton" data-accion="venderTodo">Vender todos (${Items.precioVenta(sel) * sel.cantidad} oro)</button>` : ''}
        ${sel.bloqueado ? '<span class="pista">🔒 Bloqueado</span>' : ''}</div>` : '<p class="vacio-texto">Selecciona un objeto. Los objetos bloqueados no se pueden vender.</p>'}</div>`;
    cuerpo.querySelectorAll('.slot[data-uid]').forEach(el => el.onclick = () => { this.seleccion = el.dataset.uid === this.seleccion ? null : el.dataset.uid; Ventana.refrescar(); });
    UI.acciones(cuerpo, {
      vender: () => { Inventario.vender(sel.uid, 1); if (!Inventario.buscar(sel.uid)) this.seleccion = null; Ventana.refrescar(); },
      venderTodo: () => { Inventario.vender(sel.uid); this.seleccion = null; Ventana.refrescar(); },
      venderComunes: async () => {
        const total = comunes.reduce((s, i) => s + Items.precioVenta(i), 0);
        if (!(await Modal.confirmar(`¿Vender ${comunes.length} piezas de equipo común por ${total} oro?`, 'Vender'))) return;
        for (const it of comunes) Inventario.vender(it.uid);
        this.seleccion = null; Ventana.refrescar();
      }
    });
  }
};

/* ------------------------------- BANCO ------------------------------- */
const BancoUI = {
  abrir() {
    Ventana.abrir({ id: 'banco', titulo: 'Banco y almacén de Don Ferrán', render: (c) => this.render(c) });
  },

  render(cuerpo) {
    const j = Juego.datos.jugador, alm = Juego.datos.almacen;
    cuerpo.innerHTML = `
      <p class="pista">Haz clic en un objeto para moverlo entre la mochila y el almacén. Lo guardado aquí está a salvo pase lo que pase en la Torre.</p>
      <div class="banco-columnas">
        <section><h4>Mochila ${j.inventario.length}/${j.capacidad}</h4>
          <div class="rejilla-items desplazable" data-lado="mochila">${j.inventario.map(it => UI.slot(it)).join('') || '<p class="vacio-texto">Vacía</p>'}</div></section>
        <section><h4>Almacén ${alm.items.length}/${alm.capacidad}</h4>
          <div class="rejilla-items" data-lado="almacen">${alm.items.map(it => UI.slot(it)).join('')}${'<div class="slot vacio"></div>'.repeat(Math.max(0, alm.capacidad - alm.items.length))}</div></section>
      </div>`;
    cuerpo.querySelectorAll('[data-lado] .slot[data-uid]').forEach(el => el.onclick = () => this.mover(el.dataset.uid, el.closest('[data-lado]').dataset.lado));
  },

  mover(uid, desde) {
    const j = Juego.datos.jugador, alm = Juego.datos.almacen;
    const origen = desde === 'mochila' ? j.inventario : alm.items;
    const destino = desde === 'mochila' ? alm.items : j.inventario;
    const cap = desde === 'mochila' ? alm.capacidad : j.capacidad;
    const it = origen.find(i => i.uid === uid);
    if (!it) return;
    const pila = Items.apilable(it) && destino.find(i => i.base === it.base);
    if (pila) pila.cantidad += it.cantidad;
    else if (destino.length >= cap) { Notificaciones.mostrar('No hay sitio', 'aviso'); return; }
    else destino.push(it);
    origen.splice(origen.indexOf(it), 1);
    Audio.sonido('click');
    Ventana.refrescar();
  }
};
