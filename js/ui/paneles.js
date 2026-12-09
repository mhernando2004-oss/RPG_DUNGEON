/* =====================================================================
   PANELES Y PANTALLAS VARIAS
   Fundido, nombre de zona, licencia de rango, panel de personaje,
   menú de pausa y accesos rápidos del HUD.
   ===================================================================== */
const Paneles = {
  panelAbierto: null,
  tiempoVista: 0,

  iniciar() {
    // Menú de pausa
    document.querySelectorAll('#menu-pausa [data-menu]').forEach(b => {
      b.addEventListener('click', () => this.opcionMenu(b.dataset.menu));
    });
    // Clic en el fondo oscuro cierra el menú
    const menu = document.getElementById('menu-pausa');
    menu.addEventListener('click', (e) => { if (e.target === menu) this.cerrarPanel(); });
    // Ajustes de sonido y texto (se guardan aparte de la partida)
    const vm = document.getElementById('ajuste-musica'), ve = document.getElementById('ajuste-efectos'), vt = document.getElementById('ajuste-texto');
    vm.value = Math.round(Audio.ajustes.musica * 100); ve.value = Math.round(Audio.ajustes.efectos * 100); vt.value = Audio.ajustes.texto;
    vm.oninput = () => Audio.volumen(vm.value / 100, undefined);
    ve.oninput = () => Audio.volumen(undefined, ve.value / 100);
    ve.onchange = () => Audio.sonido('moneda');
    vt.onchange = () => { Audio.ajustes.texto = vt.value; Audio.guardarAjustes(); };
  },

  /* ------------------------- Fundido a negro ------------------------- */
  async fundido(enMedio) {
    const f = document.getElementById('fundido');
    Juego.bloquear('fundido');
    f.classList.add('activo');
    await Util.esperar(380);
    if (enMedio) await enMedio();
    await Util.esperar(120);
    f.classList.remove('activo');
    await Util.esperar(300);
    Juego.desbloquear('fundido');
  },

  mostrarNombreZona(nombre, subtitulo) {
    const el = document.getElementById('nombre-zona');
    document.getElementById('nombre-zona-texto').textContent = nombre;
    const sub = document.getElementById('nombre-zona-sub');
    sub.textContent = subtitulo || '';
    sub.classList.toggle('oculto', !subtitulo);
    el.classList.add('oculto');
    void el.offsetWidth; // reinicia la animación
    el.classList.remove('oculto');
    clearTimeout(this._zona);
    this._zona = setTimeout(() => el.classList.add('oculto'), 3100);
  },

  /* ------------------------- Licencia de rango ------------------------- */
  mostrarTarjetaRango() {
    return new Promise(resolver => {
      const j = Juego.datos.jugador;
      document.getElementById('tarjeta-nombre').textContent = j.nombre;
      document.getElementById('tarjeta-clase').textContent = CLASES[j.clase].nombre;
      document.getElementById('tarjeta-rango-letra').textContent = j.rango;
      Sprites.retrato(document.getElementById('tarjeta-retrato'), j.apariencia, { clase: j.clase });
      const tarjeta = document.getElementById('tarjeta-rango');
      tarjeta.classList.remove('oculto');
      Juego.bloquear('tarjeta');
      const boton = document.getElementById('tarjeta-aceptar');
      boton.focus();
      const cerrar = () => {
        tarjeta.classList.add('oculto');
        boton.onclick = null;
        Juego.desbloquear('tarjeta');
        this._cerrarTarjeta = null;
        resolver();
      };
      boton.onclick = cerrar;
      this._cerrarTarjeta = cerrar;
      this._tarjetaDesde = performance.now(); // evita cerrarla sin querer al pasar el diálogo deprisa
    });
  },

  /* ------------------------- Accesos rápidos ------------------------- */
  abrirAcceso(id) {
    if (!HUD.visible) return;
    if (Juego.bloqueos.has('dialogo') || Juego.bloqueos.has('fundido') || Juego.bloqueos.has('tarjeta') || Juego.bloqueos.has('modal')) return;
    if (id === 'ajustes') { if (Ventana.actual) Ventana.cerrar(); this.alternarPanel('menu-pausa'); return; }
    if (this.panelAbierto) this.cerrarPanel();
    // Pulsar la tecla de la ventana abierta la cierra
    if (Ventana.abierta(id === 'correo' ? 'correo' : id)) { Ventana.cerrar(); return; }
    switch (id) {
      case 'personaje': PersonajeUI.abrir(); break;
      case 'inventario': InventarioUI.abrir(); break;
      case 'habilidades': HabilidadesUI.abrir(false); break;
      case 'misiones': MisionesUI.abrir(); break;
      case 'bestiario': BestiarioUI.abrir(); break;
      case 'correo': CorreoUI.abrir(); break;
      case 'online': RedUI.abrir(); break;
    }
  },

  alternarPanel(id) {
    if (this.panelAbierto === id) { this.cerrarPanel(); return; }
    if (this.panelAbierto) this.cerrarPanel();
    this.panelAbierto = id;
    document.getElementById(id).classList.remove('oculto');
    Juego.bloquear('panel');
  },

  cerrarPanel() {
    if (!this.panelAbierto) return;
    document.getElementById(this.panelAbierto).classList.add('oculto');
    this.panelAbierto = null;
    Juego.desbloquear('panel');
  },

  /** Teclas de los paneles (las llama el bucle principal) */
  actualizar(dt) {
    if (this._cerrarTarjeta) {
      if (Entrada.consumir('interactuar') && performance.now() - this._tarjetaDesde > 700) this._cerrarTarjeta();
      return;
    }
    if (Juego.estado !== 'mundo' || !HUD.visible) return;
    if (Juego.bloqueos.has('dialogo') || Juego.bloqueos.has('fundido') || Juego.bloqueos.has('tarjeta') || Juego.bloqueos.has('modal')) return;
    if (Entrada.consumir('pausa')) {
      if (Ventana.actual) Ventana.cerrar();
      else if (this.panelAbierto) this.cerrarPanel();
      else this.alternarPanel('menu-pausa');
    }
    if (Entrada.consumir('personaje')) this.abrirAcceso('personaje');
    if (Entrada.consumir('inventario')) this.abrirAcceso('inventario');
    if (Entrada.consumir('habilidades')) this.abrirAcceso('habilidades');
    if (Entrada.consumir('misiones')) this.abrirAcceso('misiones');
    if (Entrada.consumir('bestiario')) this.abrirAcceso('bestiario');
    if (Entrada.consumir('minimapa')) HUD.alternarMinimapa();
    if (Entrada.consumir('online')) this.abrirAcceso('online');
  },


  /* ------------------------- Menú de pausa ------------------------- */
  async opcionMenu(opcion) {
    switch (opcion) {
      case 'continuar': this.cerrarPanel(); break;
      case 'online': this.cerrarPanel(); RedUI.abrir(); break;
      case 'bestiario': this.cerrarPanel(); BestiarioUI.abrir(); break;
      case 'guardar':
        if (Juego.guardar()) Notificaciones.mostrar('Partida guardada', 'exito');
        break;
      case 'cargar': {
        if (!Guardado.existe()) { Notificaciones.mostrar('No hay ninguna partida guardada', 'aviso'); break; }
        const ok = await Modal.confirmar('¿Cargar la última partida guardada? Perderás lo que no hayas guardado.', 'Cargar');
        if (ok) { this.cerrarPanel(); Juego.continuarPartida(); }
        break;
      }
      case 'pantalla':
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.();
        break;
      case 'borrar': {
        const ok = await Modal.confirmar('¿Borrar la partida? Se perderá todo el progreso y no se puede deshacer.', 'Borrar');
        if (ok) { this.cerrarPanel(); Juego.borrarPartida(); }
        break;
      }
    }
  }
};
