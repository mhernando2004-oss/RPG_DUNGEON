/* =====================================================================
   ENTRADA
   Teclado (WASD / flechas), ratón (apuntar y atacar) y controles
   táctiles (joystick + botones de ataque, esquiva, habilidades...).
   El resto del juego solo pregunta: Entrada.eje(), Entrada.pulsado('accion'),
   Entrada.mantenido('accion').
   ===================================================================== */
const Entrada = {
  teclas: new Set(),          // teclas mantenidas
  pulsaciones: new Set(),     // acciones pulsadas este fotograma (se vacía al final)
  joystick: { x: 0, y: 0, activo: false, id: null },
  raton: { x: 0, y: 0, ultimo: 0, pulsado: false },
  tactilMantenido: new Set(),   // botones táctiles que se mantienen pulsados

  // Qué tecla dispara cada acción
  MAPA_ACCIONES: {
    interactuar: ['KeyE', 'Space', 'Enter', 'NumpadEnter'],   // avanzar diálogos y textos
    usar: ['KeyE', 'Enter', 'NumpadEnter'],                    // hablar / abrir en el mundo
    atacar: ['Space'],
    esquivar: ['ShiftLeft', 'ShiftRight'],
    pocion: ['KeyQ'],
    pocionMana: ['KeyR'],
    bomba: ['KeyF'],
    antidoto: ['KeyG'],
    pausa: ['Escape', 'KeyP'],
    personaje: ['KeyC'],
    inventario: ['KeyI'],
    habilidades: ['KeyK'],
    misiones: ['KeyJ'],
    minimapa: ['KeyM'],
    bestiario: ['KeyB'],
    online: ['KeyO'],
    mascotas: ['KeyN'],
    arriba: ['KeyW', 'ArrowUp'],
    abajo: ['KeyS', 'ArrowDown'],
    izquierda: ['KeyA', 'ArrowLeft'],
    derecha: ['KeyD', 'ArrowRight']
  },

  iniciar() {
    window.addEventListener('keydown', (e) => {
      // No capturar si se está escribiendo en un campo de texto
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        for (const [accion, codigos] of Object.entries(this.MAPA_ACCIONES)) {
          if (codigos.includes(e.code)) this.pulsaciones.add(accion);
        }
        if (/^Digit[1-9]$/.test(e.code)) this.pulsaciones.add('opcion' + e.code.slice(5));
        if (/^Digit[1-4]$/.test(e.code)) this.pulsaciones.add('habilidad' + e.code.slice(5));
      }
      this.teclas.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.teclas.delete(e.code));
    window.addEventListener('blur', () => { this.teclas.clear(); this.raton.pulsado = false; this.tactilMantenido.clear(); });
    this.iniciarRaton();
    this.iniciarTactil();
  },

  /** Ratón: apuntar con el cursor y atacar con el botón izquierdo (solo sobre el juego) */
  iniciarRaton() {
    const sobreJuego = (e) => e.target && (e.target.id === 'lienzo' || e.target.id === 'lienzo-fx' || e.target.id === 'capa-mundo' || e.target.id === 'juego');
    // Eventos "pointer" para distinguir ratón de dedo (los toques no cuentan como ratón)
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.raton.x = e.clientX; this.raton.y = e.clientY;
      this.raton.ultimo = performance.now();
    });
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || !sobreJuego(e)) return;
      this.raton.x = e.clientX; this.raton.y = e.clientY; this.raton.ultimo = performance.now();
      if (e.button === 0) { this.raton.pulsado = true; this.pulsaciones.add('atacar'); }
    });
    window.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && e.button === 0) this.raton.pulsado = false; });
    // Clic derecho: esquiva en la dirección del movimiento
    window.addEventListener('contextmenu', (e) => { if (sobreJuego(e)) { e.preventDefault(); this.pulsaciones.add('esquivar'); } });
  },

  /** ¿Se está usando el ratón para apuntar? (movido hace poco y no es táctil) */
  /** En PC se apunta SIEMPRE con el ratón (en cuanto se ha movido una vez); en móvil, nunca */
  ratonActivo() {
    if (this.joystick.activo) return false;
    if (!Util.esTactil()) return this.raton.ultimo > 0;
    return performance.now() - this.raton.ultimo < 4000;
  },

  /** ¿Se mantiene pulsada la acción? (teclado, ratón o botón táctil) */
  mantenido(accion) {
    if (this.tactilMantenido.has(accion)) return true;
    if (accion === 'atacar' && this.raton.pulsado) return true;
    const codigos = this.MAPA_ACCIONES[accion];
    return !!codigos && codigos.some(c => this.teclas.has(c));
  },

  /** Joystick virtual y botones de acción para móvil */
  iniciarTactil() {
    const base = document.getElementById('joystick');
    const pomo = document.getElementById('joystick-pomo');
    const boton = document.getElementById('boton-accion');
    const RADIO = 44;

    const mover = (e) => {
      const r = base.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > RADIO) { dx = dx / d * RADIO; dy = dy / d * RADIO; }
      pomo.style.transform = `translate(${dx}px, ${dy}px)`;
      // Zona muerta pequeña para no moverse sin querer
      const fuerza = d < 8 ? 0 : 1;
      this.joystick.x = (dx / RADIO) * fuerza;
      this.joystick.y = (dy / RADIO) * fuerza;
    };
    const soltar = () => {
      this.joystick = { x: 0, y: 0, activo: false, id: null };
      pomo.style.transform = '';
    };
    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      base.setPointerCapture(e.pointerId);
      this.joystick.activo = true; this.joystick.id = e.pointerId;
      mover(e);
    });
    base.addEventListener('pointermove', (e) => { if (this.joystick.activo && e.pointerId === this.joystick.id) mover(e); });
    base.addEventListener('pointerup', soltar);
    base.addEventListener('pointercancel', soltar);

    boton.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pulsaciones.add('interactuar'); this.pulsaciones.add('usar'); });

    // Botones de combate: data-accion="atacar|esquivar|habilidad1..4|pocion"
    document.querySelectorAll('[data-accion-tactil]').forEach(b => {
      const accion = b.dataset.accionTactil;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        this.pulsaciones.add(accion);
        if (accion === 'atacar' && Mundo.objetivo && !Torre.dentro()) this.pulsaciones.add('usar');
        this.tactilMantenido.add(accion);
        b.classList.add('pulsado');
      });
      const soltar = () => { this.tactilMantenido.delete(accion); b.classList.remove('pulsado'); };
      b.addEventListener('pointerup', soltar);
      b.addEventListener('pointercancel', soltar);
    });
  },

  /** Devuelve el vector de movimiento {x, y} normalizado */
  eje() {
    let x = 0, y = 0;
    const m = this.MAPA_ACCIONES;
    if (m.izquierda.some(c => this.teclas.has(c))) x -= 1;
    if (m.derecha.some(c => this.teclas.has(c))) x += 1;
    if (m.arriba.some(c => this.teclas.has(c))) y -= 1;
    if (m.abajo.some(c => this.teclas.has(c))) y += 1;
    if (this.joystick.activo && (this.joystick.x || this.joystick.y)) { x = this.joystick.x; y = this.joystick.y; }
    const largo = Math.hypot(x, y);
    if (largo > 1) { x /= largo; y /= largo; }
    return { x, y };
  },

  /** El eje de pantalla (WASD) convertido a una dirección del mundo isométrico */
  ejeMundo() {
    const e = this.eje();
    if (!e.x && !e.y) return e;
    const w = Iso.vMundo(e.x, e.y), l = Math.hypot(w.x, w.y) || 1, k = Math.hypot(e.x, e.y);
    return { x: w.x / l * k, y: w.y / l * k };
  },

  pulsado(accion) { return this.pulsaciones.has(accion); },
  consumir(accion) { const p = this.pulsaciones.has(accion); this.pulsaciones.delete(accion); return p; },
  finFotograma() { this.pulsaciones.clear(); },
  limpiar() { this.teclas.clear(); this.pulsaciones.clear(); this.raton.pulsado = false; this.tactilMantenido.clear(); }
};
