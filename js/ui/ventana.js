/* =====================================================================
   VENTANA GENÉRICA Y COMPONENTES DE INTERFAZ
   ---------------------------------------------------------------------
   Todas las pantallas de sistemas (inventario, tienda, forja, buzón,
   habilidades, misiones...) usan la misma ventana con pestañas:
     Ventana.abrir({ id, titulo, pestanas, pestana, render(cuerpo, v) })
   Los componentes UI.* generan HTML (huecos de objeto, tooltips...).
   ===================================================================== */
const Ventana = {
  actual: null,

  iniciar() {
    document.getElementById('vs-cerrar').addEventListener('click', () => this.cerrar());
    document.getElementById('ventana-sistema').addEventListener('click', (e) => {
      if (e.target.id === 'ventana-sistema') this.cerrar();
    });
    // Tooltips flotantes (solo con ratón)
    document.addEventListener('mouseover', (e) => {
      const el = e.target.closest('[data-tip]');
      if (!el || Util.esTactil()) return;
      if (el.classList.contains('seleccionado') && document.getElementById('la-ctx')) return; // el menú contextual manda
      const info = UI.tips[el.dataset.tip];
      if (!info) return;
      const tip = document.getElementById('tooltip');
      tip.innerHTML = UI.tooltip(info.item, info.op);
      tip.classList.remove('oculto');
      UI.colocarTip(e);
    });
    document.addEventListener('mousemove', (e) => { if (!document.getElementById('tooltip').classList.contains('oculto')) UI.colocarTip(e); });
    document.addEventListener('mouseout', (e) => { if (e.target.closest('[data-tip]')) document.getElementById('tooltip').classList.add('oculto'); });
  },

  abrir(def) {
    if (this.actual && this.actual.alCerrar) this.actual.alCerrar();
    this.actual = { ...def, pestana: def.pestana || (def.pestanas ? def.pestanas[0].id : null) };
    document.getElementById('ventana-sistema').classList.remove('oculto');
    document.getElementById('ventana-sistema').dataset.ventana = def.id || '';
    document.getElementById('ventana-sistema').classList.toggle('modo-la', def.modo === 'la');
    Juego.bloquear('ventana');
    document.body.classList.add('con-ventana');
    Audio.sonido('abrir');
    this.refrescar();
  },

  abierta(id) { return this.actual && (!id || this.actual.id === id); },

  refrescar() {
    const v = this.actual;
    if (!v) return;
    UI.tips = {};
    document.getElementById('vs-titulo').textContent = v.titulo;
    const pest = document.getElementById('vs-pestanas');
    if (v.pestanas) {
      pest.innerHTML = v.pestanas.map(p => `<button class="pestana ${p.id === v.pestana ? 'activa' : ''}" data-pestana="${p.id}">${p.nombre}${p.aviso ? '<span class="punto"></span>' : ''}</button>`).join('');
      pest.querySelectorAll('[data-pestana]').forEach(b => b.onclick = () => { v.pestana = b.dataset.pestana; v.seleccion = null; Audio.sonido('click'); this.refrescar(); });
      pest.classList.remove('oculto');
    } else pest.classList.add('oculto');
    const cuerpo = document.getElementById('vs-cuerpo');
    const scroll = cuerpo.querySelector('.desplazable') ? cuerpo.querySelector('.desplazable').scrollTop : 0;
    cuerpo.innerHTML = '';
    v.render(cuerpo, v);
    const d = cuerpo.querySelector('.desplazable');
    if (d) d.scrollTop = scroll;
    document.getElementById('tooltip').classList.add('oculto');
  },

  cerrar() {
    if (!this.actual) return;
    const v = this.actual;
    this.actual = null;
    document.getElementById('ventana-sistema').classList.add('oculto');
    document.getElementById('tooltip').classList.add('oculto');
    Juego.desbloquear('ventana');
    document.body.classList.remove('con-ventana');
    if (v.alCerrar) v.alCerrar();
    HUD.actualizar();
  }
};

/** Ilustraciones grandes para el tooltip de algunos consumibles */
const ARTE_GRANDE_ITEMS = {
  pocion_pequena: 'frasco_vida', pocion: 'frasco_vida', pocion_mana: 'frasco_mana', antidoto: 'frasco_veneno',
  bomba_fuego: 'frasco_fuego', elixir_hierro: 'frasco_hielo', elixir_rapidez: 'frasco_energia', elixir_fuerza: 'frasco_fuego'
};

const UI = {
  tips: {},
  contadorTip: 0,

  esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },

  /** Registra un objeto para mostrar su tooltip al pasar el ratón */
  tip(item, op = {}) {
    const clave = 't' + (this.contadorTip++);
    this.tips[clave] = { item, op };
    return clave;
  },

  colocarTip(e) {
    const tip = document.getElementById('tooltip');
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = e.clientX + 16, y = e.clientY + 12;
    if (x + w > innerWidth - 8) x = e.clientX - w - 12;
    if (y + h > innerHeight - 8) y = innerHeight - h - 8;
    tip.style.left = Math.max(4, x) + 'px';
    tip.style.top = Math.max(4, y) + 'px';
  },

  /** Hueco con un objeto (o vacío) */
  slot(item, op = {}) {
    if (!item) return `<div class="slot vacio ${op.clase || ''}" ${op.attrs || ''}>${op.iconoVacio ? `<img class="fantasma" src="${Items.iconoLibre(op.iconoVacio, { p: '#5b4f42', P: '#453b31', s: '#5b4f42', S: '#453b31', o: '#453b31', y: '#5b4f42', w: '#5b4f42', b: '#453b31' })}">` : ''}</div>`;
    const b = Items.base(item);
    const rareza = Items.apilable(item) ? 'comun' : item.rareza;
    const tip = this.tip(item, op.tipOp || {});
    return `<button class="slot r-${rareza} ${op.seleccionado ? 'seleccionado' : ''} ${op.clase || ''}" data-uid="${item.uid}" data-tip="${tip}" ${op.attrs || ''}>
      <img src="${Items.icono(item)}" alt="${this.esc(b.nombre)}">
      ${item.cantidad > 1 ? `<span class="cant">${item.cantidad}</span>` : ''}
      ${item.mejora ? `<span class="mejora">+${item.mejora}</span>` : ''}
      ${item.bloqueado ? '<span class="candado">🔒</span>' : ''}
      ${op.equipado ? '<span class="equipado">E</span>' : ''}
      ${op.mejora ? '<span class="insignia-mejora" title="Mejor que lo que llevas">▲</span>' : ''}
      ${op.nuevo ? '<span class="insignia-nuevo">NUEVO</span>' : ''}
    </button>`;
  },

  /** Lista de estadísticas con comparación (verde sube, rojo baja) */
  listaStats(stats, comparar) {
    const claves = STATS_CLAVES.filter(k => (stats[k] || 0) !== 0 || (comparar && (comparar[k] || 0) !== 0));
    return claves.map(k => {
      const v = stats[k] || 0;
      let dif = '';
      if (comparar) {
        const d = v - (comparar[k] || 0);
        if (d > 0) dif = `<span class="sube">▲${d}</span>`; else if (d < 0) dif = `<span class="baja">▼${-d}</span>`;
      }
      return `<div class="tt-stat"><span>${NOMBRES_STAT[k]}</span><b>${v > 0 ? '+' : ''}${v}${k === 'critico' ? '%' : ''}</b>${dif}</div>`;
    }).join('');
  },

  /** Contenido del tooltip de un objeto */
  tooltip(item, op = {}) {
    const b = Items.base(item);
    const j = Juego.datos.jugador;
    const apilable = Items.apilable(item);
    const r = apilable ? null : Items.rareza(item);
    let html = '';
    // Ilustración grande de las pociones (Torchlit Pixels)
    const arte = ARTE_GRANDE_ITEMS[b.id || (typeof item === 'string' ? item : item.base)];
    const rid = r ? r.id : 'comun';
    const nivelObj = Items.esEquipo(item) ? `<div class="tt-nivel">Nivel de objeto <b>${(b.nivel || 1) * 10 + (item.mejora || 0) * 5 + Items.indiceRareza(rid) * 4}</b></div>` : '';
    html += `<div class="tt-cabecera r-fondo-${rid}">
      <div class="tt-icono slot r-${rid}"><img src="${Items.icono(item)}" alt=""></div>
      <div class="tt-titulos"><div class="tt-nombre r-texto-${rid}">${this.esc(Items.nombre(item))}</div>
      <div class="tt-tipo">${NOMBRES_TIPO[b.tipo]}${r ? ' · <span class="r-texto-' + rid + '">' + r.nombre + '</span>' : ''}${b.clases ? ' · ' + b.clases.map(c => CLASES[c].nombre).join('/') : ''}</div>${nivelObj}</div></div>`;
    if (arte && Atlas.existe(arte)) html += `<div class="tt-arte"><img src="${Atlas.url(arte)}" alt=""></div>`;
    if (Items.esEquipo(item)) {
      const pct = Math.round((item.mejora || 0) / MEJORA.maximo * 100);
      html += `<div class="tt-calidad"><span>Mejora +${item.mejora || 0}</span><div class="tt-calidad-barra"><i style="width:${pct}%"></i></div></div>`;
    }
    if (Items.esEquipo(item)) {
      const st = Items.stats(item);
      const equipado = op.sinComparar ? null : Inventario.equipadoComparable(item);
      const comparar = equipado && equipado.uid !== item.uid ? Items.stats(equipado) : null;
      html += `<div class="tt-bloque">${this.listaStats(st, comparar)}</div>`;
      if (Object.keys(item.bonus || {}).length) html += `<div class="tt-bonus">Bonificaciones: ${Object.entries(item.bonus).map(([k, v]) => '+' + v + ' ' + NOMBRES_STAT[k]).join(', ')}</div>`;
      if ((item.gemas || []).length) html += `<div class="tt-gemas">${item.gemas.map(g => g ? `<span class="gema"><img src="${Items.icono(g)}">${CATALOGO[g].nombre}</span>` : '<span class="gema vacia">◇ Hueco libre</span>').join('')}</div>`;
      const nivelOk = (b.nivel || 1) <= j.nivel;
      html += `<div class="tt-linea ${nivelOk ? '' : 'baja'}">Nivel requerido: ${b.nivel || 1}</div>`;
      if (b.set) {
        const sets = Stats.setsActivos(j).find(s => s.id === b.set);
        const piezas = sets ? sets.piezas : 0;
        html += `<div class="tt-set">${SETS[b.set].nombre} (${piezas})<br>${Object.entries(SETS[b.set].bonos).map(([n, s]) => `<span class="${piezas >= n ? 'activo' : ''}">${n} piezas: ${Object.entries(s).map(([k, v]) => '+' + v + ' ' + NOMBRES_STAT[k]).join(', ')}</span>`).join('<br>')}</div>`;
      }
      if (equipado && equipado.uid !== item.uid && !op.sinComparar) html += `<div class="tt-compara">Comparado con: ${this.esc(Items.nombre(equipado))}</div>`;
    } else if (b.tipo === 'gema') {
      html += `<div class="tt-bloque">${this.listaStats(b.gema)}</div><div class="tt-linea">Se engarza en la forja.</div>`;
    }
    if (b.desc) html += `<div class="tt-desc">${this.esc(b.desc)}</div>`;
    if (op.precioCompra) html += `<div class="tt-precio">Precio: <b>${op.precioCompra}</b> oro</div>`;
    else if (b.tipo !== 'mision') html += `<div class="tt-precio">Venta: ${Items.precioVenta(item)} oro${apilable && item.cantidad > 1 ? ' c/u' : ''}</div>`;
    if (item.bloqueado) html += '<div class="tt-linea">🔒 Bloqueado</div>';
    return html;
  },

  /** Coste en materiales/oro con lo que tienes (verde/rojo) */
  coste(materiales = [], oro = 0) {
    const m = materiales.map(([id, n]) => {
      const tengo = Inventario.contar(id);
      return `<span class="coste ${tengo >= n ? 'ok' : 'falta'}"><img src="${Items.icono(id)}">${CATALOGO[id].nombre} ${tengo}/${n}</span>`;
    }).join('');
    const o = oro ? `<span class="coste ${Juego.datos.jugador.oro >= oro ? 'ok' : 'falta'}"><img src="${Pixel.iconosURL.moneda}">${oro} oro</span>` : '';
    return `<div class="costes">${m}${o}</div>`;
  },

  /** Asigna funciones a los botones con data-accion dentro de un contenedor */
  acciones(contenedor, mapa) {
    contenedor.querySelectorAll('[data-accion]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const fn = mapa[el.dataset.accion];
        if (fn) { Audio.sonido('click'); fn(el.dataset.valor, el); }
      });
    });
  },

  barra(valor, maximo, clase) {
    return `<div class="barra ${clase}"><div class="relleno" style="width:${Util.limitar(valor / maximo * 100, 0, 100)}%"></div><span class="texto">${Math.round(valor)} / ${maximo}</span></div>`;
  }
};
