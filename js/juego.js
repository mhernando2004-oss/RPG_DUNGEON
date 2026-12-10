/* =====================================================================
   JUEGO
   Estado global, bucle principal y flujo de pantallas:
   carga → (primera vez) creación → gremio (registro) → mundo libre
   Con partida guardada: carga → directamente al mundo.
   Juego.datos es TODA la partida (lo que se guarda en localStorage).
   ===================================================================== */
const Juego = {
  estado: 'carga',        // carga | creacion | mundo
  datos: null,
  canvas: null,
  ctx: null,
  escala: 3,
  t: 0,
  ultimo: 0,
  bloqueos: new Set(),    // motivos por los que el jugador no puede moverse
  horaDecorado: 19.9,     // hora fija del fondo de la creación de personaje (atardecer)
  tiempoGuardado: 0,
  tiempoReloj: 0,

  iniciar() {
    this.canvas = document.getElementById('lienzo');
    this.ctx = this.canvas.getContext('2d');
    this.redimensionar();
    Superpuesto.iniciar();
    this.redimensionar();
    window.addEventListener('resize', () => this.redimensionar());
    // Al cambiar de monitor/zoom cambia el devicePixelRatio
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener?.('change', () => this.redimensionar());

    Audio.iniciar();
    Ventana.iniciar();
    Misiones.iniciar();
    Logros.iniciar();
    Dialogo.iniciar();
    HUD.iniciar();
    Minimapa.iniciar();
    Creacion.iniciar();
    EscenaLore.iniciar();
    Paneles.iniciar();

    // Guardado al cerrar o cambiar de pestaña
    window.addEventListener('beforeunload', () => this.guardar(true));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.guardar(true); });

    requestAnimationFrame((ts) => { this.ultimo = ts; this.bucle(ts); });
  },

  /** Tras la pantalla de carga: partida guardada → al mundo; si no, crear personaje */
  arrancar() {
    const datos = Guardado.existe() ? Guardado.cargar() : null;
    if (datos) {
      this.datos = this.completarDatos(datos);
      this.entrarAlMundo();
    } else {
      this.nuevaPartida();
    }
  },

  /** Fondo animado de la creación de personaje: el Claro al atardecer */
  mostrarDecorado() {
    Mundo.modoDecorado = true;
    Mundo.jugador = null;
    Mundo.cargarMapa('claro');
    Camara.centrar(Mundo.mapa.anchoPx / 2, Mundo.mapa.altoPx / 2, Mundo.mapa);
  },

  /**
   * Zoom entero en píxeles REALES de la pantalla (teniendo en cuenta el
   * devicePixelRatio) para que cada píxel del mundo sea un cuadrado nítido.
   * Se busca que la vista mida unos VISTA_ANCHO × VISTA_ALTO píxeles del mundo.
   */
  redimensionar() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth, h = window.innerHeight;
    const dw = Math.round(w * dpr), dh = Math.round(h * dpr);
    this.escala = Math.max(1, Math.round(Math.min(dw / CONFIG.VISTA_ANCHO, dh / CONFIG.VISTA_ALTO)));
    const ancho = Math.ceil(dw / this.escala), alto = Math.ceil(dh / this.escala);
    this.canvas.width = ancho;
    this.canvas.height = alto;
    this.escalaCSS = this.escala / dpr;               // píxeles CSS por píxel del mundo
    this.canvas.style.width = ancho * this.escalaCSS + 'px';
    this.canvas.style.height = alto * this.escalaCSS + 'px';
    this.ctx.imageSmoothingEnabled = false;
    Camara.redimensionar(ancho, alto);
    if (Superpuesto.canvas) Superpuesto.redimensionar(w, h, dpr);
  },

  /** Convierte coordenadas del mundo a píxeles CSS de pantalla (para el HTML superpuesto) */
  aPantalla(wx, wy) {
    const v = Camara.vista, q = Iso.p(wx, wy);
    return { x: (q.x - v.x) * this.escalaCSS, y: (q.y - v.y) * this.escalaCSS };
  },

  /** Punto a 'h' píxeles de altura sobre los pies (x, y) → píxeles CSS */
  aPantallaAlto(wx, wy, h) {
    const p = this.aPantalla(wx, wy);
    p.y -= h * this.escalaCSS;
    return p;
  },

  /** Y al revés: de píxeles CSS (ratón) a coordenadas del mundo */
  aMundo(px, py) {
    const v = Camara.vista;
    return Iso.inv(px / this.escalaCSS + v.x, py / this.escalaCSS + v.y);
  },

  bloquear(motivo) { this.bloqueos.add(motivo); },
  desbloquear(motivo) { this.bloqueos.delete(motivo); },
  puedeMover() { return this.estado === 'mundo' && this.bloqueos.size === 0 && !Mundo.transicionando; },

  /* ------------------------- Bucle principal ------------------------- */
  bucle(ts) {
    const dtReal = Math.min(0.05, (ts - this.ultimo) / 1000);
    this.ultimo = ts;
    // Parón al golpear y cámara lenta: el mundo va más despacio, la interfaz no
    const dt = dtReal * Accion.escalaTiempo(dtReal);
    this.t += dt;
    Camara.actualizarTemblor(dtReal);

    // Reloj del juego (se detiene con el menú abierto)
    if (this.datos && this.estado === 'mundo' && !this.bloqueos.has('panel') && !this.bloqueos.has('modal')) {
      const m = this.datos.mundo;
      m.hora += dt / CONFIG.DURACION_HORA;
      if (m.hora >= 24) { m.hora -= 24; m.dia++; }
    }

    Mundo.actualizar(dt, this.t);
    Accion.actualizarSiempre(dt);
    Dialogo.actualizar(dtReal);
    EscenaLore.actualizar(dtReal);
    Creacion.actualizar(dtReal);
    Paneles.actualizar(dtReal);
    Superpuesto.actualizar(dt);
    Red.actualizar(dtReal);

    Mundo.dibujar(this.ctx, this.t);
    Superpuesto.dibujar();
    Mundo.actualizarAviso();
    if (HUD.visible) Minimapa.dibujar(this.t);

    this.tiempoReloj -= dt;
    if (this.tiempoReloj <= 0) {
      this.tiempoReloj = 0.5; HUD.actualizarReloj();
      // Mundo compartido: en cuanto se puede jugar, se entra solo (y se reconecta si se cae)
      if (this.estado === 'mundo' && this.datos && this.datos.flags.registrado) Red.mantenerMundo();
    }

    // Autoguardado
    this.tiempoGuardado += dt;
    if (this.tiempoGuardado >= CONFIG.AUTOGUARDADO_CADA) { this.tiempoGuardado = 0; this.guardar(true); }

    Entrada.finFotograma();
    requestAnimationFrame((t) => this.bucle(t));
  },

  /* ------------------------- Pantallas ------------------------- */
  /** Primera vez: hoja de registro y, al terminar, directamente al Gremio */
  async nuevaPartida() {
    this.estado = 'creacion';
    this.mostrarDecorado();
    const eleccion = await Creacion.abrir();
    this.datos = this.crearDatos(eleccion);

    // Aparece en el gremio, frente a la recepcionista
    await Paneles.fundido(() => {
      Mundo.modoDecorado = false;
      Mundo.crearJugador();
      const inicio = MAPAS.gremio.inicio;
      Mundo.cargarMapa('gremio', inicio.x, inicio.y, inicio.dir);
      this.estado = 'mundo';
    });
    Paneles.mostrarNombreZona(Mundo.mapa.nombre);
    await Util.esperar(600);
    this.guardar(true);
    await Dialogo.abrir('registro');
  },

  continuarPartida() {
    const datos = Guardado.cargar();
    if (!datos) { Notificaciones.mostrar('No se pudo cargar la partida', 'aviso'); return; }
    if (Ventana.actual) return;
    this.datos = this.completarDatos(datos);
    Dialogo.abierto && Dialogo.cerrar();
    this.entrarAlMundo();
  },

  entrarAlMundo() {
    this.bloqueos.clear();
    this.estado = 'mundo';
    Mundo.modoDecorado = false;
    Mundo.crearJugador();
    const m = this.datos.mundo;
    // Si se guardó dentro de la Torre, se aparece frente a su puerta
    if (m.mapa === 'torre' || !MAPAS[m.mapa]) Object.assign(m, { mapa: 'claro', ...MAPAS.claro.puntos.frenteTorre, dir: 'abajo' });
    Mundo.cargarMapa(m.mapa, m.x, m.y, m.dir);
    Paneles.mostrarNombreZona(Mundo.mapa.nombre);
    if (this.datos.flags.registrado) {
      HUD.mostrar();
      Notificaciones.mostrar('¡Hola de nuevo, ' + this.datos.jugador.nombre + '!', 'info');
      Correo.enviarPlantilla('bienvenida');
      Correo.comprobarDiaria();
      Misiones.comprobarDiarias();
      Logros.programar();
    } else {
      // Se cerró el juego a mitad del registro: se repite la escena
      const inicio = MAPAS.gremio.inicio;
      Mundo.cargarMapa('gremio', inicio.x, inicio.y, inicio.dir);
      setTimeout(() => Dialogo.abrir('registro'), 700);
    }
  },

  /** Crea la partida nueva a partir de la hoja de registro */
  crearDatos({ nombre, clase, apariencia }) {
    const stats = { ...CLASES[clase].stats };
    const inicio = MAPAS.gremio.inicio;
    return this.completarDatos({
      version: CONFIG.VERSION_GUARDADO,
      creadoEn: Date.now(),
      jugador: {
        nombre, clase, apariencia,
        nivel: 1, xp: 0, oro: CONFIG.ORO_INICIAL,
        rango: 'F', titulo: TITULO_INICIAL,
        stats, vida: stats.vida, mana: stats.mana
      },
      mundo: { mapa: 'gremio', x: inicio.x, y: inicio.y, dir: inicio.dir, hora: CONFIG.HORA_INICIAL, dia: 1 },
      flags: { registrado: false },
      records: { pisoMaximo: 0 },
      npcsHablados: {}
    });
  },

  /** Añade los campos de las fases 2-5 (sirve también para partidas antiguas) */
  completarDatos(d) {
    const j = d.jugador;
    const def = (obj, clave, valor) => { if (obj[clave] === undefined) obj[clave] = valor; };
    def(j, 'atributos', { fuerza: 0, agilidad: 0, inteligencia: 0, vitalidad: 0 });
    def(j, 'puntosAtributo', 0);
    def(j, 'puntosHabilidad', Math.max(0, j.nivel - 1));
    def(j, 'habilidades', {});
    // Todas las clases empiezan con su primera habilidad activa aprendida
    for (const [id, h] of Object.entries(HABILIDADES)) if (h.inicial && h.clase === j.clase && !j.habilidades[id]) j.habilidades[id] = 1;
    def(j, 'buffs', []);
    // Elixires: antes duraban "combates", ahora segundos
    for (const b of j.buffs) if (b.restante === undefined) { b.restante = (b.restantes || 1) * 45; delete b.restantes; }
    def(j, 'titulos', []);
    def(j, 'capacidad', CAPACIDAD_INICIAL);
    if (!j.equipo) {
      j.equipo = {};
      for (const h of HUECOS_EQUIPO) j.equipo[h.id] = null;
      for (const [hueco, id] of Object.entries(EQUIPO_INICIAL[j.clase])) j.equipo[hueco] = Items.crear(id, { rareza: 'comun' });
    }
    if (!j.inventario) j.inventario = INVENTARIO_INICIAL.map(([id, n]) => Items.crear(id, { cantidad: n }));
    def(j, 'mascotas', { tiene: {}, activa: null });
    def(d, 'almacen', { items: [], capacidad: CAPACIDAD_ALMACEN });
    def(d, 'correo', []);
    def(d, 'cartasEnviadas', {});
    def(d, 'ultimaDiaria', null);
    def(d, 'misiones', { activas: {}, completadas: {}, seguida: null, diarias: {} });
    def(d, 'puntosGremio', 0);
    def(d, 'bestiario', {});
    def(d, 'logros', {});
    def(d, 'estadisticas', {});
    def(d, 'torre', { pisoActual: 0 });
    def(d, 'flags', {});
    def(d, 'records', { pisoMaximo: 0 });
    def(d, 'npcsHablados', {});
    return d;
  },

  guardar(silencioso) {
    if (!this.datos || this.estado !== 'mundo') return false;
    const ok = Guardado.guardar(this.datos);
    if (!ok && !silencioso) Notificaciones.mostrar('No se pudo guardar (¿almacenamiento lleno o bloqueado?)', 'aviso');
    return ok;
  },

  borrarPartida() {
    Guardado.borrar();
    if (Ventana.actual) Ventana.cerrar();
    this.datos = null;
    this.bloqueos.clear();
    HUD.ocultar();
    Notificaciones.mostrar('Partida borrada', 'info');
    this.nuevaPartida();
  },

  /** Variables para los textos de diálogo */
  valoresTexto() {
    const d = this.datos;
    if (!d) return {};
    const j = d.jugador;
    const rango = RANGOS.find(r => r.letra === j.rango) || RANGOS[0];
    return {
      nombre: j.nombre, clase: CLASES[j.clase].nombre, rango: j.rango, nombreRango: rango.nombre,
      oro: j.oro, recordGremio: Math.max(RECORD_GREMIO_INICIAL, d.records.pisoMaximo),
      recordPersonal: d.records.pisoMaximo, precioPosada: CONFIG.PRECIO_POSADA,
      pisoContinuar: Math.max(1, Math.min(d.records.pisoMaximo, TORRE.pisosDisponibles)),
      misionPrincipal: this.textoMisionPrincipal()
    };
  },

  /** Lo que dice Mirella sobre la misión principal en curso */
  textoMisionPrincipal() {
    if (!this.datos || !this.datos.misiones) return '';
    const ids = Object.keys(MISIONES).filter(id => MISIONES[id].tipo === 'principal');
    const activa = ids.find(id => ['activa', 'lista'].includes(Misiones.estado(id)));
    if (activa) return 'Tu misión ahora: «' + MISIONES[activa].nombre + '». ' + MISIONES[activa].descripcion;
    const disponible = ids.find(id => Misiones.estado(id) === 'disponible');
    if (disponible) {
      const d = MISIONES[disponible];
      const quien = d.dador === 'recepcionista' ? 'yo misma' : (NPCS.find(n => n.id === d.dador) || {}).nombre || 'alguien del pueblo';
      return 'Hay alguien esperándote: «' + d.nombre + '». Te lo encarga ' + quien + '.';
    }
    if (ids.every(id => Misiones.estado(id) === 'completada')) return 'El Prólogo ha terminado, ' + this.datos.jugador.nombre + '. Lo que venga ahora se escribirá fuera de esta Torre. Y tu nombre ya está en la placa.';
    return 'Ahora mismo no tengo nada para ti. Sigue subiendo la Torre.';
  }
};
