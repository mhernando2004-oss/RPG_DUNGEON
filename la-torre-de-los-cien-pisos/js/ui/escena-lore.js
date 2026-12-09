/* =====================================================================
   ESCENA DE LORE
   Pantallas de texto con efecto máquina de escribir antes de aparecer
   en el gremio. EscenaLore.reproducir(lineas) → promesa.
   ===================================================================== */
const EscenaLore = {
  activa: false,
  lineas: [],
  indice: 0,
  mostrados: 0,
  resolver: null,

  iniciar() {
    const pantalla = document.getElementById('escena-lore');
    pantalla.addEventListener('click', (e) => { if (e.target.id !== 'lore-saltar') this.avanzar(); });
    document.getElementById('lore-saltar').addEventListener('click', () => this.terminar());
  },

  reproducir(lineas) {
    this.lineas = lineas;
    this.indice = 0;
    this.mostrados = 0;
    this.activa = true;
    document.getElementById('escena-lore').classList.remove('oculto');
    this.pintar();
    return new Promise(r => { this.resolver = r; });
  },

  get textoActual() { return this.lineas[this.indice] || ''; },

  pintar() {
    document.getElementById('lore-texto').textContent = this.textoActual.slice(0, Math.floor(this.mostrados));
    document.getElementById('lore-continuar').style.visibility = this.mostrados >= this.textoActual.length ? 'visible' : 'hidden';
  },

  actualizar(dt) {
    if (!this.activa) return;
    if (this.mostrados < this.textoActual.length) {
      this.mostrados = Math.min(this.textoActual.length, this.mostrados + dt * CONFIG.VELOCIDAD_TEXTO * 0.8);
      this.pintar();
    }
    if (Entrada.consumir('interactuar')) this.avanzar();
    if (Entrada.consumir('pausa')) this.terminar();
  },

  avanzar() {
    if (!this.activa) return;
    if (this.mostrados < this.textoActual.length) { this.mostrados = this.textoActual.length; this.pintar(); return; }
    this.indice++;
    this.mostrados = 0;
    if (this.indice >= this.lineas.length) this.terminar();
    else this.pintar();
  },

  terminar() {
    if (!this.activa) return;
    this.activa = false;
    const r = this.resolver; this.resolver = null;
    if (r) r();
  },

  ocultar() { document.getElementById('escena-lore').classList.add('oculto'); }
};
