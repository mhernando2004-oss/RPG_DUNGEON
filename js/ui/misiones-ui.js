/* =====================================================================
   DIARIO DE MISIONES (J), TABLÓN DEL GREMIO, BESTIARIO Y LOGROS
   ===================================================================== */
const MisionesUI = {
  abrir() {
    Ventana.abrir({
      id: 'misiones', titulo: 'Diario de misiones',
      pestanas: [{ id: 'principal', nombre: 'Principales' }, { id: 'secundaria', nombre: 'Secundarias' }, { id: 'tablon', nombre: 'Tablón' }, { id: 'diaria', nombre: 'Diarias' }],
      render: (c, v) => this.render(c, v.pestana)
    });
  },

  tarjeta(id, botones = '') {
    const def = Misiones.def(id);
    const estado = Misiones.estado(id);
    const objetivos = def.objetivos.map((o, i) => {
      const v = Misiones.valorObjetivo(id, i), meta = Misiones.metaObjetivo(o);
      const hecho = (estado === 'completada') || v >= meta;
      return `<li class="${hecho ? 'hecho' : ''}">${hecho ? '✔' : '○'} ${UI.esc(o.texto)}${meta > 1 ? ` <b>${Math.min(v, meta)}/${meta}</b>` : ''}</li>`;
    }).join('');
    const r = def.recompensa || {};
    const recompensa = [r.oro ? r.oro + ' oro' : '', r.xp ? r.xp + ' XP' : '', r.puntos ? r.puntos + ' pts. gremio' : '', ...(r.objetos || []).map(([o, n]) => CATALOGO[o].nombre + (n > 1 ? ' ×' + n : ''))].filter(Boolean).join(' · ');
    const etiquetas = { disponible: 'Disponible', activa: 'En curso', lista: '¡Lista para entregar!', completada: 'Completada', bloqueada: 'Bloqueada' };
    const seguida = Misiones.m.seguida === id;
    return `<div class="tarjeta-mision ${estado} ${seguida ? 'seguida' : ''}">
      <div class="tm-cabecera"><b>${UI.esc(def.nombre)}</b><span class="tm-estado">${etiquetas[estado]}</span></div>
      ${def.descripcion ? `<p>${UI.esc(def.descripcion)}</p>` : ''}
      <ul class="tm-objetivos">${objetivos}</ul>
      <div class="tm-recompensa">Recompensa: ${recompensa}</div>
      ${def.entregar && estado !== 'completada' ? `<div class="tm-entrega">Entregar a: ${UI.esc(Misiones.nombreEntrega(def))}</div>` : ''}
      <div class="detalle-botones">${botones}${(estado === 'activa' || estado === 'lista') ? `<button class="boton boton-mini ${seguida ? 'boton-dorado' : ''}" data-accion="seguir" data-valor="${id}">${seguida ? '◆ Siguiendo' : 'Seguir en el mapa'}</button>` : ''}</div>
    </div>`;
  },

  render(cuerpo, tipo) {
    let ids;
    if (tipo === 'diaria') ids = Misiones.m.diarias.ids || [];
    else ids = Object.keys(MISIONES).filter(id => MISIONES[id].tipo === tipo);
    const orden = { lista: 0, activa: 1, disponible: 2, completada: 3, bloqueada: 4 };
    ids = ids.filter(id => tipo === 'tablon' ? Misiones.estado(id) !== 'bloqueada' || true : Misiones.estado(id) !== 'bloqueada')
      .sort((a, b) => orden[Misiones.estado(a)] - orden[Misiones.estado(b)]);
    if (tipo === 'tablon') ids = ids.filter(id => ['activa', 'lista'].includes(Misiones.estado(id)));
    const pistas = {
      principal: 'Las misiones principales las da Mirella, en la recepción del gremio.',
      secundaria: 'Los vecinos del Claro con un «!» encima tienen encargos para ti.',
      tablon: 'Acepta misiones del tablón en la pared del gremio. Aquí ves las que tienes en curso.',
      diaria: 'Tres misiones nuevas cada día. Se completan solas.'
    };
    cuerpo.innerHTML = `<p class="pista">${pistas[tipo]}</p><div class="lista-misiones desplazable">${ids.map(id => this.tarjeta(id)).join('') || '<p class="vacio-texto">Nada por aquí todavía.</p>'}</div>
      <div class="inv-pie"><span>Rango <b>${Juego.datos.jugador.rango}</b> · ${Juego.datos.puntosGremio} puntos de gremio</span></div>`;
    UI.acciones(cuerpo, { seguir: (id) => { Misiones.m.seguida = id; HUD.actualizarSeguimiento(); Ventana.refrescar(); } });
  }
};

const TablonUI = {
  abrir() {
    Ventana.abrir({ id: 'tablon', titulo: 'Tablón de misiones', render: (c) => this.render(c) });
  },
  render(cuerpo) {
    const ids = Object.keys(MISIONES).filter(id => MISIONES[id].tipo === 'tablon');
    const visibles = ids.filter(id => Misiones.estado(id) !== 'bloqueada');
    const bloqueadas = ids.filter(id => Misiones.estado(id) === 'bloqueada');
    const tarjetas = visibles.map(id => {
      const e = Misiones.estado(id);
      let b = '';
      if (e === 'disponible') b = `<button class="boton boton-mini boton-dorado" data-accion="aceptar" data-valor="${id}">Aceptar</button>`;
      if (e === 'lista') b = `<button class="boton boton-mini boton-dorado" data-accion="entregar" data-valor="${id}">Entregar</button>`;
      if (e === 'activa') b = `<button class="boton boton-mini" data-accion="abandonar" data-valor="${id}">Abandonar</button>`;
      return MisionesUI.tarjeta(id, b);
    }).join('');
    const rangos = [...new Set(bloqueadas.map(id => MISIONES[id].requiere.rango))];
    cuerpo.innerHTML = `<p class="pista">Las misiones del tablón se pueden repetir. Dan oro, experiencia y puntos para subir de rango.</p>
      <div class="lista-misiones desplazable">${tarjetas}</div>
      <div class="inv-pie"><span>Rango <b>${Juego.datos.jugador.rango}</b> · ${Juego.datos.puntosGremio} puntos</span>${rangos.length ? `<span class="pista">Más misiones en rango ${rangos.join(', ')}</span>` : ''}</div>`;
    UI.acciones(cuerpo, {
      aceptar: (id) => { Misiones.aceptar(id); Ventana.refrescar(); },
      entregar: (id) => { Misiones.entregar(id); Ventana.refrescar(); },
      abandonar: (id) => { Misiones.abandonar(id); Ventana.refrescar(); }
    });
  }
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
