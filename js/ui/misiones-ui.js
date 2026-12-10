/* =====================================================================
   DIARIO DE MISIONES (J), TABLÓN DEL GREMIO, BESTIARIO Y LOGROS
   ===================================================================== */
/** Grupos del diario (como las regiones del diario de Lost Ark) */
const GRUPOS_MISION = [
  { tipo: 'principal', nombre: 'Prólogo · La Prueba de la Torre', etiqueta: 'Principal' },
  { tipo: 'secundaria', nombre: 'Encargos de los vecinos', etiqueta: 'Secundaria' },
  { tipo: 'tablon', nombre: 'Tablón del Gremio', etiqueta: 'Tablón' },
  { tipo: 'diaria', nombre: 'Misiones diarias', etiqueta: 'Diaria' }
];

/* =====================================================================
   DIARIO DE MISIONES (J) y TABLÓN · estilo Lost Ark
   Izquierda: buscador + grupos plegables con contador y misiones con
   emblema. Derecha: título, descripción, objetivos con barra,
   recompensas con iconos y botones (seguir, ver en el mapa...).
   ===================================================================== */
const MisionesUI = {
  pestana: 'curso',      // curso | guia | completadas | tablon
  busqueda: '',
  seleccion: null,
  plegados: new Set(),

  abrir(op = {}) {
    this.tablon = !!op.tablon;
    this.pestana = this.tablon ? 'tablon' : (this.pestana === 'tablon' ? 'curso' : this.pestana);
    this.busqueda = '';
    if (op.id) { this.seleccion = op.id; }
    Ventana.abrir({ id: this.tablon ? 'tablon' : 'misiones', titulo: this.tablon ? 'Tablón del Gremio' : 'Diario de misiones', modo: 'la', render: (c) => this.render(c) });
  },

  tipoDe(id) { return MISIONES[id] ? MISIONES[id].tipo : 'diaria'; },

  /** Misiones de la pestaña actual */
  ids() {
    const todas = [...Object.keys(MISIONES), ...(Misiones.m.diarias.ids || [])];
    const est = (id) => Misiones.estado(id);
    switch (this.pestana) {
      case 'curso': return todas.filter(id => ['activa', 'lista'].includes(est(id)));
      case 'guia': return Object.keys(MISIONES).filter(id => est(id) === 'disponible' && MISIONES[id].tipo !== 'tablon');
      case 'completadas': return todas.filter(id => Misiones.m.completadas[id] && (est(id) === 'completada' || MISIONES[id] && MISIONES[id].repetible || !MISIONES[id]));
      case 'tablon': return Object.keys(MISIONES).filter(id => MISIONES[id].tipo === 'tablon');
    }
    return [];
  },

  normalizar(t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); },

  /* ------------------------- Ventana ------------------------- */
  render(cuerpo) {
    const d = Juego.datos;
    const pest = this.tablon ? [['tablon', 'Encargos del tablón']] : [['curso', 'En curso'], ['guia', 'Guía'], ['completadas', 'Completadas']];
    const ids = this.ids();
    if (!this.seleccion || !ids.includes(this.seleccion)) this.seleccion = Misiones.seguida() && ids.includes(Misiones.seguida()) ? Misiones.seguida() : ids[0] || null;
    const diariasHechas = (d.misiones.diarias.ids || []).filter(id => d.misiones.completadas[id]).length;
    cuerpo.innerHTML = `
      <div class="la-ventanas">
        <section class="la-ventana la-diario">
          <header class="la-cab"><span>${this.tablon ? 'Tablón del Gremio' : 'Diario de misiones'}</span><button class="la-x" data-accion="cerrar" title="Cerrar (Esc)">✕</button></header>
          <nav class="la-pestanas">${pest.map(([id, n]) => `<button class="${id === this.pestana ? 'activa' : ''}" data-accion="pestana" data-valor="${id}">${n}</button>`).join('')}</nav>
          <div class="qj-cuerpo">
            <div class="qj-izq">
              <div class="qj-buscador"><input id="qj-buscar" type="text" placeholder="Busca una misión por su nombre" value="${UI.esc(this.busqueda)}" autocomplete="off"><span>⌕</span></div>
              <div class="qj-lista desplazable" id="qj-lista"></div>
            </div>
            <div class="qj-der" id="qj-detalle"></div>
          </div>
          <footer class="qj-pie">
            <span>Rango <b>${d.jugador.rango}</b> · ${d.puntosGremio} puntos de gremio</span>
            <span>Diarias de hoy <b>${diariasHechas}/${(d.misiones.diarias.ids || []).length}</b></span>
          </footer>
        </section>
      </div>`;
    this.pintarLista(cuerpo);
    this.pintarDetalle(cuerpo);
    const buscar = cuerpo.querySelector('#qj-buscar');
    buscar.oninput = () => { this.busqueda = buscar.value; this.pintarLista(cuerpo); };
    // (el juego ya ignora las teclas escritas en campos de texto) · Esc cierra el diario
    buscar.onkeydown = (e) => { if (e.key === 'Escape') { e.preventDefault(); Ventana.cerrar(); } };
    UI.acciones(cuerpo.querySelector('.la-cab'), { cerrar: () => Ventana.cerrar() });
    UI.acciones(cuerpo.querySelector('.la-pestanas'), { pestana: (v) => { this.pestana = v; this.seleccion = null; Ventana.refrescar(); } });
  },

  pintarLista(cuerpo) {
    const caja = cuerpo.querySelector('#qj-lista');
    const q = this.normalizar(this.busqueda.trim());
    let ids = this.ids();
    if (q) ids = ids.filter(id => this.normalizar(Misiones.def(id).nombre).includes(q));
    const orden = { lista: 0, activa: 1, disponible: 2, completada: 3, bloqueada: 4 };
    const grupos = this.tablon
      ? RANGOS.filter(r => ids.some(id => (MISIONES[id].requiere || {}).rango === r.letra)).map(r => ({ id: 'r' + r.letra, nombre: 'Rango ' + r.letra + ' · ' + r.nombre, ids: ids.filter(id => (MISIONES[id].requiere || {}).rango === r.letra) }))
      : GRUPOS_MISION.map(g => ({ id: g.tipo, nombre: g.nombre, ids: ids.filter(id => this.tipoDe(id) === g.tipo) })).filter(g => g.ids.length);
    const html = grupos.map(g => {
      const plegado = this.plegados.has(g.id) && !q;
      const lista = g.ids.sort((a, b) => orden[Misiones.estado(a)] - orden[Misiones.estado(b)]).map(id => this.htmlEntrada(id)).join('');
      return `<div class="qj-grupo ${plegado ? 'plegado' : ''}">
        <button class="qj-grupo-cab" data-grupo="${g.id}"><span>${UI.esc(g.nombre)}</span><small>${g.ids.length} ${g.ids.length === 1 ? 'misión' : 'misiones'}</small><i>${plegado ? '▼' : '▲'}</i></button>
        ${plegado ? '' : `<div class="qj-grupo-lista">${lista}</div>`}
      </div>`;
    }).join('');
    caja.innerHTML = html || `<p class="qj-vacio">${q ? 'Ninguna misión con ese nombre.' : this.pestana === 'curso' ? 'No tienes misiones en curso. Mira la pestaña Guía.' : this.pestana === 'guia' ? 'Nadie tiene encargos nuevos para ti ahora mismo. Sigue subiendo la Torre.' : 'Todavía no has completado ninguna misión.'}</p>`;
    caja.querySelectorAll('[data-grupo]').forEach(b => b.onclick = () => {
      const g = b.dataset.grupo;
      if (this.plegados.has(g)) this.plegados.delete(g); else this.plegados.add(g);
      Audio.sonido('click'); this.pintarLista(cuerpo);
    });
    caja.querySelectorAll('[data-mision]').forEach(b => b.onclick = () => {
      this.seleccion = b.dataset.mision; Audio.sonido('click');
      caja.querySelectorAll('.qj-entrada').forEach(x => x.classList.toggle('sel', x === b));
      this.pintarDetalle(cuerpo);
    });
  },

  htmlEntrada(id) {
    const def = Misiones.def(id), tipo = this.tipoDe(id), est = Misiones.estado(id);
    const g = GRUPOS_MISION.find(x => x.tipo === tipo);
    const signo = est === 'lista' ? '?' : est === 'disponible' ? '!' : est === 'bloqueada' ? '🔒' : '';
    const seguida = Misiones.m.seguida === id;
    return `<button class="qj-entrada tipo-${tipo} est-${est} ${id === this.seleccion ? 'sel' : ''}" data-mision="${id}">
      <i class="qj-emblema"><b>${signo}</b></i>
      <span class="qj-textos"><small>${g.etiqueta}${est === 'lista' ? ' · <em>Lista para entregar</em>' : ''}</small><span>${UI.esc(def.nombre)}</span></span>
      ${seguida ? '<i class="qj-seguida" title="Siguiendo">◆</i>' : ''}
    </button>`;
  },

  /* ------------------------- Detalle ------------------------- */
  pintarDetalle(cuerpo) {
    const caja = cuerpo.querySelector('#qj-detalle');
    const id = this.seleccion;
    if (!id) { caja.innerHTML = '<div class="qj-vacio grande">Elige una misión de la lista.</div>'; return; }
    const def = Misiones.def(id), tipo = this.tipoDe(id), est = Misiones.estado(id);
    const g = GRUPOS_MISION.find(x => x.tipo === tipo);
    const objetivos = def.objetivos.map((o, i) => {
      const v = Misiones.valorObjetivo(id, i), meta = Misiones.metaObjetivo(o);
      const hecho = est === 'completada' || v >= meta;
      const valor = est === 'completada' ? meta : Math.min(v, meta);
      return `<li class="${hecho ? 'hecho' : ''}"><i>${hecho ? '✔' : '◇'}</i><span>${UI.esc(o.texto)}</span>${meta > 1 ? `<b>${valor}/${meta}</b><div class="qj-barra"><i style="width:${valor / meta * 100}%"></i></div>` : ''}</li>`;
    }).join('');
    const r = def.recompensa || {};
    UI.tips = UI.tips || {};
    const objetos = (r.objetos || []).map(([o, n, rareza]) => {
      const it = Items.apilable(o) ? Items.crear(o, { cantidad: n || 1 }) : Items.crear(o, { rareza: rareza || 'comun' });
      return it ? UI.slot(it, { tipOp: { sinComparar: true } }) : '';
    }).join('');
    const chips = [
      r.oro ? `<span class="qj-chip oro"><img src="${Pixel.iconosURL.moneda}" alt="">${r.oro}</span>` : '',
      r.xp ? `<span class="qj-chip xp">EXP <b>${r.xp}</b></span>` : '',
      r.puntos ? `<span class="qj-chip gremio">Gremio <b>+${r.puntos}</b></span>` : ''
    ].join('');
    const npc = (nid) => NPCS.find(n => n.id === nid);
    const lugar = (nid) => { const n = npc(nid); return n && MAPAS[n.mapa] ? MAPAS[n.mapa].nombre : ''; };
    let info = '';
    if (est === 'disponible' && def.dador && def.dador !== 'tablon') info = `<div class="qj-info"><i>!</i>La ofrece <b>${UI.esc((npc(def.dador) || {}).nombre || def.dador)}</b> · ${UI.esc(lugar(def.dador))}</div>`;
    else if (est !== 'completada' && def.entregar) info = `<div class="qj-info ${est === 'lista' ? 'lista' : ''}"><i>${est === 'lista' ? '?' : '◆'}</i>Entregar a <b>${UI.esc(Misiones.nombreEntrega(def))}</b>${def.entregar !== 'tablon' ? ' · ' + UI.esc(lugar(def.entregar)) : ''}</div>`;
    const botones = [];
    if (this.tablon) {
      if (est === 'disponible') botones.push(['aceptar', 'Aceptar encargo', 'dorado']);
      if (est === 'lista') botones.push(['entregar', 'Entregar', 'dorado']);
      if (est === 'activa') botones.push(['abandonar', 'Abandonar']);
    }
    if (est === 'activa' || est === 'lista') {
      const seg = Misiones.m.seguida === id;
      botones.push(['seguir', seg ? '◆ Siguiendo' : 'Seguir', seg ? 'activo' : '']);
      if (!this.tablon && tipo !== 'principal' && tipo !== 'diaria') botones.push(['abandonar', 'Abandonar']);
    }
    if (est !== 'completada' && est !== 'bloqueada') botones.push(['mapa', 'Ver en el mapa']);
    const req = def.requiere || {};
    const bloqueo = est === 'bloqueada' ? `<div class="qj-info bloqueo"><i>🔒</i>Necesitas ${req.rango ? 'rango ' + req.rango : req.piso ? 'llegar al piso ' + req.piso : req.nivel ? 'nivel ' + req.nivel : 'completar otra misión antes'}</div>` : '';
    const veces = Misiones.m.completadas[id];
    caja.innerHTML = `
      <div class="qj-titulo">
        <small>${UI.esc(def.capitulo ? def.capitulo + ' · ' + g.etiqueta : g.etiqueta)}${veces && def.repetible ? ' · completada ×' + veces : ''}</small>
        <h3>${UI.esc(def.nombre)}</h3>
        <div class="qj-filete"><i></i><b>◆</b><i></i></div>
      </div>
      <div class="qj-secciones desplazable">
        <h5>Descripción</h5>
        <p class="qj-desc">${UI.esc(def.descripcion || 'Encargo del día. Se completa solo al cumplir el objetivo.')}</p>
        <h5>Objetivos</h5>
        <ul class="qj-objetivos">${objetivos}</ul>
        <h5>Recompensas</h5>
        <div class="qj-recompensas">${objetos}${chips}</div>
        ${bloqueo}${info}
      </div>
      <div class="qj-botones">${botones.map(([a, t, c]) => `<button class="la-boton-sec ${c || ''}" data-accion="${a}">${t}</button>`).join('')}</div>`;
    UI.acciones(caja, {
      seguir: () => { Misiones.m.seguida = id; HUD.actualizarSeguimiento(); Ventana.refrescar(); },
      abandonar: async () => {
        if (!(await Modal.confirmar('¿Abandonar «' + def.nombre + '»? Perderás el progreso.', 'Abandonar'))) return;
        Misiones.abandonar(id); Ventana.refrescar();
      },
      aceptar: () => { Misiones.aceptar(id); Ventana.refrescar(); },
      entregar: () => { Misiones.entregar(id); Ventana.refrescar(); },
      mapa: () => {
        if (est === 'activa' || est === 'lista') { Misiones.m.seguida = id; HUD.actualizarSeguimiento(); }
        MapaMundo.abrir(false, 'zona');
      }
    });
  }
};

const TablonUI = {
  abrir() { MisionesUI.abrir({ tablon: true }); }
};

const BestiarioUI = {
  seleccion: null,
  abrir() {
    Ventana.abrir({
      id: 'bestiario', titulo: 'Bestiario y logros',
      pestanas: [{ id: 'bestiario', nombre: 'Bestiario' }, { id: 'logros', nombre: 'Logros' }],
      render: (c, v) => v.pestana === 'bestiario' ? this.render(c) : this.renderLogros(c)
    });
  },

  render(cuerpo) {
    const lista = Object.keys(ENEMIGOS);
    const b = Juego.datos.bestiario;
    const conocidos = lista.filter(id => (b[id] || {}).visto).length;
    if (!this.seleccion) this.seleccion = lista.find(id => (b[id] || {}).visto) || null;
    const celdas = lista.map(id => {
      const e = b[id] || {};
      const img = e.visto ? Monstruos.url(id) : Monstruos.url(id, { silueta: '#2a3456' });
      return `<button class="celda-bestiario ${this.seleccion === id ? 'activa' : ''}" data-id="${id}"><img src="${img}"><span>${e.visto ? UI.esc(ENEMIGOS[id].nombre) : '???'}</span></button>`;
    }).join('');
    let detalle = '<p class="vacio-texto">Derrota enemigos en la Torre para registrarlos.</p>';
    const id = this.seleccion, e = id && b[id];
    if (e && e.visto) {
      const d = ENEMIGOS[id];
      const conoceBotin = e.derrotados >= 3;
      detalle = `<div class="bestia-cabecera"><img src="${Monstruos.url(id)}"><div><h4>${UI.esc(d.nombre)}${d.jefe ? ' <span class="r-texto-legendario">(Guardián)</span>' : ''}</h4>
        <small>Pisos ${d.pisos[0]}${d.pisos[1] !== d.pisos[0] ? '-' + d.pisos[1] : ''} · Derrotados: ${e.derrotados}</small></div></div>
        <p>${UI.esc(d.descripcion)}</p>
        <div class="tt-bloque">${['vida', 'ataque', 'defensa', 'velocidad'].map(k => `<div class="tt-stat"><span>${NOMBRES_STAT[k]}</span><b>${d.stats[k]}</b></div>`).join('')}</div>
        <small class="pista">Estadísticas en el piso ${d.sinEscalado ? d.pisos[0] : 1}; suben un 20% por piso.</small>
        <h4>Habilidades</h4><div>${(d.habilidades || []).map(h => `${h.nombre}${h.estado ? ' (' + ESTADOS[h.estado.id].nombre.toLowerCase() + ')' : ''}`).join(', ')}${d.especial ? ', ' + d.especial.nombre : ''}</div>
        <h4>Botín</h4><div class="costes">${conoceBotin ? d.botin.map(([o, p]) => `<span class="coste ok"><img src="${Items.icono(o)}">${CATALOGO[o].nombre} (${Math.round(p * 100)}%)</span>`).join('') : '<small>Derrota ' + (3 - e.derrotados) + ' más para conocer su botín.</small>'}</div>`;
    }
    cuerpo.innerHTML = `<div class="bestiario-columnas"><div class="rejilla-bestiario desplazable">${celdas}</div><div class="detalle-bestia">${detalle}</div></div>
      <div class="inv-pie"><span>Registrados: <b>${conocidos}/${lista.length}</b></span></div>`;
    cuerpo.querySelectorAll('.celda-bestiario').forEach(el => el.onclick = () => { this.seleccion = el.dataset.id; Ventana.refrescar(); });
  },

  renderLogros(cuerpo) {
    const d = Juego.datos;
    const hechos = LOGROS.filter(l => d.logros[l.id]).length;
    cuerpo.innerHTML = `<div class="lista-logros desplazable">${LOGROS.map(l => `<div class="logro ${d.logros[l.id] ? 'hecho' : ''}">
        <span class="trofeo">${d.logros[l.id] ? '🏆' : '🔒'}</span>
        <div><b>${UI.esc(l.nombre)}</b><br><small>${UI.esc(l.desc)}</small>${l.titulo ? `<br><small class="titulo-jugador">Título: «${UI.esc(l.titulo)}»</small>` : ''}</div></div>`).join('')}</div>
      <div class="inv-pie"><span>Logros: <b>${hechos}/${LOGROS.length}</b></span><button class="boton boton-mini" data-accion="titulos">Elegir título</button></div>`;
    UI.acciones(cuerpo, { titulos: () => PersonajeUI.abrir('titulos') });
  }
};
