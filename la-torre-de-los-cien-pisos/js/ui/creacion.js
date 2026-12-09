/* =====================================================================
   CREACIÓN DE PERSONAJE
   Nombre (3-16 caracteres), apariencia con vista previa en tiempo real,
   clase inicial, botón Aleatorio y "Unirse al Gremio".
   Creacion.abrir() devuelve una promesa con los datos elegidos.
   ===================================================================== */
const Creacion = {
  sel: null,          // índices elegidos
  clase: 'guerrero',
  dirVista: 0,        // 0 abajo, 1 izquierda, 2 arriba, 3 derecha
  caminando: true,
  tiempo: 0,
  resolver: null,
  activa: false,
  DIRS: ['abajo', 'izquierda', 'arriba', 'derecha'],
  // Letras (con acentos y ñ), números, espacios, guion y guion bajo
  PATRON_NOMBRE: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñÇç0-9 _-]+$/,

  iniciar() {
    this.sel = { ...APARIENCIA.porDefecto };
    this.crearPaleta('paleta-piel', APARIENCIA.pieles, 'piel');
    this.crearPaleta('paleta-pelo', APARIENCIA.coloresPelo, 'pelo');
    this.crearPaleta('paleta-ojos', APARIENCIA.coloresOjos, 'ojos');
    this.crearPaleta('paleta-ropa', APARIENCIA.coloresRopa, 'ropa');
    this.crearClases();

    document.getElementById('peinado-ant').onclick = () => this.cambiarPeinado(-1);
    document.getElementById('peinado-sig').onclick = () => this.cambiarPeinado(1);
    document.getElementById('girar-izq').onclick = () => { this.dirVista = (this.dirVista + 1) % 4; };
    document.getElementById('girar-der').onclick = () => { this.dirVista = (this.dirVista + 3) % 4; };
    document.getElementById('alternar-paso').onclick = (e) => {
      this.caminando = !this.caminando;
      e.target.textContent = this.caminando ? 'Quieto' : 'Caminar';
    };
    document.getElementById('boton-aleatorio').onclick = () => this.aleatorio();
    document.getElementById('boton-unirse').onclick = () => this.confirmar();
    const entrada = document.getElementById('entrada-nombre');
    entrada.addEventListener('input', () => this.validarNombre(false));
    entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.confirmar(); });
  },

  abrir() {
    this.activa = true;
    this.refrescarTodo();
    document.getElementById('alternar-paso').textContent = this.caminando ? 'Quieto' : 'Caminar';
    document.getElementById('pantalla-creacion').classList.remove('oculto');
    setTimeout(() => { if (!Util.esTactil()) document.getElementById('entrada-nombre').focus(); }, 50);
    return new Promise(r => { this.resolver = r; });
  },

  cerrar() {
    this.activa = false;
    document.getElementById('pantalla-creacion').classList.add('oculto');
  },

  /* ------------------------- Construcción de la UI ------------------------- */
  crearPaleta(idContenedor, colores, clave) {
    const cont = document.getElementById(idContenedor);
    cont.innerHTML = '';
    colores.forEach((color, i) => {
      const b = document.createElement('button');
      b.className = 'muestra';
      b.style.background = color;
      b.title = color;
      b.setAttribute('aria-label', clave + ' ' + (i + 1));
      b.onclick = () => { this.sel[clave] = i; this.refrescarTodo(); };
      cont.appendChild(b);
    });
  },

  crearClases() {
    const cont = document.getElementById('lista-clases');
    cont.innerHTML = '';
    for (const c of Object.values(CLASES)) {
      const b = document.createElement('button');
      b.className = 'tarjeta-clase';
      b.dataset.clase = c.id;
      b.innerHTML = `<img data-icono="${c.icono}" alt="">${c.nombre}`;
      b.onclick = () => { this.clase = c.id; this.refrescarTodo(); };
      cont.appendChild(b);
    }
    Pixel.aplicarIconos(cont);
  },

  cambiarPeinado(delta) {
    const n = APARIENCIA.peinados.length;
    this.sel.peinado = (this.sel.peinado + delta + n) % n;
    this.refrescarTodo();
  },

  refrescarTodo() {
    const marcar = (id, indice) => document.querySelectorAll(`#${id} .muestra`).forEach((b, i) => b.classList.toggle('activa', i === indice));
    marcar('paleta-piel', this.sel.piel);
    marcar('paleta-pelo', this.sel.pelo);
    marcar('paleta-ojos', this.sel.ojos);
    marcar('paleta-ropa', this.sel.ropa);
    document.getElementById('peinado-nombre').textContent = APARIENCIA.peinados[this.sel.peinado].nombre;
    document.querySelectorAll('.tarjeta-clase').forEach(b => b.classList.toggle('activa', b.dataset.clase === this.clase));

    const c = CLASES[this.clase];
    let html = `<p>${c.descripcion}</p>`;
    for (const [clave, info] of Object.entries(ESTADISTICAS)) {
      const v = c.stats[clave];
      html += `<div class="estadistica"><span>${info.nombre}</span><div class="pista"><div class="valor" style="width:${Math.min(100, v / info.maximo * 100)}%"></div></div><span class="numero">${v}${info.sufijo || ''}</span></div>`;
    }
    document.getElementById('detalle-clase').innerHTML = html;
  },

  /** Apariencia en formato de partida (colores reales) */
  apariencia() {
    return {
      piel: APARIENCIA.pieles[this.sel.piel],
      pelo: APARIENCIA.coloresPelo[this.sel.pelo],
      peinado: APARIENCIA.peinados[this.sel.peinado].id,
      ojos: APARIENCIA.coloresOjos[this.sel.ojos],
      ropa: APARIENCIA.coloresRopa[this.sel.ropa]
    };
  },

  aleatorio() {
    this.sel = {
      piel: Util.aleatorioEntero(0, APARIENCIA.pieles.length - 1),
      peinado: Util.aleatorioEntero(0, APARIENCIA.peinados.length - 1),
      pelo: Util.aleatorioEntero(0, APARIENCIA.coloresPelo.length - 1),
      ojos: Util.aleatorioEntero(0, APARIENCIA.coloresOjos.length - 1),
      ropa: Util.aleatorioEntero(0, APARIENCIA.coloresRopa.length - 1)
    };
    this.clase = Util.elegir(Object.keys(CLASES));
    const entrada = document.getElementById('entrada-nombre');
    if (!entrada.value.trim()) {
      const nombres = ['Aria', 'Kael', 'Lyra', 'Toren', 'Mira', 'Ivo', 'Nara', 'Rook', 'Elian', 'Sasha', 'Bruno', 'Yuna', 'Darek', 'Iris'];
      entrada.value = Util.elegir(nombres);
      this.validarNombre(false);
    }
    this.refrescarTodo();
  },

  /** Devuelve el error del nombre o null si es válido */
  errorNombre(nombre) {
    if (!nombre) return 'Escribe un nombre para tu aventurero.';
    if (nombre.length < 3) return 'El nombre debe tener al menos 3 caracteres.';
    if (nombre.length > 16) return 'El nombre no puede pasar de 16 caracteres.';
    if (!this.PATRON_NOMBRE.test(nombre)) return 'Solo letras, números, espacios, guiones y guiones bajos.';
    return null;
  },

  validarNombre(mostrarVacio) {
    const entrada = document.getElementById('entrada-nombre');
    const nombre = entrada.value.trim().replace(/\s+/g, ' ');
    document.getElementById('contador-nombre').textContent = nombre.length + '/16';
    const error = this.errorNombre(nombre);
    const mostrar = error && (mostrarVacio || nombre.length > 0);
    document.getElementById('error-nombre').textContent = mostrar ? error : '';
    entrada.classList.toggle('invalido', !!mostrar);
    return error ? null : nombre;
  },

  confirmar() {
    const nombre = this.validarNombre(true);
    if (!nombre) { document.getElementById('entrada-nombre').focus(); return; }
    this.cerrar();
    const r = this.resolver; this.resolver = null;
    if (r) r({ nombre, clase: this.clase, apariencia: this.apariencia() });
  },

  /** Vista previa animada (la llama el bucle principal) */
  actualizar(dt) {
    if (!this.activa) return;
    this.tiempo += dt;
    const lienzo = document.getElementById('vista-previa');
    Creacion.dibujarVista(lienzo, this.apariencia(), this.clase, this.DIRS[this.dirVista], this.caminando ? Math.floor(this.tiempo * 6) % 4 : 0);
  },

  /** Dibuja un personaje sobre una losita de hierba (se usa también en el panel de personaje) */
  dibujarVista(lienzo, ap, clase, dir, fotograma, jugador) {
    const ctx = lienzo.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    // plataforma
    Pixel.elipse(ctx, 20, 37, 15, 5, P.contorno);
    Pixel.elipse(ctx, 20, 36, 14, 4, P.hierbaOscura);
    Pixel.elipse(ctx, 20, 35, 13, 3, P.hierba);
    if (CONFIG.ESCARCHA) { Pixel.rect(ctx, 12, 33, 5, 1, P.nieve); Pixel.rect(ctx, 25, 34, 4, 1, P.nieve); }
    Pixel.sombra(ctx, 20, 35, 6, 2);
    const sprite = Sprites.obtener(ap, { dir, fotograma, clase, equipo: jugador ? Sprites.equipoDe(jugador) : null });
    ctx.drawImage(sprite, 10, 12);
  }
};
