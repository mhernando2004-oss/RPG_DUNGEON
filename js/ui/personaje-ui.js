/* =====================================================================
   VENTANAS DE PERSONAJE (C) Y HABILIDADES (K)
   ===================================================================== */
const PersonajeUI = {
  /** El personaje se ve en el Perfil (junto al inventario, estilo Lost Ark) */
  abrir(pestana) {
    InventarioUI.abrir({ perfil: pestana === 'titulos' ? 'titulos' : pestana === 'stats' ? 'atributos' : 'equipo' });
  },

  renderStats(cuerpo) {
    const d = Juego.datos, j = d.jugador;
    const des = Stats.desglose(j);
    const rango = RANGOS.find(r => r.letra === j.rango) || RANGOS[0];
    const sig = RANGOS[RANGOS.indexOf(rango) + 1];
    const filas = STATS_CLAVES.map(k => {
      const s = k === 'critico' ? '%' : '';
      const actual = k === 'vida' ? Math.round(j.vida) + ' / ' : k === 'mana' ? Math.round(j.mana) + ' / ' : '';
      return `<tr><td>${NOMBRES_STAT[k]}</td><td>${des.base[k]}</td><td>${des.atributos[k] ? '+' + des.atributos[k] : '·'}</td><td>${des.equipo[k] ? '+' + des.equipo[k] : '·'}</td><td>${des.bonos[k] ? '+' + des.bonos[k] : '·'}</td><td><b>${actual}${des.total[k]}${s}</b></td></tr>`;
    }).join('');
    const atributos = Object.entries(ATRIBUTOS).map(([id, a]) => {
      const esc = CLASES[j.clase].escalado[id] || {};
      const efecto = Object.entries(esc).map(([k, v]) => '+' + v + ' ' + NOMBRES_STAT[k]).join(', ');
      return `<div class="fila-atributo"><div><b>${a.nombre}</b> <span class="valor-atributo">${j.atributos[id]}</span><br><small>${efecto} por punto</small></div>
        <span><button class="boton boton-mini" data-accion="sumar" data-valor="${id}|1" ${j.puntosAtributo ? '' : 'disabled'}>+1</button>
        <button class="boton boton-mini" data-accion="sumar" data-valor="${id}|5" ${j.puntosAtributo >= 5 ? '' : 'disabled'}>+5</button></span></div>`;
    }).join('');
    const buffs = j.buffs.map(b => `<span class="buff">${b.nombre} (${Util.formatearDuracion(b.restante ?? 0)})</span>`).join('') || '<small>Ninguna</small>';
    const sets = Stats.setsActivos(j).map(s => `<div>${s.nombre}: ${s.piezas} piezas ${s.activos.length ? '✓' : ''}</div>`).join('') || '<small>Ninguno</small>';
    cuerpo.innerHTML = `<div class="personaje-columnas">
      <section class="personaje-ficha">
        <canvas id="pj-vista" width="40" height="44"></canvas>
        <h4>${UI.esc(j.nombre)}</h4>
        <div class="titulo-jugador">«${UI.esc(j.titulo)}»</div>
        <div class="fila"><span>Clase</span><b>${CLASES[j.clase].nombre}</b></div>
        <div class="fila"><span>Nivel</span><b>${j.nivel}</b></div>
        ${UI.barra(j.xp, xpParaNivel(j.nivel), 'barra-xp grande')}
        <div class="fila"><span>Rango</span><b>${j.rango} · ${rango.nombre}</b></div>
        <div class="fila"><span>Puntos de gremio</span><b>${d.puntosGremio}${sig ? ' / ' + PUNTOS_RANGO[sig.letra] : ''}</b></div>
        <div class="fila"><span>Oro</span><b>${j.oro}</b></div>
        <div class="fila"><span>Récord personal</span><b>Piso ${d.records.pisoMaximo}</b></div>
        <div class="fila"><span>Récord del gremio</span><b>Piso ${Math.max(RECORD_GREMIO_INICIAL, d.records.pisoMaximo)}</b></div>
      </section>
      <section class="desplazable">
        <table class="tabla-stats"><thead><tr><th></th><th>Base</th><th>Atrib.</th><th>Equipo</th><th>Bonos</th><th>Total</th></tr></thead><tbody>${filas}</tbody></table>
        <p class="pista">Bonos = sets + habilidades pasivas + elixires.</p>
        <h4>Atributos <span class="puntos ${j.puntosAtributo ? 'hay' : ''}">${j.puntosAtributo} puntos libres</span></h4>
        ${atributos}
        <div class="detalle-botones"><button class="boton boton-mini" data-accion="reiniciar">Reiniciar atributos (${Progresion.precioReinicio()} oro)</button></div>
        <h4>Sets</h4>${sets}
        <h4>Efectos activos</h4><div>${buffs}</div>
      </section></div>`;
    Creacion.dibujarVista(cuerpo.querySelector('#pj-vista'), j.apariencia, j.clase, 'abajo', 0, j);
    UI.acciones(cuerpo, {
      sumar: (v) => { const [a, n] = v.split('|'); Progresion.asignarAtributo(a, +n); Ventana.refrescar(); },
      reiniciar: async () => {
        if (!(await Modal.confirmar('¿Reiniciar todos los atributos por ' + Progresion.precioReinicio() + ' oro?', 'Reiniciar'))) return;
        Progresion.reiniciarAtributos(); Ventana.refrescar();
      }
    });
  },

  renderTitulos(cuerpo) {
    const j = Juego.datos.jugador;
    const lista = [TITULO_INICIAL, ...j.titulos];
    cuerpo.innerHTML = `<p class="pista">Los títulos se consiguen con los logros. El título elegido aparece junto a tu nombre.</p>
      <div class="lista-titulos desplazable">${lista.map(t => `<button class="titulo-opcion ${t === j.titulo ? 'activo' : ''}" data-accion="elegir" data-valor="${UI.esc(t)}">«${UI.esc(t)}»</button>`).join('')}</div>
      <p class="pista">${LOGROS.filter(l => l.titulo && !Juego.datos.logros[l.id]).length} títulos por desbloquear.</p>`;
    UI.acciones(cuerpo, { elegir: (t) => { j.titulo = t; HUD.actualizar(); Ventana.refrescar(); } });
  }
};

const HabilidadesUI = {
  enEntrenador: false,

  abrir(conKael = false) {
    this.enEntrenador = true;   // se pueden aprender y mejorar desde cualquier sitio (tecla K)
    Ventana.abrir({ id: 'habilidades', titulo: conKael ? 'Entrenamiento con Kael' : 'Habilidades (aprende y mejora con tus puntos)', render: (c) => this.render(c) });
  },

  render(cuerpo) {
    const j = Juego.datos.jugador;
    const propias = Object.entries(HABILIDADES).filter(([, h]) => h.clase === j.clase);
    const filas = [1, 2, 3].map(f => `<div class="fila-arbol">${propias.filter(([, h]) => h.fila === f).map(([id, h]) => {
      const n = Progresion.nivelHabilidad(id);
      const motivo = Progresion.motivoNoAprender(id);
      const req = h.requiere || {};
      const nivelVal = Math.max(1, n);
      let detalle = '';
      if (h.tipo === 'activa') {
        const e = h.efecto;
        const partes = [];
        if (e.dano) partes.push('Daño ×' + Progresion.valor(e.dano, nivelVal) + (e.objetivo === 'todos' ? ' a todos' : ''));
        if (e.estado) partes.push(Math.round(Progresion.valor(e.estado.prob, nivelVal) * 100) + '% ' + ESTADOS[e.estado.id].nombre.toLowerCase());
        if (e.curarPct) partes.push('Cura ' + Math.round(Progresion.valor(e.curarPct, nivelVal) * 100) + '%');
        if (e.buff) partes.push(Object.entries(e.buff.stats).map(([k, v]) => '+' + Progresion.valor(v, nivelVal) + ' ' + NOMBRES_STAT[k]).join(', ') + ' (' + HABILIDADES_RT[id].duracion + ' s)');
        if (e.criticoExtra) partes.push('+' + Progresion.valor(e.criticoExtra, nivelVal) + '% crítico');
        detalle = partes.join(' · ') + `<br><small>Maná ${Progresion.valor(h.coste, nivelVal)} · Enfriamiento ${HABILIDADES_RT[id].enfriamiento} s</small>`;
      } else {
        detalle = Object.entries(h.stats).map(([k, v]) => '+' + Progresion.valor(v, nivelVal) + ' ' + NOMBRES_STAT[k]).join(', ') + ' <small>(pasiva)</small>';
      }
      const puedeBoton = this.enEntrenador && !motivo;
      return `<div class="carta-habilidad ${n ? 'aprendida' : ''} ${h.tipo}">
        <img src="${Items.iconoLibre(h.icono, h.colores)}">
        <div class="hab-info"><b>${h.nombre}</b> <span class="nivel-hab">${n}/${h.nivelMax}</span>
          <div class="hab-tipo">${h.tipo === 'activa' ? 'Activa' : 'Pasiva'}${req.nivel ? ' · Nv ' + req.nivel : ''}${req.habilidad ? ' · tras ' + HABILIDADES[req.habilidad].nombre : ''}</div>
          <p>${h.desc}</p><div class="hab-detalle">${detalle}</div>
          ${h.despertar ? `<div class="hab-despertar ${n >= 3 ? 'activo' : ''}"><b>Despertar · Nv 3</b> ${h.despertar}</div>` : ''}</div>
        ${this.enEntrenador ? `<button class="boton boton-mini ${puedeBoton ? 'boton-dorado' : ''}" data-accion="aprender" data-valor="${id}" ${puedeBoton ? '' : 'disabled'} title="${motivo || ''}">${n ? 'Mejorar' : 'Aprender'} (${Progresion.costeHabilidad(id)} pt)</button>` : ''}
      </div>`;
    }).join('')}</div>`).join('<div class="conector-arbol">▼</div>');
    cuerpo.innerHTML = `<div class="inv-barra"><span>Puntos de habilidad: <b class="puntos ${j.puntosHabilidad ? 'hay' : ''}">${j.puntosHabilidad}</b></span>
      ${this.enEntrenador ? '' : '<span class="pista">Para aprender o mejorar habilidades, habla con Kael, el entrenador del Claro.</span>'}</div>
      <div class="arbol desplazable">${filas}</div>`;
    UI.acciones(cuerpo, { aprender: (id) => { Progresion.aprender(id); Ventana.refrescar(); } });
  }
};
