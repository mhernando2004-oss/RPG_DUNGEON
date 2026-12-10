/* =====================================================================
   VENTANA DE LA FORJA (Brann)
   Pestañas: Forjar · Mejorar · Desmontar · Engarzar
   ===================================================================== */
const ForjaUI = {
  seleccion: null,
  soloPosibles: false,
  animando: false,

  abrir() {
    this.seleccion = null;
    Ventana.abrir({
      id: 'forja', titulo: 'Forja de Brann',
      pestanas: [{ id: 'forjar', nombre: 'Forjar' }, { id: 'mejorar', nombre: 'Mejorar' }, { id: 'desmontar', nombre: 'Desmontar' }, { id: 'engarzar', nombre: 'Engarzar gemas' }],
      render: (c, v) => this['render_' + v.pestana](c)
    });
  },

  /** Todo el equipo (puesto y en la mochila) */
  equipoTotal(soloMochila) {
    const j = Juego.datos.jugador;
    const mochila = j.inventario.filter(i => Items.esEquipo(i));
    if (soloMochila) return mochila;
    return [...Object.values(j.equipo).filter(Boolean), ...mochila];
  },

  esEquipado(it) { return Object.values(Juego.datos.jugador.equipo).some(e => e && e.uid === it.uid); },

  /* ------------------------------ Forjar ------------------------------ */
  render_forjar(cuerpo) {
    const j = Juego.datos.jugador;
    const recetas = Forja.recetasDisponibles().filter(r => !this.soloPosibles || !Forja.puedeForjar(r));
    const filas = recetas.map((r, i) => {
      const b = r.base;
      const muestra = Items.crear(r.resultado); muestra.bonus = {};
      const posible = !Forja.puedeForjar(r);
      return `<div class="fila-receta ${posible ? 'posible' : ''}" data-tip="${UI.tip(muestra)}">
        <img class="icono-fila" src="${Items.icono(r.resultado)}">
        <div class="fila-info"><b>${UI.esc(b.nombre)}</b><small>${NOMBRES_TIPO[b.tipo]} · Nv ${b.nivel}${b.set ? ' · ' + SETS[b.set].nombre : ''}${b.clases ? ' · ' + b.clases.map(c => CLASES[c].nombre).join('/') : ''}</small>${UI.coste(r.materiales, r.oro)}</div>
        <button class="boton boton-mini ${posible ? 'boton-dorado' : ''}" data-accion="forjar" data-valor="${RECETAS.indexOf(RECETAS.find(x => x.resultado === r.resultado))}" ${posible ? '' : 'disabled'}>Forjar</button>
      </div>`;
    }).join('');
    const probs = RAREZAS.map(r => `<span class="r-texto-${r.id}">${r.nombre} ${r.prob}%</span>`).join(' · ');
    cuerpo.innerHTML = `
      <div class="inv-barra"><label class="casilla"><input type="checkbox" id="solo-posibles" ${this.soloPosibles ? 'checked' : ''}> Solo las que puedo forjar</label><span>Oro: <b>${j.oro}</b></span></div>
      <p class="pista">Probabilidad de rareza: ${probs}</p>
      <div class="lista-tienda desplazable">${filas || '<p class="vacio-texto">Ahora mismo no puedes forjar nada. ¡Consigue materiales en la Torre!</p>'}</div>
      <div id="forja-escena" class="forja-escena oculto"><canvas id="forja-lienzo" width="96" height="56"></canvas><div id="forja-resultado"></div></div>`;
    cuerpo.querySelector('#solo-posibles').onchange = (e) => { this.soloPosibles = e.target.checked; Ventana.refrescar(); };
    UI.acciones(cuerpo, { forjar: (i) => this.forjar(RECETAS[+i]) });
  },

  async forjar(receta) {
    if (this.animando || Forja.puedeForjar(receta)) return;
    const item = Forja.forjar(receta);
    if (!item) return;
    await this.animacion(item, true);
    Ventana.refrescar();
  },

  /** Animación del martillo y revelación de la rareza */
  async animacion(item, forjado, textoFallo) {
    this.animando = true;
    const escena = document.getElementById('forja-escena');
    const res = document.getElementById('forja-resultado');
    escena.classList.remove('oculto');
    res.innerHTML = '';
    const lienzo = document.getElementById('forja-lienzo');
    const ctx = lienzo.getContext('2d');
    const r = item ? Items.rareza(item) : RAREZAS[0];
    const colorRareza = getComputedStyle(document.documentElement).getPropertyValue('--rareza-' + r.id).trim();
    const inicio = performance.now(), dur = 1500;
    const chispas = [];
    await new Promise(fin => {
      const paso = (ahora) => {
        const t = (ahora - inicio) / dur;
        ctx.clearRect(0, 0, 96, 56);
        // yunque
        Pixel.rect(ctx, 30, 36, 36, 6, '#24201d'); Pixel.rect(ctx, 31, 37, 34, 4, '#514d49'); Pixel.rect(ctx, 31, 37, 34, 1, '#9b978f');
        Pixel.rect(ctx, 40, 42, 16, 8, '#24201d'); Pixel.rect(ctx, 41, 42, 14, 7, '#423e3a');
        Pixel.rect(ctx, 24, 38, 7, 3, '#514d49');
        // pieza al rojo
        const brillo = t < 0.8 ? '#f08a24' : colorRareza;
        Pixel.rect(ctx, 38, 33, 20, 3, brillo); Pixel.rect(ctx, 40, 32, 16, 1, '#eecf6b');
        // martillo: tres golpes
        const golpe = (t * 3) % 1;
        const ang = t < 0.85 ? (golpe < 0.6 ? -1.2 + golpe / 0.6 * 1.25 : 0.05 - (golpe - 0.6) * 3) : -1.2;
        ctx.save(); ctx.translate(70, 34); ctx.rotate(ang);
        Pixel.rect(ctx, -2, -1, 22, 3, '#8f5c34'); Pixel.rect(ctx, -10, -5, 9, 10, '#24201d'); Pixel.rect(ctx, -9, -4, 7, 8, '#7b7770');
        ctx.restore();
        if (golpe > 0.55 && golpe < 0.62 && t < 0.85) {
          Audio.sonido('martillo');
          for (let i = 0; i < 10; i++) chispas.push({ x: 48, y: 33, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, v: 1 });
        }
        for (const c of chispas) { c.x += c.vx; c.y += c.vy; c.vy += 0.15; c.v -= 0.04; if (c.v > 0) Pixel.rect(ctx, c.x, c.y, 1, 1, c.v > 0.5 ? '#eecf6b' : '#f08a24'); }
        // destello final
        if (t > 0.8 && item) {
          const g = ctx.createRadialGradient(48, 33, 0, 48, 33, 40);
          g.addColorStop(0, Util.rgba(colorRareza, 0.9 * Math.max(0, 1 - (t - 0.8) * 4)));
          g.addColorStop(1, Util.rgba(colorRareza, 0));
          ctx.fillStyle = g; ctx.fillRect(0, 0, 96, 56);
        }
        if (t < 1) requestAnimationFrame(paso); else fin();
      };
      requestAnimationFrame(paso);
    });
    if (forjado) {
      const especial = Items.indiceRareza(item.rareza) >= 3;
      res.innerHTML = `<div class="resultado-forja ${especial ? 'especial r-brillo-' + item.rareza : ''}">
        ${especial ? `<div class="grito-rareza r-texto-${item.rareza}">¡¡${r.nombre.toUpperCase()}!!</div>` : ''}
        <img src="${Items.icono(item)}"><div><b class="r-texto-${item.rareza}">${UI.esc(Items.nombre(item))}</b><br><small>${r.nombre}</small></div></div>`;
      if (especial) { Notificaciones.mostrar('¡' + r.nombre + ' forjado: ' + Items.base(item).nombre + '!', 'especial'); Audio.sonido('epico'); }
      else { Notificaciones.mostrar('Forjado: ' + Items.base(item).nombre + ' (' + r.nombre + ')', 'rareza-' + item.rareza); Audio.sonido('raro'); }
    } else {
      res.innerHTML = textoFallo || '';
    }
    await Util.esperar(especialPausa(item));
    this.animando = false;
    function especialPausa(it) { return it && Items.indiceRareza(it.rareza) >= 3 ? 1600 : 900; }
  },

  /* ------------------------------ Mejorar ------------------------------ */
  render_mejorar(cuerpo) {
    const lista = this.equipoTotal();
    const sel = this.seleccion && Forja.buscar(this.seleccion);
    let panel = '<p class="vacio-texto">Elige una pieza de equipo.</p>';
    if (sel) {
      const max = (sel.mejora || 0) >= MEJORA.maximo;
      const c = Forja.costeMejora(sel), prob = Forja.probMejora(sel);
      const sig = { ...sel, mejora: (sel.mejora || 0) + 1 };
      panel = `<div class="mejora-cabecera"><img src="${Items.icono(sel)}"><b class="r-texto-${sel.rareza}">${UI.esc(Items.nombre(sel))}</b>${max ? '' : `<span class="flecha">→ +${sig.mejora}</span>`}</div>
        ${max ? '<p class="pista">Ya está a +10, el máximo.</p>' : `
        <div class="tt-bloque">${UI.listaStats(Items.stats(sig), Items.stats(sel))}</div>
        <p>Probabilidad de éxito: <b class="${prob < 100 ? 'riesgo' : ''}">${prob}%</b>${prob < 100 ? ' · Si falla se pierden los materiales y el oro, pero <b>nunca el objeto</b>.' : ''}</p>
        ${UI.coste(c.materiales, c.oro)}
        <div class="detalle-botones"><button class="boton boton-dorado" data-accion="mejorar">Mejorar a +${sig.mejora}</button></div>`}`;
    }
    cuerpo.innerHTML = `<div class="forja-columnas">
      <div class="rejilla-items desplazable">${lista.map(it => UI.slot(it, { seleccionado: sel && sel.uid === it.uid, equipado: this.esEquipado(it) })).join('') || '<p class="vacio-texto">No tienes equipo.</p>'}</div>
      <div class="forja-panel">${panel}</div></div>
      <div id="forja-escena" class="forja-escena oculto"><canvas id="forja-lienzo" width="96" height="56"></canvas><div id="forja-resultado"></div></div>`;
    cuerpo.querySelectorAll('.slot[data-uid]').forEach(el => el.onclick = () => { this.seleccion = el.dataset.uid; Ventana.refrescar(); });
    UI.acciones(cuerpo, {
      mejorar: async () => {
        if (this.animando) return;
        const r = Forja.mejorar(sel.uid);
        if (!r) { Ventana.refrescar(); return; }
        await this.animacion(r.exito ? r.item : null, false, r.exito
          ? `<div class="resultado-forja"><b class="sube">¡Éxito!</b> ${UI.esc(Items.nombre(r.item))}</div>`
          : '<div class="resultado-forja"><b class="baja">La mejora ha fallado...</b><br><small>Se han perdido los materiales. El objeto está intacto.</small></div>');
        Notificaciones.mostrar(r.exito ? '¡Mejora con éxito! ' + Items.nombre(r.item) : 'La mejora ha fallado', r.exito ? 'exito' : 'aviso');
        Audio.sonido(r.exito ? 'nivel' : 'error');
        Ventana.refrescar();
      }
    });
  },

  /* ------------------------------ Desmontar ------------------------------ */
  render_desmontar(cuerpo) {
    const lista = this.equipoTotal(true);
    const sel = this.seleccion && Inventario.buscar(this.seleccion);
    let panel = '<p class="vacio-texto">Elige una pieza de la mochila (no puedes desmontar lo que llevas puesto).</p>';
    if (sel) {
      const res = Forja.resultadoDesmontar(sel);
      panel = `<div class="mejora-cabecera"><img src="${Items.icono(sel)}"><b class="r-texto-${sel.rareza}">${UI.esc(Items.nombre(sel))}</b></div>
        <p>Al desmontarlo obtendrás:</p>
        <div class="costes">${res.map(([id, n]) => `<span class="coste ok"><img src="${Items.icono(id)}">${CATALOGO[id].nombre} ×${n}</span>`).join('')}</div>
        <div class="detalle-botones"><button class="boton boton-peligro" data-accion="desmontar" ${sel.bloqueado ? 'disabled' : ''}>Desmontar</button>${sel.bloqueado ? '<span class="pista">🔒 Bloqueado</span>' : ''}</div>`;
    }
    cuerpo.innerHTML = `<div class="forja-columnas">
      <div class="rejilla-items desplazable">${lista.map(it => UI.slot(it, { seleccionado: sel && sel.uid === it.uid })).join('') || '<p class="vacio-texto">No hay equipo en la mochila.</p>'}</div>
      <div class="forja-panel">${panel}</div></div>`;
    cuerpo.querySelectorAll('.slot[data-uid]').forEach(el => el.onclick = () => { this.seleccion = el.dataset.uid; Ventana.refrescar(); });
    UI.acciones(cuerpo, {
      desmontar: async () => {
        if (Items.indiceRareza(sel.rareza) >= 2 && !(await Modal.confirmar('¿Desmontar ' + Items.nombre(sel) + '? No se puede deshacer.', 'Desmontar'))) return;
        if (Forja.desmontar(sel.uid)) this.seleccion = null;
        Ventana.refrescar();
      }
    });
  },

  /* ------------------------------ Engarzar ------------------------------ */
  render_engarzar(cuerpo) {
    const lista = this.equipoTotal().filter(it => (it.gemas || []).length);
    const sel = this.seleccion && Forja.buscar(this.seleccion);
    const gemas = Inventario.lista().filter(i => Items.base(i).tipo === 'gema');
    let panel = '<p class="vacio-texto">Solo el equipo Raro o mejor tiene huecos para gemas.</p>';
    if (sel && sel.gemas && sel.gemas.length) {
      panel = `<div class="mejora-cabecera"><img src="${Items.icono(sel)}"><b class="r-texto-${sel.rareza}">${UI.esc(Items.nombre(sel))}</b></div>
        ${sel.gemas.map((g, h) => g
          ? `<div class="hueco-gema lleno"><img src="${Items.icono(g)}"><span>${CATALOGO[g].nombre}: ${Object.entries(CATALOGO[g].gema).map(([k, v]) => '+' + v + ' ' + NOMBRES_STAT[k]).join(', ')}</span><button class="boton boton-mini" data-accion="extraer" data-valor="${h}">Extraer (${PRECIO_EXTRAER_GEMA} oro)</button></div>`
          : `<div class="hueco-gema"><span>◇ Hueco ${h + 1} libre</span><div class="gemas-disponibles">${gemas.map(gm => `<button class="boton boton-mini" data-accion="engarzar" data-valor="${gm.base}|${h}"><img src="${Items.icono(gm)}">${CATALOGO[gm.base].nombre} (${gm.cantidad})</button>`).join('') || '<small>No tienes gemas.</small>'}</div></div>`).join('')}`;
    }
    cuerpo.innerHTML = `<div class="forja-columnas">
      <div class="rejilla-items desplazable">${lista.map(it => UI.slot(it, { seleccionado: sel && sel.uid === it.uid, equipado: this.esEquipado(it) })).join('') || '<p class="vacio-texto">No tienes equipo con huecos.</p>'}</div>
      <div class="forja-panel">${panel}</div></div>`;
    cuerpo.querySelectorAll('.slot[data-uid]').forEach(el => el.onclick = () => { this.seleccion = el.dataset.uid; Ventana.refrescar(); });
    UI.acciones(cuerpo, {
      engarzar: (v) => { const [g, h] = v.split('|'); Forja.engarzar(sel.uid, g, +h); Ventana.refrescar(); },
      extraer: (h) => { Forja.extraer(sel.uid, +h); Ventana.refrescar(); }
    });
  }
};
