/* =====================================================================
   PERFIL DE PERSONAJE + INVENTARIO (teclas C e I) · estilo Lost Ark
   Dos ventanas flotantes, una al lado de la otra, sin oscurecer el mundo:
   · Perfil de personaje: pestañas Equipo / Atributos / Títulos. En Equipo,
     ficha a la izquierda, huecos alrededor del personaje (se gira
     arrastrando) y a la derecha el nivel de objeto y los atributos.
   · Inventario: filtros con iconos, rejilla compacta, huecos bloqueados,
     barra inferior con ordenar/ampliar y el oro.
   Clic derecho: equipar / usar / desequipar al momento.
   Clic izquierdo: menú contextual con todas las acciones.
   ===================================================================== */
const FILTROS_INVENTARIO = [
  { id: 'todo', nombre: 'Todo', tipos: null, icono: 'bolsa' },
  { id: 'equipo', nombre: 'Equipo', tipos: TIPOS_EQUIPO, item: 'espada_hierro', icono: 'espada' },
  { id: 'consumible', nombre: 'Consumibles', tipos: ['consumible'], item: 'pocion', icono: 'gota' },
  { id: 'material', nombre: 'Materiales y misión', tipos: ['material', 'mision'], item: 'mineral_hierro', icono: 'pergamino' },
  { id: 'gema', nombre: 'Gemas', tipos: ['gema'], item: 'rubi', icono: 'estrella' }
];

const InventarioUI = {
  filtro: 'todo',
  filtroRareza: 'todas',
  seleccion: null,   // { uid, origen: 'mochila' | 'equipo' }
  pestanaPerfil: 'equipo',
  dirVista: 0,
  DIRS: ['abajo', 'izquierda', 'arriba', 'derecha'],

  /** op.perfil: 'equipo' | 'atributos' | 'titulos' */
  abrir(op = {}) {
    this.seleccion = null;
    this.pestanaPerfil = op.perfil || 'equipo';
    Ventana.abrir({ id: 'inventario', titulo: 'Inventario', modo: 'la', render: (c) => this.render(c), alCerrar: () => this.limpiarNuevos() });
  },

  /** Al cerrar, los objetos dejan de marcarse como «nuevos» */
  limpiarNuevos() { for (const it of Juego.datos.jugador.inventario) delete it.nuevo; HUD.refrescarAvisos && HUD.refrescarAvisos(); },

  filtrar(lista) {
    const f = FILTROS_INVENTARIO.find(x => x.id === this.filtro);
    return lista.filter(it => {
      const b = Items.base(it);
      if (f.tipos && !f.tipos.includes(b.tipo)) return false;
      if (this.filtroRareza !== 'todas' && (Items.apilable(it) || it.rareza !== this.filtroRareza)) return false;
      return true;
    });
  },

  /** ¿Este objeto mejora lo que llevas puesto? (flecha verde en la mochila) */
  esMejora(it, j) {
    if (!Items.esEquipo(it) || Items.motivoNoEquipar(it, j)) return false;
    const puesto = Inventario.equipadoComparable(it);
    if (!puesto) return true;
    return this.poder(Items.stats(it)) > this.poder(Items.stats(puesto));
  },

  /** Nivel de objeto de una pieza (nivel base, mejoras y rareza) */
  nivelObjeto(it) { return (Items.base(it).nivel || 1) * 10 + (it.mejora || 0) * 5 + Items.indiceRareza(it.rareza) * 4; },

  /** Nivel medio del equipo puesto, al estilo de los MMO (los huecos vacíos cuentan 0) */
  nivelEquipo(j) {
    const suma = HUECOS_EQUIPO.reduce((a, h) => a + (j.equipo[h.id] ? this.nivelObjeto(j.equipo[h.id]) : 0), 0);
    const n = suma / HUECOS_EQUIPO.length;
    j.nivelObjetoMax = Math.max(j.nivelObjetoMax || 0, n);
    return n;
  },

  icono(f) { return f.item && Atlas.existe('item_' + f.item) ? Atlas.url('item_' + f.item) : Pixel.iconosURL[f.icono]; },

  /* ------------------------- Ventanas ------------------------- */
  render(cuerpo) {
    const pestanas = [['equipo', 'Equipo'], ['atributos', 'Atributos'], ['titulos', 'Títulos']];
    cuerpo.innerHTML = `
      <div class="la-ventanas">
        <section class="la-ventana la-perfil">
          <header class="la-cab"><span>Perfil de personaje</span><button class="la-x" data-accion="cerrar" title="Cerrar (Esc)">✕</button></header>
          <nav class="la-pestanas">${pestanas.map(([id, n]) => `<button class="${id === this.pestanaPerfil ? 'activa' : ''}" data-accion="perfil" data-valor="${id}">${n}</button>`).join('')}</nav>
          <div class="la-perfil-cuerpo" id="la-perfil-cuerpo"></div>
        </section>
        <section class="la-ventana la-inv">
          <header class="la-cab"><span>Inventario</span><button class="la-x" data-accion="cerrar" title="Cerrar (Esc)">✕</button></header>
          ${this.htmlMochila()}
        </section>
      </div>`;
    const perfil = cuerpo.querySelector('#la-perfil-cuerpo');
    if (this.pestanaPerfil === 'equipo') this.renderEquipo(perfil);
    else if (this.pestanaPerfil === 'atributos') PersonajeUI.renderStats(perfil);
    else PersonajeUI.renderTitulos(perfil);
    this.conectar(cuerpo);
  },

  /* ---------- Pestaña Equipo ---------- */
  renderEquipo(caja) {
    const d = Juego.datos, j = d.jugador, t = Stats.total(j);
    const sel = this.objetoSeleccionado();
    const rango = RANGOS.find(r => r.letra === j.rango) || RANGOS[0];
    const porId = Object.fromEntries(HUECOS_EQUIPO.map(h => [h.id, h]));
    const hueco = (id) => {
      const h = porId[id], it = j.equipo[id];
      return `<div class="la-hueco" title="${h.nombre}">${UI.slot(it, { iconoVacio: h.icono, seleccionado: sel && it && sel.uid === it.uid, attrs: `data-equipo="${id}"`, tipOp: { sinComparar: true } })}</div>`;
    };
    const masc = Mascotas.activa ? Mascotas.activa() : null;
    const datosMasc = masc ? MASCOTAS[masc] : null;
    const huecoMascota = `<div class="la-hueco" title="Mascota">${masc && Atlas.existe('item_' + datosMasc.huevo)
      ? `<div class="slot r-raro" data-accion="mascotas"><img src="${Atlas.url('item_' + datosMasc.huevo)}" alt=""><span class="cant">${(Mascotas.datos().tiene[masc] || {}).nivel || 1}</span></div>`
      : `<div class="slot vacio" data-accion="mascotas"><img class="fantasma" src="${Pixel.iconosURL.huella}" alt=""></div>`}</div>`;
    const nivelObj = this.nivelEquipo(j);
    const fila = (etq, valor, vacio) => `<li class="${vacio ? 'vacio' : ''}"><i></i><span>${etq}</span><b>${valor}</b></li>`;
    const stat = (etq, v) => `<div class="la-stat"><span>${etq}</span><b>${v}</b></div>`;
    const sets = Stats.setsActivos(j);
    caja.innerHTML = `
      <div class="la-eq">
        <aside class="la-eq-info">
          <div class="la-emblema"><div class="la-rombo"><img src="${Pixel.iconosURL[CLASES[j.clase].icono]}" alt=""></div></div>
          <div class="la-clase">${CLASES[j.clase].nombre}</div>
          <div class="la-nombre">${UI.esc(j.nombre)}</div>
          <div class="la-nv">Nv.<b>${j.nivel}</b><span>${nivelObj.toFixed(2)}</span></div>
          <ul class="la-filas">
            ${fila('Título', '«' + UI.esc(j.titulo) + '»')}
            ${fila('Rango', j.rango + ' · ' + rango.nombre)}
            ${fila('Gremio', d.puntosGremio + ' puntos')}
            ${fila('Mascota', datosMasc ? datosMasc.nombre : '(Sin mascota)', !datosMasc)}
            ${fila('Récord', 'Piso ' + d.records.pisoMaximo)}
            ${fila('Atributos libres', j.puntosAtributo, !j.puntosAtributo)}
          </ul>
        </aside>
        <div class="la-eq-centro">
          <div class="la-eq-col">${['casco', 'armadura', 'guantes', 'botas', 'arma'].map(hueco).join('')}</div>
          <div class="la-modelo" title="Arrastra para girar">
            <canvas id="inv-vista" width="34" height="42"></canvas>
            <div class="la-giro"><button data-accion="girar" data-valor="-1">◀</button><button data-accion="girar" data-valor="1">▶</button></div>
          </div>
          <div class="la-eq-col der">${['amuleto', 'anillo'].map(hueco).join('')}${huecoMascota}</div>
        </div>
        <aside class="la-eq-stats">
          <div class="la-nivel-obj">
            <small>Nivel de objeto equipado</small>
            <div class="la-nivel-banda"><i class="la-gema"></i><b>${nivelObj.toFixed(2)}</b></div>
            <small class="la-conseguido">Nivel conseguido <b>${(j.nivelObjetoMax || 0).toFixed(2)}</b></small>
          </div>
          <h5>Atributos básicos</h5>
          ${stat('Poder de ataque', t.ataque)}${stat('PS máximos', t.vida)}${stat('Maná máximo', t.mana)}
          <h5>Atributos de combate</h5>
          ${stat('Crítico', t.critico + '%')}${stat('Defensa', t.defensa)}${stat('Velocidad', t.velocidad)}${stat('Poder de combate', this.poder(t))}
          ${sets.length ? `<h5>Sets</h5>${sets.map(s => `<div class="la-stat ${s.activos.length ? 'activo' : ''}"><span>${s.nombre}</span><b>${s.piezas}</b></div>`).join('')}` : ''}
          <button class="la-boton" data-accion="perfil" data-valor="atributos">Detalles</button>
        </aside>
      </div>`;
    this.dibujarMuneco(caja.querySelector('#inv-vista'), j);
  },

  /* ---------- Mochila ---------- */
  htmlMochila() {
    const j = Juego.datos.jugador;
    const sel = this.objetoSeleccionado();
    const items = this.filtrar(j.inventario);
    let rejilla = items.map(it => UI.slot(it, { seleccionado: sel && sel.uid === it.uid, mejora: this.esMejora(it, j), nuevo: it.nuevo })).join('');
    if (this.filtro === 'todo' && this.filtroRareza === 'todas') {
      rejilla += '<div class="slot vacio"></div>'.repeat(Math.max(0, j.capacidad - j.inventario.length));
      const bloqueados = Math.min(5, CAPACIDAD_MAXIMA - j.capacidad);
      if (bloqueados > 0) rejilla += `<div class="slot vacio bloqueado" data-accion="ampliar" title="Ampliar +5 huecos · ${PRECIO_AMPLIAR(j.capacidad)} oro">🔒</div>`.repeat(bloqueados);
    }
    return `
      <div class="la-inv-filtros">
        ${FILTROS_INVENTARIO.map(f => `<button class="${f.id === this.filtro ? 'activo' : ''}" data-accion="filtro" data-valor="${f.id}" title="${f.nombre}"><img src="${this.icono(f)}" alt=""></button>`).join('')}
        <span class="la-cap"><b>${j.inventario.length}</b>/${j.capacidad}</span>
      </div>
      <div class="la-inv-rejilla desplazable">${rejilla || '<p class="vacio-texto">No hay objetos con este filtro.</p>'}</div>
      <div class="la-inv-pie">
        <button class="la-icono-boton" data-accion="ordenar" title="Ordenar">⇅</button>
        <button class="la-icono-boton" data-accion="ampliar" title="Ampliar +5 huecos · ${PRECIO_AMPLIAR(j.capacidad)} oro" ${j.capacidad >= CAPACIDAD_MAXIMA ? 'disabled' : ''}>＋</button>
        <select id="inv-rareza" class="la-selector" title="Filtrar por rareza">
          <option value="todas">Todas</option>
          ${RAREZAS.map(r => `<option value="${r.id}" ${this.filtroRareza === r.id ? 'selected' : ''}>${r.nombre}</option>`).join('')}
        </select>
        <span class="la-oro"><img src="${Pixel.iconosURL.moneda}" alt=""><b>${j.oro.toLocaleString('es-ES')}</b></span>
      </div>
      ${sel ? this.htmlMenu(sel) : ''}`;
  },

  /** Menú contextual del objeto seleccionado */
  htmlMenu(it) {
    const b = Items.base(it);
    const equipado = this.seleccion.origen === 'equipo';
    const r = Items.apilable(it) ? 'comun' : it.rareza;
    const op = [];
    if (equipado) op.push(['desequipar', 'Desequipar']);
    else if (Items.esEquipo(it)) {
      const motivo = Items.motivoNoEquipar(it, Juego.datos.jugador);
      op.push(['equipar', motivo ? 'Equipar · ' + motivo : 'Equipar', !!motivo]);
    }
    if (b.tipo === 'consumible' && !equipado) op.push(['usar', 'Usar']);
    if (!equipado && b.tipo !== 'mision') {
      op.push(['vender', 'Vender · ' + Items.precioVenta(it) * (it.cantidad || 1) + ' oro', it.bloqueado]);
      op.push(['tirar', 'Tirar', it.bloqueado, 'peligro']);
    }
    if (!Items.apilable(it)) op.push(['bloquear', it.bloqueado ? 'Desbloquear' : 'Bloquear']);
    return `<div class="la-ctx" id="la-ctx">
      <div class="la-ctx-nombre r-texto-${r}">${UI.esc(Items.nombre(it))}</div>
      ${op.map(([a, t, off, c]) => `<button class="${c || ''}" data-accion="${a}" ${off ? 'disabled' : ''}>${t}</button>`).join('')}
    </div>`;
  },

  /* ---------- Eventos ---------- */
  conectar(cuerpo) {
    const j = Juego.datos.jugador;
    const rar = cuerpo.querySelector('#inv-rareza');
    if (rar) rar.onchange = (e) => { this.filtroRareza = e.target.value; Ventana.refrescar(); };
    const accionRapida = (it, origen) => {
      if (!it) return;
      if (origen === 'equipo') Inventario.desequipar(Items.base(it).tipo);
      else if (Items.esEquipo(it)) Inventario.equipar(it.uid);
      else if (Items.base(it).tipo === 'consumible') Inventario.usar(it.uid);
      else return;
      this.seleccion = null; Ventana.refrescar();
    };
    cuerpo.querySelectorAll('.la-inv-rejilla .slot[data-uid]').forEach(el => {
      el.onclick = (e) => { e.stopPropagation(); this.seleccionar(el.dataset.uid, 'mochila'); };
      el.ondblclick = () => accionRapida(Inventario.buscar(el.dataset.uid), 'mochila');
      el.oncontextmenu = (e) => { e.preventDefault(); accionRapida(Inventario.buscar(el.dataset.uid), 'mochila'); };
    });
    cuerpo.querySelectorAll('[data-equipo]').forEach(el => {
      const it = () => j.equipo[el.dataset.equipo];
      el.onclick = (e) => { e.stopPropagation(); if (it()) this.seleccionar(it().uid, 'equipo'); };
      el.oncontextmenu = (e) => { e.preventDefault(); accionRapida(it(), 'equipo'); };
    });
    // Arrastrar sobre el personaje para girarlo
    const lienzo = cuerpo.querySelector('#inv-vista');
    if (lienzo) {
      let x0 = null;
      lienzo.onpointerdown = (e) => { x0 = e.clientX; lienzo.setPointerCapture(e.pointerId); };
      lienzo.onpointermove = (e) => {
        if (x0 === null) return;
        if (Math.abs(e.clientX - x0) > 36) { this.dirVista = (this.dirVista + (e.clientX > x0 ? 1 : -1) + 4) % 4; x0 = e.clientX; this.dibujarMuneco(lienzo, j); }
      };
      lienzo.onpointerup = () => { x0 = null; };
    }
    // Colocar el menú contextual junto al objeto
    const ctx = cuerpo.querySelector('#la-ctx'), marcado = cuerpo.querySelector('.slot.seleccionado');
    if (ctx && marcado) {
      const base = ctx.offsetParent.getBoundingClientRect(), r = marcado.getBoundingClientRect();
      let x = r.right - base.left + 4, y = r.top - base.top;
      if (r.right + ctx.offsetWidth + 8 > window.innerWidth) x = r.left - base.left - ctx.offsetWidth - 4;
      ctx.style.left = x + 'px'; ctx.style.top = Math.max(0, Math.min(y, window.innerHeight - base.top - ctx.offsetHeight - 8)) + 'px';
    }
    // Clic fuera: se cierra el menú contextual
    cuerpo.querySelector('.la-ventanas').onclick = (e) => {
      if (this.seleccion && !e.target.closest('.slot, .la-ctx')) { this.seleccion = null; Ventana.refrescar(); }
    };
    const sel = this.objetoSeleccionado();
    UI.acciones(cuerpo, {
      cerrar: () => Ventana.cerrar(),
      perfil: (v) => { this.pestanaPerfil = v; this.seleccion = null; Audio.sonido('click'); Ventana.refrescar(); },
      filtro: (v) => { this.filtro = v; Ventana.refrescar(); },
      girar: (v) => { this.dirVista = (this.dirVista + Number(v) + 4) % 4; this.dibujarMuneco(cuerpo.querySelector('#inv-vista'), j); },
      mascotas: () => MascotasUI.abrir(),
      ordenar: () => { Inventario.ordenar(); Ventana.refrescar(); },
      ampliar: () => { Inventario.ampliar(); Ventana.refrescar(); },
      equipar: () => { Inventario.equipar(sel.uid); this.seleccion = null; Ventana.refrescar(); },
      desequipar: () => { Inventario.desequipar(Items.base(sel).tipo); this.seleccion = null; Ventana.refrescar(); },
      usar: () => { Inventario.usar(sel.uid); if (!Inventario.buscar(sel.uid)) this.seleccion = null; Ventana.refrescar(); },
      vender: () => this.vender(sel),
      tirar: () => this.tirar(sel),
      bloquear: () => { Inventario.alternarBloqueo(sel.uid); this.seleccion = null; Ventana.refrescar(); }
    });
  },

  /** Personaje sobre un círculo de runas (vista del perfil) */
  dibujarMuneco(lienzo, j) {
    if (!lienzo) return;
    const ctx = lienzo.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    const cx = 17, cy = 38;
    // círculo de runas en el suelo (elipse isométrica)
    ctx.fillStyle = 'rgba(90, 169, 255, 0.10)';
    ctx.beginPath(); ctx.ellipse(cx, cy, 15, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140, 200, 255, 0.75)';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillRect(Math.round(cx + Math.cos(a) * 14 - 0.5), Math.round(cy + Math.sin(a) * 3.3 - 0.5), 1, 1); }
    Pixel.sombra(ctx, cx, cy, 7, 2);
    const sprite = Sprites.obtener(j.apariencia, { dir: this.DIRS[this.dirVista], fotograma: 0, clase: j.clase, equipo: Sprites.equipoDe(j) });
    // los pies del sprite tocan el centro del círculo
    ctx.drawImage(sprite, Math.round(cx - sprite.width / 2), cy + 1 - sprite.height);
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
