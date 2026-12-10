/* =====================================================================
   ENTIDADES: jugador y NPCs
   La posición (x, y) es la de los pies en píxeles. La caja de colisión
   es un rectángulo pequeño alrededor de los pies.
   ===================================================================== */
const DIRECCIONES = {
  abajo: { x: 0, y: 1 }, arriba: { x: 0, y: -1 }, izquierda: { x: -1, y: 0 }, derecha: { x: 1, y: 0 }
};

class Personaje {
  constructor(x, y, dir) {
    this.x = x; this.y = y;
    this.dir = dir || 'abajo';
    this.fotograma = 0;
    this.tiempoAnim = 0;
    this.moviendose = false;
    this.sentado = false;
  }

  get caja() { return { x: this.x - 5, y: this.y - 5, w: 10, h: 6 }; }

  /** Avanza la animación de caminar (4 fotogramas) */
  animar(dt) {
    if (this.moviendose) {
      this.tiempoAnim += dt;
      this.fotograma = Math.floor(this.tiempoAnim * CONFIG.FPS_ANIMACION_CAMINAR) % 4;
    } else {
      this.tiempoAnim = 0;
      this.fotograma = 0;
    }
  }

  /** Dirección a partir de un vector de movimiento */
  static direccionDe(vx, vy, actual) {
    if (Math.abs(vx) < 0.01 && Math.abs(vy) < 0.01) return actual;
    // La dirección del sprite se decide en PANTALLA (vista isométrica)
    const s = Iso.vPant(vx, vy);
    if (Math.abs(s.x) > Math.abs(s.y) * 1.05) return s.x < 0 ? 'izquierda' : 'derecha';
    return s.y < 0 ? 'arriba' : 'abajo';
  }

  dibujar(ctx, camara, apariencia, opciones) {
    const q = Iso.pant(this.x, this.y, camara), sx = q.x, sy = q.y;
    if (!this.sentado) Pixel.sombra(ctx, sx, sy, 7, 3);
    const sprite = Sprites.obtener(apariencia, {
      dir: this.dir, fotograma: this.fotograma, clase: opciones.clase,
      accesorios: opciones.accesorios, sentado: this.sentado, equipo: opciones.equipo
    });
    if (opciones.alpha !== undefined) ctx.globalAlpha = opciones.alpha;
    ctx.drawImage(sprite, sx - 10 + (opciones.dx || 0), sy - 23 + (opciones.dy || 0));
    ctx.globalAlpha = 1;
  }
}

/* -------------------------------- JUGADOR -------------------------------- */
class Jugador extends Personaje {
  constructor(x, y, dir) {
    super(x, y, dir);
    const d = DIRECCIONES[this.dir] || DIRECCIONES.abajo;
    this.mira = { x: d.x, y: d.y };   // hacia dónde apunta (8 direcciones con teclado)
    // Estado de combate en tiempo real (lo gestiona sistemas/accion.js)
    this.vx = 0; this.vy = 0;         // empuje
    this.cdAtaque = 0; this.combo = 0; this.tCombo = 0; this.colaAtaque = 0;
    this.cdHab = {};
    this.esquiva = null; this.cdEsquiva = 0;
    this.giro = null;
    this.invulnerable = 0; this.flash = 0; this.aturdido = 0;
    this.cdPocion = 0;
    this.estados = []; this.mods = [];
    this.anim = null;
    this.muerto = false;
  }

  actualizar(dt, mapa, otros, conEntrada = true) {
    // Empuje recibido o al dar un golpe (se frena rápido)
    if (Math.abs(this.vx) > 1 || Math.abs(this.vy) > 1) {
      this.intentarMover(this.vx * dt, 0, mapa, otros);
      this.intentarMover(0, this.vy * dt, mapa, otros);
      const roce = Math.pow(0.0006, dt);
      this.vx *= roce; this.vy *= roce;
    } else { this.vx = this.vy = 0; }

    if (this.muerto || this.aturdido > 0) { this.moviendose = false; this.animar(dt); return; }

    // Esquiva / embestida: movimiento forzado
    if (this.esquiva) {
      const e = this.esquiva;
      this.intentarMover(e.vx * dt, 0, mapa, otros);
      this.intentarMover(0, e.vy * dt, mapa, otros);
      e.t -= dt;
      if (e.t <= 0) this.esquiva = null;
      this.moviendose = true;
      this.animar(dt * 2);
      return;
    }

    const eje = conEntrada ? Entrada.ejeMundo() : { x: 0, y: 0 };
    // Al atacar cuerpo a cuerpo se camina más despacio
    const lento = this.anim && this.anim.tipo !== 'disparo' ? 0.45 : this.anim ? 0.75 : 1;
    const vel = CONFIG.VELOCIDAD_JUGADOR * lento;
    this.moviendose = (eje.x !== 0 || eje.y !== 0);
    if (this.moviendose) {
      const l = Math.hypot(eje.x, eje.y) || 1;
      this.mira = { x: eje.x / l, y: eje.y / l };
      if (!this.anim) this.dir = Personaje.direccionDe(eje.x, eje.y, this.dir);
      // Movimiento separado por ejes para poder deslizarse por las paredes
      this.intentarMover(eje.x * vel * dt, 0, mapa, otros);
      this.intentarMover(0, eje.y * vel * dt, mapa, otros);
    }
    this.animar(dt);
  }

  intentarMover(dx, dy, mapa, otros) {
    if (!dx && !dy) return false;
    const nueva = { x: this.x + dx - 5, y: this.y + dy - 5, w: 10, h: 6 };
    if (nueva.x < 0 || nueva.y < 0 || nueva.x + nueva.w > mapa.anchoPx || nueva.y + nueva.h > mapa.altoPx) return false;
    if (mapa.colisiona(nueva)) return false;
    for (const o of otros) if (Util.rectsSeSolapan(nueva, o.caja)) return false;
    this.x += dx; this.y += dy;
    return true;
  }

  dibujar(ctx, camara, apariencia, opciones) {
    // Parpadeo tras recibir un golpe y pequeño avance al atacar
    const op = { ...opciones };
    if (this.flash > 0) op.alpha = Math.floor(this.flash * 20) % 2 ? 0.35 : 1;
    if (this.muerto) op.alpha = 0.6;
    if (this.anim && this.anim.tipo !== 'giro') {
      const p = this.anim.t / this.anim.dur, f = Math.sin(p * Math.PI) * 2;
      op.dx = Math.round(Math.cos(this.anim.ang) * f); op.dy = Math.round(Math.sin(this.anim.ang) * f);
    }
    super.dibujar(ctx, camara, apariencia, op);
  }
}

/* -------------------------------- NPC -------------------------------- */
class NPC extends Personaje {
  constructor(def) {
    super(def.x * CONFIG.TILE, def.y * CONFIG.TILE, def.dir);
    this.def = def;
    this.id = def.id;
    this.nombre = def.nombre;
    this.sentado = !!def.sentado;
    this.dirOriginal = def.dir || 'abajo';
    this.ruta = def.ruta ? def.ruta.map(([x, y]) => ({ x: x * CONFIG.TILE, y: y * CONFIG.TILE })) : null;
    this.indiceRuta = 0;
    this.espera = Math.random() * 2;
    this.hablando = false;
    this.ultimaFrase = -1;
  }

  get caja() { return { x: this.x - 6, y: this.y - 6, w: 12, h: 7 }; }

  actualizar(dt, jugador) {
    this.moviendose = false;
    if (this.hablando || !this.ruta) { this.animar(dt); return; }
    if (this.espera > 0) { this.espera -= dt; this.animar(dt); return; }

    const destino = this.ruta[this.indiceRuta];
    const dx = destino.x - this.x, dy = destino.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) {
      this.indiceRuta = (this.indiceRuta + 1) % this.ruta.length;
      this.espera = 1 + Math.random() * 2.5;
    } else {
      const paso = Math.min(dist, CONFIG.VELOCIDAD_NPC * dt);
      const nx = this.x + (dx / dist) * paso, ny = this.y + (dy / dist) * paso;
      // Si el jugador está en medio, espera
      const caja = { x: nx - 6, y: ny - 6, w: 12, h: 7 };
      if (jugador && Util.rectsSeSolapan(caja, jugador.caja)) {
        this.espera = 0.4;
      } else {
        this.x = nx; this.y = ny;
        this.dir = Personaje.direccionDe(dx, dy, this.dir);
        this.moviendose = true;
      }
    }
    this.animar(dt);
  }

  /** Gira hacia el jugador al hablar */
  mirarA(jugador) {
    if (this.sentado) return;
    this.dir = Personaje.direccionDe(jugador.x - this.x, jugador.y - this.y, this.dir);
  }

  terminarConversacion() {
    this.hablando = false;
    if (!this.ruta) this.dir = this.dirOriginal;
    this.espera = 1;
  }

  /** Frase aleatoria sin repetir la anterior */
  fraseAleatoria() {
    const frases = this.def.frases || ['...'];
    let i = Math.floor(Math.random() * frases.length);
    if (frases.length > 1 && i === this.ultimaFrase) i = (i + 1) % frases.length;
    this.ultimaFrase = i;
    return frases[i];
  }

  dibujar(ctx, camara) {
    super.dibujar(ctx, camara, this.def.apariencia, { accesorios: this.def.accesorios, clase: this.def.clase });
  }
}
