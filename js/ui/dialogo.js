/* =====================================================================
   SISTEMA DE DIÁLOGOS
   Caja de texto con retrato, nombre, efecto máquina de escribir y
   respuestas a elegir. Lee la estructura de datos/dialogos.js.
   Controles: E / Espacio / clic → avanzar (o completar el texto)
              ↑ ↓ / W S → elegir respuesta · 1-9 → respuesta directa
   ===================================================================== */
const Dialogo = {
  abierto: false,
  def: null,
  nodo: null,
  paginas: [],
  pagina: 0,
  texto: '',
  mostrados: 0,
  opciones: null,
  seleccion: 0,
  resolver: null,
  contexto: null,
  accionesPendientes: [],

  iniciar() {
    document.querySelector('#dialogo .dialogo-caja').addEventListener('click', (e) => {
      if (e.target.closest('.opcion-dialogo')) return;
      this.avanzar();
    });
  },

  /** Abre un diálogo de datos/dialogos.js. Devuelve una promesa al cerrarse. */
  abrir(id, contexto = {}) {
    const def = DIALOGOS[id];
    if (!def) { console.warn('Diálogo no encontrado:', id); return Promise.resolve(); }
    return this.empezar(def, contexto);
  },

  /** Diálogo de una sola frase (NPCs ambientales) */
  abrirFrase(npc, texto) {
    const def = { hablante: npc.id, inicio: 'a', nodos: { a: { texto: [texto], fin: true } } };
    return this.empezar(def, { npc });
  },

  empezar(def, contexto) {
    this.def = def;
    this.contexto = contexto;
    this.abierto = true;
    Juego.bloquear('dialogo');
    document.body.classList.add('hablando');
    document.getElementById('dialogo').classList.remove('oculto');
    this.mostrarHablante(def.hablante, contexto);
    this.irANodo(def.inicio);
    return new Promise(r => { this.resolver = r; });
  },

  mostrarHablante(hablante, contexto) {
    const nombre = document.getElementById('dialogo-nombre');
    const marco = document.getElementById('dialogo-marco-retrato');
    const lienzo = document.getElementById('dialogo-retrato');
    let npcDef = null;
    if (typeof hablante === 'string') npcDef = NPCS.find(n => n.id === hablante);
    if (!npcDef && contexto.npc) npcDef = contexto.npc.def;

    if (npcDef) {
      nombre.textContent = npcDef.nombre;
      marco.classList.remove('oculto');
      marco.classList.toggle('retrato-pintado', !!(npcDef.retrato && Atlas.existe(npcDef.retrato)));
      if (npcDef.retrato && Atlas.existe(npcDef.retrato)) {
        // Retrato dibujado a mano (pack de retratos de Snakerser)
        const ctx = lienzo.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, lienzo.width, lienzo.height);
        Atlas.dibujar(ctx, npcDef.retrato, 0, 0, { escala: lienzo.width / 64 });
      } else Sprites.retrato(lienzo, npcDef.apariencia, { accesorios: npcDef.accesorios, clase: npcDef.clase });
    } else if (hablante && typeof hablante === 'object') {
      marco.classList.remove('retrato-pintado');
      nombre.textContent = hablante.nombre;
      marco.classList.remove('oculto');
      const ctx = lienzo.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      Pixel.dibujarIcono(ctx, hablante.icono || 'estrella', 8, 8, 4);
    } else {
      nombre.textContent = '';
      marco.classList.add('oculto');
    }
    nombre.classList.toggle('oculto', !nombre.textContent);
  },

  irANodo(id) {
    const nodo = this.def.nodos[id];
    if (!nodo) { this.cerrar(); return; }
    this.nodo = nodo;
    this.paginas = nodo.texto || [''];
    this.pagina = 0;
    this.mostrarPagina();
  },

  mostrarPagina() {
    this.texto = Util.rellenarTexto(this.paginas[this.pagina], Juego.valoresTexto());
    this.mostrados = 0;
    this.opciones = null;
    document.getElementById('dialogo-texto').textContent = '';
    document.getElementById('dialogo-opciones').innerHTML = '';
    document.getElementById('dialogo-continuar').classList.add('oculto');
  },

  get escribiendo() { return this.mostrados < this.texto.length; },

  actualizar(dt) {
    if (!this.abierto) return;
    if (this.escribiendo) {
      // Pausa un poco en signos de puntuación para dar ritmo
      const anterior = this.texto[Math.floor(this.mostrados) - 1];
      const ritmo = /[.!?…]/.test(anterior) ? 0.35 : /[,;:]/.test(anterior) ? 0.6 : 1;
      const vel = { lento: 0.6, normal: 1, rapido: 2.2 }[Audio.ajustes.texto] || 1;
      this.mostrados = Math.min(this.texto.length, this.mostrados + dt * CONFIG.VELOCIDAD_TEXTO * ritmo * vel);
      document.getElementById('dialogo-texto').textContent = this.texto.slice(0, Math.floor(this.mostrados));
      if (!this.escribiendo) this.alTerminarPagina();
    }

    // Controles
    if (this.opciones) {
      if (Entrada.consumir('arriba')) this.seleccionar(this.seleccion - 1);
      if (Entrada.consumir('abajo')) this.seleccionar(this.seleccion + 1);
      for (let i = 1; i <= this.opciones.length; i++) if (Entrada.consumir('opcion' + i)) { this.elegir(i - 1); return; }
    }
    if (Entrada.consumir('interactuar')) this.avanzar();
  },

  alTerminarPagina() {
    const ultima = this.pagina >= this.paginas.length - 1;
    if (ultima && this.nodo.opciones) this.mostrarOpciones();
    else document.getElementById('dialogo-continuar').classList.remove('oculto');
  },

  avanzar() {
    if (!this.abierto) return;
    if (this.escribiendo) {
      this.mostrados = this.texto.length;
      document.getElementById('dialogo-texto').textContent = this.texto;
      this.alTerminarPagina();
      return;
    }
    if (this.opciones) { this.elegir(this.seleccion); return; }
    if (this.pagina < this.paginas.length - 1) { this.pagina++; this.mostrarPagina(); return; }
    this.terminarNodo(this.nodo);
  },

  mostrarOpciones() {
    // Solo las opciones cuya condición se cumple
    this.opciones = this.nodo.opciones.filter(op => !op.condicion || (CONDICIONES[op.condicion] && CONDICIONES[op.condicion]()));
    this.seleccion = 0;
    const caja = document.getElementById('dialogo-opciones');
    caja.innerHTML = '';
    this.opciones.forEach((op, i) => {
      const b = document.createElement('button');
      b.className = 'opcion-dialogo';
      b.innerHTML = `<span class="num">${i + 1}.</span>`;
      b.appendChild(document.createTextNode(Util.rellenarTexto(op.texto, Juego.valoresTexto())));
      b.addEventListener('click', (e) => { e.stopPropagation(); this.elegir(i); });
      b.addEventListener('mouseenter', () => this.seleccionar(i));
      caja.appendChild(b);
    });
    this.seleccionar(0);
  },

  seleccionar(i) {
    if (!this.opciones) return;
    this.seleccion = (i + this.opciones.length) % this.opciones.length;
    document.querySelectorAll('.opcion-dialogo').forEach((b, j) => b.classList.toggle('seleccionada', j === this.seleccion));
  },

  elegir(i) {
    const op = this.opciones[i];
    this.opciones = null;
    this.terminarNodo(op);
  },

  /** Ejecuta la acción de un nodo u opción y decide a dónde ir */
  terminarNodo(n) {
    if (n.accion) this.accionesPendientes.push([n.accion, n.param]);
    if (n.ir && !n.fin) {
      // Las acciones de nodos intermedios se ejecutan al momento
      this.ejecutarPendientes();
      this.irANodo(n.ir);
    } else {
      this.cerrar();
    }
  },

  ejecutarPendientes() {
    const lista = this.accionesPendientes;
    this.accionesPendientes = [];
    return lista.reduce((p, [a, param]) => p.then(() => ejecutarAccion(a, param, this.contexto)), Promise.resolve());
  },

  async cerrar() {
    this.abierto = false;
    document.getElementById('dialogo').classList.add('oculto');
    document.body.classList.remove('hablando');
    Entrada.limpiar();
    const r = this.resolver;
    this.resolver = null;
    // Las acciones finales (p. ej. la licencia) se ejecutan con el diálogo ya cerrado.
    // Si una acción abre otro diálogo, el bloqueo se mantiene.
    await this.ejecutarPendientes();
    if (!this.abierto) Juego.desbloquear('dialogo');
    if (r) r();
  }
};
