/* =====================================================================
   HUD
   Siempre visible en el mundo: nombre, título, nivel, rango, barras de
   vida/maná/XP, oro, efectos activos, misión seguida, minimapa, reloj,
   aviso de correo y accesos rápidos.
   ===================================================================== */
const HUD = {
  visible: false,

  iniciar() {
    document.querySelectorAll('.boton-acceso').forEach(b => {
      b.addEventListener('click', () => Paneles.abrirAcceso(b.dataset.acceso));
    });
    document.getElementById('hud-minimapa').addEventListener('click', () => this.alternarMinimapa());
    document.getElementById('hud-correo').addEventListener('click', () => Paneles.abrirAcceso('correo'));
    document.getElementById('hud-seguimiento').addEventListener('click', () => Paneles.abrirAcceso('misiones'));
    document.getElementById('hud-red').addEventListener('click', () => Paneles.abrirAcceso('online'));
  },

  mostrar() {
    this.visible = true;
    document.getElementById('hud').classList.remove('oculto');
    if (Util.esTactil()) document.getElementById('controles-tactiles').classList.remove('oculto');
    this.actualizar();
  },

  ocultar() {
    this.visible = false;
    document.getElementById('hud').classList.add('oculto');
    document.getElementById('controles-tactiles').classList.add('oculto');
  },

  /** M o clic en el minimapa: abre (o cierra) el mapa de la zona */
  alternarMinimapa() {
    if (Ventana.abierta('mapaMundo')) { Ventana.cerrar(); return; }
    MapaMundo.abrir(false, 'zona');
    return;
  },

  /** Refresca todos los valores desde Juego.datos */
  actualizar() {
    const d = Juego.datos;
    if (!d || !d.jugador.equipo) return;
    const j = d.jugador;
    const t = Stats.total(j);
    document.getElementById('hud-nombre').textContent = j.nombre;
    document.getElementById('hud-titulo').textContent = j.titulo ? '«' + j.titulo + '»' : '';
    document.getElementById('hud-nivel').textContent = j.nivel;
    document.getElementById('hud-orbe-nivel').textContent = j.nivel;
    document.getElementById('hud-puntos').textContent = d.puntosGremio || 0;
    const mas = Mascotas.activa();
    document.getElementById('hud-mascota').textContent = mas ? MASCOTAS[mas].nombre + ' Nv' + Mascotas.nivel(mas) : '—';
    document.getElementById('hud-rango').textContent = j.rango;
    document.getElementById('hud-oro').textContent = j.oro;
    this.barra('barra-vida', j.vida, t.vida);
    this.barra('barra-mana', j.mana, t.mana);
    this.barra('barra-xp', j.xp, xpParaNivel(j.nivel));
    Sprites.retrato(document.getElementById('hud-retrato'), j.apariencia, { clase: j.clase });
    this.pintarBuffs();
    this.prepararRanuras();
    document.getElementById('hud-tutorial').classList.toggle('oculto', !!d.flags.tutorialCompletado);
    // Avisos de puntos sin gastar
    document.querySelector('.boton-acceso[data-acceso="personaje"]').classList.toggle('con-aviso', j.puntosAtributo > 0);
    document.querySelector('.boton-acceso[data-acceso="habilidades"]').classList.toggle('con-aviso', j.puntosHabilidad > 0);
    this.refrescarAvisos();
    this.actualizarSeguimiento();
  },

  refrescarAvisos() {
    if (!Juego.datos || !Juego.datos.correo) return;
    const n = Correo.noLeidas();
    const boton = document.getElementById('hud-correo');
    boton.classList.toggle('oculto', n === 0);
    document.getElementById('hud-correo-num').textContent = n;
  },

  actualizarSeguimiento() {
    const caja = document.getElementById('hud-seguimiento');
    if (!Juego.datos || !Juego.datos.misiones || !this.visible) { caja.classList.add('oculto'); return; }
    const s = Misiones.textoSeguimiento();
    if (!s) { caja.classList.add('oculto'); return; }
    caja.classList.remove('oculto');
    const def = Misiones.def(Misiones.seguida()) || {};
    if (!MISIONES[Misiones.seguida()]) def.tipo = 'diaria';
    const etiqueta = def.tipo === 'principal' ? (def.capitulo || 'Historia') : def.tipo === 'secundaria' ? 'Encargo' : def.tipo === 'diaria' ? 'Diaria' : 'Tablón';
    const lista = Misiones.estado(Misiones.seguida()) === 'lista';
    caja.className = 'hud-seguimiento tipo-' + (def.tipo || 'tablon') + (lista ? ' lista' : '');
    caja.innerHTML = `<small>${UI.esc(etiqueta)}</small><b>${UI.esc(s.nombre)}</b><span><i>${lista ? '✔' : '◇'}</i>${UI.esc(s.texto)}</span>`;
  },

  pintarBuffs() {
    const j = Juego.datos.jugador;
    document.getElementById('hud-buffs').innerHTML = j.buffs.map(b =>
      `<span class="buff" title="${UI.esc(b.nombre)}">${UI.esc(b.nombre)} <b>${Util.formatearDuracion(b.restante ?? 0)}</b></span>`).join('');
  },

  /* ------------------------- Combate en tiempo real ------------------------- */
  /** Crea las ranuras de la barra de combate (habilidades 1-4, esquiva y pociones) */
  prepararRanuras() {
    const cont = document.getElementById('hud-ranuras'), contDer = document.getElementById('hud-ranuras-der');
    const barra = Accion.barra();
    const clave = barra.map(id => id + (Accion.aprendida(id) ? 1 : 0)).join(',') + '|' + Juego.datos.jugador.clase;
    if (this._claveRanuras === clave) { this.refrescarPociones(); return; }
    this._claveRanuras = clave;
    let html = '';
    for (let i = 0; i < 4; i++) {
      const id = barra[i], h = id && HABILIDADES[id];
      const ok = h && Accion.aprendida(id);
      html += `<div class="ranura ${h ? '' : 'vacia'} ${h && !ok ? 'bloqueada' : ''}" data-ranura="${i}" title="${h ? UI.esc(h.nombre) + (ok ? '' : ' · se aprende a nivel ' + h.requiere.nivel + ' (K)') : ''}">
        ${h ? `<img src="${Items.iconoLibre(h.icono, h.colores || {})}" alt="">` : ''}
        <span class="ranura-cd"></span><span class="ranura-seg"></span>
        <span class="tecla">${i + 1}</span>${ok ? `<span class="ranura-coste">${Progresion.valor(h.coste, Progresion.nivelHabilidad(id))}</span>` : h ? `<span class="ranura-nivel">Nv${h.requiere.nivel}</span>` : ''}</div>`;
    }
    html += `<div class="ranura ranura-esquiva" data-ranura="esquiva" title="Esquivar (Shift / clic derecho)"><span class="ranura-simbolo">»</span><span class="ranura-cd"></span><span class="tecla">⇧</span></div>`;
    cont.innerHTML = html;
    html = '';
    html += `<div class="ranura ranura-pocion" data-ranura="pocion" title="Poción de vida (Q)"><img src="${Items.icono('pocion_pequena')}" alt=""><span class="ranura-num" id="num-pocion"></span><span class="tecla">Q</span></div>`;
    html += `<div class="ranura ranura-pocion" data-ranura="mana" title="Poción de maná (R)"><img src="${Items.icono('pocion_mana')}" alt=""><span class="ranura-num" id="num-mana"></span><span class="tecla">R</span></div>`;
    html += `<div class="ranura ranura-pocion" data-ranura="bomba" title="Bomba de fuego (F): se lanza hacia el ratón"><img src="${Items.icono('bomba_fuego')}" alt=""><span class="ranura-num" id="num-bomba"></span><span class="tecla">F</span></div>`;
    html += `<div class="ranura ranura-pocion" data-ranura="antidoto" title="Antídoto (G): quita veneno, quemadura y sangrado"><img src="${Items.icono('antidoto')}" alt=""><span class="ranura-num" id="num-antidoto"></span><span class="tecla">G</span></div>`;
    contDer.innerHTML = html;
    const todas = [...cont.querySelectorAll('.ranura'), ...contDer.querySelectorAll('.ranura')];
    todas.forEach(r => r.addEventListener('click', () => {
      const k = r.dataset.ranura;
      if (k === 'pocion') Entrada.pulsaciones.add('pocion');
      else if (k === 'mana') Entrada.pulsaciones.add('pocionMana');
      else if (k === 'esquiva') Entrada.pulsaciones.add('esquivar');
      else if (k === 'bomba' || k === 'antidoto') Entrada.pulsaciones.add(k);
      else Entrada.pulsaciones.add('habilidad' + (+k + 1));
    }));
    this._ranuras = todas;
    document.getElementById('bt-pocion-img').src = Items.icono('pocion_pequena');
    // Iconos de los botones táctiles de habilidad
    document.querySelectorAll('.bt-hab').forEach(b => {
      const id = barra[+b.dataset.ranura], h = id && HABILIDADES[id];
      b.innerHTML = h ? `<img src="${Items.iconoLibre(h.icono, h.colores || {})}" alt=""><span class="ranura-cd"></span>` : '';
      b.classList.toggle('vacia', !h);
    });
    this.refrescarPociones();
  },

  refrescarPociones() {
    const inv = Juego.datos.jugador.inventario;
    const n = (ids) => inv.filter(x => ids.includes(x.base)).reduce((s, x) => s + (x.cantidad || 1), 0);
    const p = document.getElementById('num-pocion'), m = document.getElementById('num-mana');
    if (p) p.textContent = n(['pocion_pequena', 'pocion']);
    if (m) m.textContent = n(['pocion_mana']);
    const b = document.getElementById('num-bomba'), a = document.getElementById('num-antidoto');
    if (b) b.textContent = n(['bomba_fuego']);
    if (a) a.textContent = n(['antidoto']);
  },

  /** Barras de vida y maná + enfriamientos (cada fotograma, solo toca el DOM si algo cambia) */
  actualizarBarras(forzar) {
    const d = Juego.datos;
    if (!d || !this.visible) return;
    const j = d.jugador, t = Accion.stats();
    const v = Math.round(j.vida), m = Math.round(j.mana);
    const clave = v + '/' + t.vida + '|' + m + '/' + t.mana;
    if (forzar || clave !== this._claveBarras) {
      this._claveBarras = clave;
      this.barra('barra-vida', v, t.vida);
      this.barra('barra-mana', m, t.mana);
      document.getElementById('barra-vida').classList.toggle('critica', v / t.vida < 0.25);
    }
    const jug = Mundo.jugador;
    if (!jug || !this._ranuras) return;
    const barra = Accion.barra();
    this._ranuras.forEach(r => {
      const k = r.dataset.ranura;
      let resto = 0, total = 1, sinMana = false;
      if (k === 'esquiva') { resto = jug.cdEsquiva; total = COMBATE.ESQUIVA.enfriamiento; }
      else if (!['pocion', 'mana', 'bomba', 'antidoto'].includes(k)) {
        const id = barra[+k];
        if (!id || !Accion.aprendida(id)) return;
        resto = jug.cdHab[id] || 0; total = HABILIDADES_RT[id].enfriamiento;
        sinMana = j.mana < Progresion.valor(HABILIDADES[id].coste, Progresion.nivelHabilidad(id));
      } else return;
      if (k === 'bomba' || k === 'antidoto') return;
      const pct = Math.round((resto / total) * 50) * 2;
      if (r._pct !== pct) {
        r._pct = pct;
        r.style.setProperty('--cd', pct + '%');
        r.classList.toggle('en-cd', pct > 0);
        const seg = r.querySelector('.ranura-seg');
        if (seg) seg.textContent = resto > 0.05 && total > 1.5 ? (resto >= 1 ? Math.ceil(resto) : resto.toFixed(1)) : '';
        if (pct === 0 && r._antes > 0) { r.classList.remove('lista'); void r.offsetWidth; r.classList.add('lista'); }
        r._antes = pct;
        // Mismo enfriamiento en el botón táctil
        const bt = document.querySelector(`.bt-hab[data-ranura="${k}"]`);
        if (bt) bt.style.setProperty('--cd', pct + '%');
      }
      if (r._sinMana !== sinMana) { r._sinMana = sinMana; r.classList.toggle('sin-mana', sinMana); }
    });
    // Barra del jefe
    if (this._jefe) {
      const e = this._jefe, pct = Math.max(0, e.vida / e.max) * 100;
      document.getElementById('hud-jefe-relleno').style.width = pct + '%';
      this._retrasoJefe = Math.max(pct, (this._retrasoJefe ?? 100) - 0.35);
      document.getElementById('hud-jefe-retraso').style.width = this._retrasoJefe + '%';
    }
  },

  /** Destello de la ranura al quedarse sin maná */
  sinMana(i) {
    const r = this._ranuras && this._ranuras[i];
    if (!r) return;
    r.classList.remove('temblor'); void r.offsetWidth; r.classList.add('temblor');
  },

  barraJefe(e) {
    this._jefe = e;
    this._retrasoJefe = 100;
    const caja = document.getElementById('hud-jefe');
    if (!caja) return;
    caja.classList.toggle('oculto', !e);
    if (e) document.getElementById('hud-jefe-nombre').textContent = e.def.nombre;
  },

  /** Distintivo de la sala en línea (código y jugadores) */
  actualizarRed() {
    const b = document.getElementById('hud-red');
    if (!b) return;
    if (!Juego.datos || !Juego.datos.flags.registrado) { b.classList.add('oculto'); return; }
    b.classList.remove('oculto');
    b.classList.toggle('apagado', !Red.conectado);
    if (Red.conectado) b.innerHTML = `<span class="punto-vivo"></span>EN LÍNEA · <b>${Red.remotos.size + 1}</b> ${Red.remotos.size ? 'jugadores' : 'jugador'}`;
    else if (Red.sinConexion()) b.innerHTML = `<span class="punto-vivo"></span>SIN CONEXIÓN`;
    else b.innerHTML = `<span class="punto-vivo"></span>CONECTANDO…`;
    if (Ventana.abierta('online')) Ventana.refrescar();
  },

  /** Viñeta roja breve al recibir daño */
  dolor() {
    const v = document.getElementById('vineta-dolor');
    v.classList.remove('activa'); void v.offsetWidth; v.classList.add('activa');
  },

  /** Iconos de estados alterados del jugador (veneno, quemadura...) */
  actualizarEstados() {
    const j = Mundo.jugador;
    const cont = document.getElementById('hud-estados-jugador');
    if (!cont) return;
    cont.innerHTML = (j ? j.estados : []).map(s => `<span class="estado-chip" style="--c:${ESTADOS_RT[s.id].color}">${ESTADOS[s.id].abrev}</span>`).join('');
  },

  /** Texto grande en el centro (fases del jefe, caída...) */
  anuncio(texto, color = '#f2c14e') {
    const el = document.getElementById('anuncio');
    el.textContent = texto;
    el.style.setProperty('--c', color);
    el.classList.remove('oculto', 'activo'); void el.offsetWidth; el.classList.add('activo');
    clearTimeout(this._tAnuncio);
    this._tAnuncio = setTimeout(() => el.classList.add('oculto'), 3200);
  },

  barra(id, valor, maximo) {
    const el = document.getElementById(id);
    el.querySelector('.relleno').style.width = Util.limitar((valor / maximo) * 100, 0, 100) + '%';
    el.querySelector('.texto').textContent = Math.round(valor) + ' / ' + maximo;
  },

  actualizarReloj() {
    if (!Juego.datos) return;
    if (Juego.datos.jugador.buffs.length) this.pintarBuffs();
    const h = Juego.datos.mundo.hora;
    const icono = (h >= 6 && h < 20) ? '☀' : '☾';
    // En la Torre se muestra cuántos monstruos quedan
    const ahora = new Date();
    document.getElementById('la-reloj').textContent = String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0');
    if (Mundo.mapa) document.getElementById('la-zona').textContent = Mundo.mapa.nombre;
    document.getElementById('hud-reloj').textContent = Torre.dentro()
      ? (Torre.restantes() ? '⚔ ' + Torre.restantes() : '✔ despejado')
      : icono + ' ' + Util.formatearHora(h);
  }
};
