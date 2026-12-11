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
    try {
      if (enMedio) await enMedio();
    } finally {
      // Pase lo que pase (incluso un error al cargar un mapa) la pantalla vuelve a verse
      await Util.esperar(120);
      f.classList.remove('activo');
      await Util.esperar(300);
      Juego.desbloquear('fundido');
    }
  },

  mostrarNombreZona(nombre, subtitulo) {
    const el = document.getElementById('nombre-zona');
    document.getElementById('nombre-zona-texto').textContent = nombre;
    const et = document.getElementById('nombre-zona-etiqueta');
    if (et) et.textContent = (Torre.dentro() || (Mundo.mapa && Mundo.mapa.id === 'cumbre')) ? 'La Torre de los Cien Pisos' : (Mundo.mapa && Mundo.mapa.exterior ? 'Valdoria' : 'Interior');
    const sub = document.getElementById('nombre-zona-sub');
    sub.textContent = subtitulo || '';
    sub.classList.toggle('oculto', !subtitulo);
    el.classList.add('oculto');
    void el.offsetWidth; // reinicia la animación
    el.classList.remove('oculto');
    clearTimeout(this._zona);
    this._zona = setTimeout(() => el.classList.add('oculto'), 4200);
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
    if (Ventana.abierta(id === 'mapa' ? 'mapaMundo' : id)) { Ventana.cerrar(); return; }
    switch (id) {
      case 'personaje': PersonajeUI.abrir(); break;
      case 'inventario': InventarioUI.abrir(); break;
      case 'habilidades': HabilidadesUI.abrir(false); break;
      case 'misiones': MisionesUI.abrir(); break;
      case 'bestiario': BestiarioUI.abrir(); break;
      case 'correo': CorreoUI.abrir(); break;
      case 'online': RedUI.abrir(); break;
      case 'mascotas': MascotasUI.abrir(); break;
      case 'mapa': MapaMundo.abrir(false); break;
    }
  },

  alternarPanel(id) {
    if (this.panelAbierto === id) { this.cerrarPanel(); return; }
    if (this.panelAbierto) this.cerrarPanel();
    this.panelAbierto = id;
    if (id === 'menu-pausa') this.prepararMenu();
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
    if (Entrada.consumir('mascotas')) this.abrirAcceso('mascotas');
  },


  /* ------------------------- Menú de pausa ------------------------- */
  /** Rellena el Menú de juego con tu personaje (figura grande, nivel y clase) */
  prepararMenu() {
    const d = Juego.datos;
    document.getElementById('mj-ajustes').classList.add('oculto');
    if (!d || !d.jugador.equipo) return;
    const j = d.jugador;
    document.getElementById('mj-nivel').textContent = j.nivel;
    document.getElementById('mj-nombre').textContent = j.nombre;
    document.getElementById('mj-clase').textContent = CLASES[j.clase].nombre + ' · Rango ' + j.rango + (j.titulo ? ' · «' + j.titulo + '»' : '');
    const c = document.getElementById('mj-figura'), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    const spr = Sprites.obtener(j.apariencia, { dir: 'abajo', fotograma: 0, clase: j.clase, equipo: Sprites.equipoDe(j) });
    const esc = Math.floor(Math.min(c.width / spr.width, c.height / spr.height));
    ctx.drawImage(spr, Math.round((c.width - spr.width * esc) / 2), Math.round((c.height - spr.height * esc) / 2), spr.width * esc, spr.height * esc);
    // La mascota a sus pies
    const m = Mascotas.activa();
    if (m) ctx.drawImage(Mascotas.sprite(m), c.width - 40, c.height - 34, 36, 33);
  },

  /** Abre una ventana desde el menú (cerrando el menú antes) */
  desdeMenu(fn) { this.cerrarPanel(); fn(); },

  async opcionMenu(opcion) {
    switch (opcion) {
      case 'logros': this.desdeMenu(() => { BestiarioUI.abrir(); Ventana.actual.pestana = 'logros'; Ventana.refrescar(); }); break;
      case 'correo': this.desdeMenu(() => CorreoUI.abrir()); break;
      case 'records': {
        const r = Juego.datos.records;
        Notificaciones.mostrar('Tu récord: piso ' + (r.pisoMaximo || 0) + ' de ' + TORRE.pisosDisponibles + (Juego.datos.flags.tutorialCompletado ? ' · Tutorial completado' : ''), 'info');
        break;
      }
      case 'personaje': this.desdeMenu(() => PersonajeUI.abrir()); break;
      case 'inventario': this.desdeMenu(() => InventarioUI.abrir()); break;
      case 'habilidades': this.desdeMenu(() => HabilidadesUI.abrir(false)); break;
      case 'mascotas': this.desdeMenu(() => MascotasUI.abrir()); break;
      case 'mapa': this.desdeMenu(() => MapaMundo.abrir(false)); break;
      case 'misiones': this.desdeMenu(() => MisionesUI.abrir()); break;
      case 'tutorial': this.desdeMenu(() => { Juego.datos.flags.tutorialVisto = false; Tutorial.bienvenida(); }); break;
      case 'jugadores': this.desdeMenu(() => RedUI.abrir()); break;
      case 'novedades': this.desdeMenu(() => Actualizaciones.abrirVentana()); break;
      case 'ajustes': case 'controles':
        document.getElementById('mj-ajustes').classList.toggle('oculto');
        break;
      case 'huir': {
        if (!Torre.dentro()) { Notificaciones.mostrar('Solo puedes huir cuando estás dentro de la Torre', 'info'); break; }
        const ok = await Modal.confirmar('¿Huir de la Torre? Volverás al Claro y perderás el 10 % de tu oro.', 'Huir');
        if (!ok) break;
        const j = Juego.datos.jugador, perdida = Math.floor(j.oro * 0.1);
        j.oro -= perdida;
        this.cerrarPanel();
        await Torre.salir('portal');
        if (perdida) Notificaciones.mostrar('-' + perdida + ' oro al huir', 'oro');
        HUD.actualizar();
        break;
      }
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
