/* =====================================================================
   VENTANA DE INVENTARIO Y EQUIPO (tecla I)
   Izquierda: personaje y huecos de equipo · Derecha: mochila con filtros
   Abajo: detalle del objeto seleccionado con sus acciones.
   ===================================================================== */
const FILTROS_INVENTARIO = [
  { id: 'todo', nombre: 'Todo', tipos: null },
  { id: 'equipo', nombre: 'Equipo', tipos: TIPOS_EQUIPO },
  { id: 'consumible', nombre: 'Consumibles', tipos: ['consumible'] },
  { id: 'material', nombre: 'Materiales', tipos: ['material', 'mision'] },
  { id: 'gema', nombre: 'Gemas', tipos: ['gema'] }
];

const InventarioUI = {
  filtro: 'todo',
  filtroRareza: 'todas',
  seleccion: null,   // { uid, origen: 'mochila' | 'equipo' }
  tiempo: 0,

  abrir() {
    this.seleccion = null;
    Ventana.abrir({ id: 'inventario', titulo: 'Inventario', render: (c) => this.render(c) });
  },

  filtrar(lista) {
    const f = FILTROS_INVENTARIO.find(x => x.id === this.filtro);
    return lista.filter(it => {
      const b = Items.base(it);
      if (f.tipos && !f.tipos.includes(b.tipo)) return false;
      if (this.filtroRareza !== 'todas' && (Items.apilable(it) || it.rareza !== this.filtroRareza)) return false;
      return true;
    });
  },

  render(cuerpo) {
    const j = Juego.datos.jugador;
    const t = Stats.total(j);
    const sel = this.objetoSeleccionado();
    const sets = Stats.setsActivos(j);

    // Muñeco: armadura a la izquierda, arma y accesorios a la derecha
    const hueco = (h) => `<div class="hueco-equipo" title="${h.nombre}">${UI.slot(j.equipo[h.id], { iconoVacio: h.icono, seleccionado: sel && sel.uid === (j.equipo[h.id] || {}).uid, attrs: `data-equipo="${h.id}"`, tipOp: { sinComparar: true } })}<span class="etq">${h.nombre}</span></div>`;
    const porId = Object.fromEntries(HUECOS_EQUIPO.map(h => [h.id, h]));
    const izquierda = ['casco', 'armadura', 'guantes', 'botas'].map(id => hueco(porId[id])).join('');
    const derecha = ['arma', 'anillo', 'amuleto'].map(id => hueco(porId[id])).join('');
    const items = this.filtrar(j.inventario);
    let rejilla = items.map(it => UI.slot(it, { seleccionado: sel && sel.uid === it.uid })).join('');
    const vacios = Math.max(0, j.capacidad - j.inventario.length);
    if (this.filtro === 'todo' && this.filtroRareza === 'todas') rejilla += '<div class="slot vacio"></div>'.repeat(vacios);

    cuerpo.innerHTML = `
      <div class="inv-columnas">
        <section class="inv-equipo">
          <div class="muneco">
            <div class="muneco-col">${izquierda}</div>
            <div class="muneco-centro">
              <div class="muneco-nombre">${UI.esc(j.nombre)}<small>${CLASES[j.clase].nombre} · Nv ${j.nivel}</small></div>
              <div class="inv-vista"><canvas id="inv-vista" width="40" height="44"></canvas></div>
              <div class="muneco-poder"><span>Poder</span><b>${this.poder(t)}</b></div>
            </div>
            <div class="muneco-col">${derecha}</div>
          </div>
          <div class="inv-resumen">
            ${STATS_CLAVES.map(k => `<div><span>${NOMBRES_STAT[k]}</span><b>${t[k]}${k === 'critico' ? '%' : ''}</b></div>`).join('')}
          </div>
          ${sets.length ? `<div class="inv-sets">${sets.map(s => `<div class="${s.activos.length ? 'activo' : ''}">${s.nombre}: ${s.piezas} piezas</div>`).join('')}</div>` : ''}
        </section>
        <section class="inv-mochila">
          <div class="inv-barra">
            <div class="filtros">${FILTROS_INVENTARIO.map(f => `<button class="filtro ${f.id === this.filtro ? 'activo' : ''}" data-accion="filtro" data-valor="${f.id}">${f.nombre}</button>`).join('')}</div>
            <select id="inv-rareza" class="selector">
              <option value="todas">Todas las rarezas</option>
              ${RAREZAS.map(r => `<option value="${r.id}" ${this.filtroRareza === r.id ? 'selected' : ''}>${r.nombre}</option>`).join('')}
            </select>
          </div>
          <div class="rejilla-items desplazable">${rejilla || '<p class="vacio-texto">No hay objetos con este filtro.</p>'}</div>
          <div class="inv-pie">
            <span>Mochila: <b>${j.inventario.length}/${j.capacidad}</b> · Oro: <b>${j.oro}</b></span>
            <span>
              <button class="boton boton-mini" data-accion="ordenar">Ordenar</button>
              <button class="boton boton-mini" data-accion="ampliar" ${j.capacidad >= CAPACIDAD_MAXIMA ? 'disabled' : ''}>Ampliar +5 (${PRECIO_AMPLIAR(j.capacidad)} oro)</button>
            </span>
          </div>
          <div class="detalle">${sel ? this.detalle(sel) : '<p class="vacio-texto">Selecciona un objeto para ver sus detalles.</p>'}</div>
        </section>
      </div>`;

    Creacion.dibujarVista(cuerpo.querySelector('#inv-vista'), j.apariencia, j.clase, 'abajo', 0, j);
    cuerpo.querySelector('#inv-rareza').onchange = (e) => { this.filtroRareza = e.target.value; Ventana.refrescar(); };
    cuerpo.querySelectorAll('.rejilla-items .slot[data-uid]').forEach(el => el.onclick = () => this.seleccionar(el.dataset.uid, 'mochila'));
    cuerpo.querySelectorAll('[data-equipo]').forEach(el => el.onclick = () => {
      const it = j.equipo[el.dataset.equipo];
      if (it) this.seleccionar(it.uid, 'equipo');
    });
    UI.acciones(cuerpo, {
      filtro: (v) => { this.filtro = v; Ventana.refrescar(); },
      ordenar: () => { Inventario.ordenar(); Ventana.refrescar(); },
      ampliar: () => { Inventario.ampliar(); Ventana.refrescar(); },
      equipar: () => { Inventario.equipar(sel.uid); this.seleccion = null; Ventana.refrescar(); },
      desequipar: () => { Inventario.desequipar(Items.base(sel).tipo); this.seleccion = null; Ventana.refrescar(); },
      usar: () => { Inventario.usar(sel.uid); if (!Inventario.buscar(sel.uid)) this.seleccion = null; Ventana.refrescar(); },
      vender: () => this.vender(sel),
      tirar: () => this.tirar(sel),
      bloquear: () => { Inventario.alternarBloqueo(sel.uid); Ventana.refrescar(); }
    });
  },

  /** Número resumen de lo fuerte que es el personaje (solo orientativo) */
  poder(t) { return Math.round(t.ataque * 4 + t.defensa * 3 + t.vida * 0.5 + t.mana * 0.2 + t.velocidad * 2 + t.critico * 3); },

  seleccionar(uid, origen) {
    this.seleccion = (this.seleccion && this.seleccion.uid === uid) ? null : { uid, origen };
    Audio.sonido('click');
    Ventana.refrescar();
  },

  objetoSeleccionado() {
    if (!this.seleccion) return null;
    const j = Juego.datos.jugador;
    if (this.seleccion.origen === 'equipo') return Object.values(j.equipo).find(e => e && e.uid === this.seleccion.uid) || null;
    return Inventario.buscar(this.seleccion.uid) || null;
  },

  detalle(it) {
    const b = Items.base(it);
    const equipado = this.seleccion.origen === 'equipo';
    const botones = [];
    if (equipado) botones.push('<button class="boton boton-dorado" data-accion="desequipar">Desequipar</button>');
    else if (Items.esEquipo(it)) botones.push('<button class="boton boton-dorado" data-accion="equipar">Equipar</button>');
    if (b.tipo === 'consumible' && !equipado) botones.push('<button class="boton boton-dorado" data-accion="usar">Usar</button>');
    if (!equipado && b.tipo !== 'mision') {
      botones.push(`<button class="boton" data-accion="vender" ${it.bloqueado ? 'disabled' : ''}>Vender (${Items.precioVenta(it) * (it.cantidad || 1)} oro)</button>`);
      botones.push(`<button class="boton boton-peligro" data-accion="tirar" ${it.bloqueado ? 'disabled' : ''}>Tirar</button>`);
    }
    if (!Items.apilable(it)) botones.push(`<button class="boton" data-accion="bloquear">${it.bloqueado ? 'Desbloquear' : 'Bloquear'}</button>`);
    return `<div class="detalle-info">${UI.tooltip(it)}</div><div class="detalle-botones">${botones.join('')}</div>`;
  },

  async vender(it) {
    const total = Items.precioVenta(it) * (it.cantidad || 1);
    const valioso = !Items.apilable(it) && Items.indiceRareza(it.rareza) >= 2;
    if (valioso && !(await Modal.confirmar('¿Vender ' + Items.nombre(it) + ' por ' + total + ' oro?', 'Vender'))) return;
    if (Inventario.vender(it.uid)) this.seleccion = null;
    Ventana.refrescar();
  },

  async tirar(it) {
    if (!(await Modal.confirmar('¿Tirar ' + Items.nombre(it) + (it.cantidad > 1 ? ' ×' + it.cantidad : '') + '? Se perderá para siempre.', 'Tirar'))) return;
    if (Inventario.tirar(it.uid)) this.seleccion = null;
    Ventana.refrescar();
  }
};
