/* =====================================================================
   ENEMIGOS EN TIEMPO REAL
   Cada monstruo es una entidad independiente con su propia IA
   (datos/combate.js → IA_ENEMIGOS). Los golpes y el daño los resuelve
   sistemas/accion.js; aquí solo se decide QUÉ hace cada monstruo.
   Estados de la IA:
     vagar → perseguir → preparar (aviso) → atacar → recuperar
   ===================================================================== */
class Enemigo {
  /**
   * @param {object} def  { id, x, y (en tiles), jefe, cofre }
   * @param {number} piso piso de la Torre (escala las estadísticas)
   */
  constructor(def, piso = 1) {
    this.uid = Enemigo.siguienteUid++;
    this.nid = def.nid || ('l' + this.uid);   // identificador común para todos los jugadores de la sala
    this.id = def.id;
    this.def = ENEMIGOS[def.id];
    // IA más agresiva (COMBATE.AGRESIVIDAD): más rápidos y atacan más a menudo
    const base = IA_ENEMIGOS[def.id] || IA_ENEMIGOS.rata, ag = COMBATE.AGRESIVIDAD;
    this.ia = { ...base, velocidad: base.velocidad * ag.velocidad, cadencia: base.cadencia * ag.cadencia };
    this.elite = !!def.elite;
    this.jefe = !!this.def.jefe;
    this.cofre = def.cofre || null;           // mímico: el cofre del que salió
    this.x = def.x * CONFIG.TILE; this.y = def.y * CONFIG.TILE;
    this.origenX = this.x; this.origenY = this.y;
    this.tam = this.def.tamano || 16;
    this.radio = this.ia.radio;

    // Estadísticas escaladas por piso
    const f = this.def.sinEscalado ? 1 : 1 + TORRE.escaladoPorPiso * (piso - 1);
    const fd = this.def.sinEscalado ? 1 : 1 + TORRE.escaladoDanoPorPiso * (piso - 1);
    const fdef = this.def.sinEscalado ? 1 : 1 + TORRE.escaladoDefensaPorPiso * (piso - 1);
    const s = this.def.stats;
    this.piso = piso;
    const E = COMBATE.ELITE;
    this.max = Math.round(s.vida * f * (this.jefe ? COMBATE.VIDA_JEFES : COMBATE.VIDA_ENEMIGOS) * (this.elite ? E.vida : 1));
    this.vida = def.vida !== undefined ? def.vida : this.max;
    this.base = { ataque: s.ataque * fd * (this.elite ? E.dano : 1), defensa: s.defensa * fdef, critico: s.critico, velocidad: s.velocidad };

    this.vivo = true;
    this.muriendo = 0;          // animación de muerte
    this.estado = 'vagar';
    this.t = Math.random() * 2; // temporizador del estado actual
    this.cd = 0.6 + Math.random() * 0.8;
    this.agro = false;
    this.objetivo = null;
    this.destino = null;
    this.dirX = 0; this.dirY = 1;
    this.vx = 0; this.vy = 0;   // empuje
    this.z = 0;                 // altura (saltos y vuelo)
    this.flash = 0;             // destello blanco al recibir un golpe
    this.aturdido = 0;
    this.estados = [];          // veneno, quemadura, sangrado
    this.fase = 0;              // jefes
    this.faseAnim = Math.random() * 6;
    this.aviso = null;          // zona de peligro que se dibuja en el suelo
    this.golpeado = null;       // para no golpear dos veces en la misma embestida
    this.ultimoGolpe = -10;     // para mostrar la barra de vida
    this.tEspecial = 7;         // jefe: tiempo hasta el ataque especial
    this.tCarga = 4;            // jefe: tiempo hasta la siguiente embestida
  }

  /** Estadística con los modificadores de fase del jefe */
  stat(k) {
    let v = this.base[k];
    if (this.jefe && this.fase) for (let i = 1; i <= this.fase; i++) { const m = this.def.fases[i].mods || {}; if (m[k]) v *= m[k]; }
    return v;
  }

  get caja() { return { x: this.x - 5, y: this.y - 4, w: 10, h: 5 }; }
  /** Centro del cuerpo (para impactos) */
  /** Centro del cuerpo (punto "visual" a media altura, ver Iso.v) */
  get alturaCentro() { return Math.min(this.tam, 16) * 0.45 + this.z; }
  get cx() { return this.x - this.alturaCentro; }
  get cy() { return this.y - this.alturaCentro; }

  /* ------------------------------ Movimiento ------------------------------ */
  mover(dx, dy, mapa) {
    let movido = false;
    const prueba = (nx, ny) => !mapa.colisiona({ x: nx - 5, y: ny - 4, w: 10, h: 5 });
    if (dx && prueba(this.x + dx, this.y)) { this.x += dx; movido = true; }
    if (dy && prueba(this.x, this.y + dy)) { this.y += dy; movido = true; }
    return movido;
  }

  mirarHacia(o) {
    const dx = o.x - this.x, dy = (o.y - 6) - this.cy, d = Math.hypot(dx, dy) || 1;
    this.dirX = dx / d; this.dirY = dy / d;
    return d;
  }

  /** Avanza hacia (o se aleja de) un punto */
  andar(hx, hy, vel, dt, mapa, alejarse) {
    const dx = hx - this.x, dy = hy - this.y, d = Math.hypot(dx, dy);
    if (d < 1) return;
    const s = alejarse ? -1 : 1;
    if (!this.mover(dx / d * vel * dt * s, dy / d * vel * dt * s, mapa) && !alejarse) {
      // Atascado contra un muro: rodear probando en perpendicular
      this.mover(-dy / d * vel * dt, dx / d * vel * dt, mapa);
    }
  }

  /* ------------------------------ Actualización ------------------------------ */
  /**
   * @param {Array} jugadores entidades jugador vivas (la local y, en línea, las remotas)
   */
  actualizar(dt, mapa, jugadores) {
    this.faseAnim += dt;
    if (this.flash > 0) this.flash -= dt;
    if (!this.vivo) { this.muriendo += dt; return; }

    // Empuje (se frena rápido)
    if (Math.abs(this.vx) > 1 || Math.abs(this.vy) > 1) {
      this.mover(this.vx * dt, this.vy * dt, mapa);
      const roce = Math.pow(0.0008, dt);
      this.vx *= roce; this.vy *= roce;
    }

    if (this.aturdido > 0) {
      this.aturdido -= dt;
      this.aviso = null;
      if (this.estado === 'preparar' || this.estado === 'atacar') { this.estado = 'perseguir'; this.z = 0; }
      return;
    }

    // Elegir objetivo: el jugador vivo más cercano
    let mejor = null, mejorD = Infinity;
    for (const j of jugadores) {
      if (!j || j.muerto) continue;
      const d = Util.distancia(this.x, this.y, j.x, j.y);
      if (d < mejorD) { mejorD = d; mejor = j; }
    }
    if (!this.agro && mejor && (mejorD < COMBATE.RANGO_AGRO || this.jefe && mejorD < 150)) this.activarAgro(mejor);
    if (this.agro && (!mejor || mejorD > COMBATE.RANGO_OLVIDO && !this.jefe)) { this.agro = false; this.estado = 'vagar'; this.aviso = null; }
    this.objetivo = mejor;
    this.cd -= dt;

    if (!this.agro) { this.vagar(dt, mapa); return; }
    if (this.ia.tipo === 'jefe') this.iaJefe(dt, mapa, mejor, mejorD);
    else this.iaComun(dt, mapa, mejor, mejorD);
  }

  activarAgro(j) {
    if (this.agro) return;
    this.agro = true;
    this.estado = 'perseguir';
    this.cd = Math.max(this.cd, 0.35 + Math.random() * 0.5);
    Bestiario.visto(this.id);
    Accion.alerta(this);
    // Los compañeros cercanos también se enteran
    if (Mundo.mapa) for (const o of Mundo.mapa.enemigos) {
      if (o !== this && o.vivo && !o.agro && Util.distancia(o.x, o.y, this.x, this.y) < 70) o.activarAgro(j);
    }
  }

  /** Paseo tranquilo alrededor de su sitio */
  vagar(dt, mapa) {
    this.z = this.ia.tipo === 'volador' ? 6 + Math.sin(this.faseAnim * 3) * 2 : 0;
    if (this.jefe) return;
    if (this.t > 0) { this.t -= dt; return; }
    if (!this.destino) {
      this.destino = { x: this.origenX + (Math.random() - 0.5) * 48, y: this.origenY + (Math.random() - 0.5) * 36 };
      return;
    }
    const d = Util.distancia(this.x, this.y, this.destino.x, this.destino.y);
    if (d < 2) { this.destino = null; this.t = 1 + Math.random() * 2; return; }
    this.andar(this.destino.x, this.destino.y, this.ia.velocidad * 0.45, dt, mapa);
    if (Math.random() < dt * 0.5) { this.destino = null; this.t = 0.5; }
  }

  /* ------------------------------ IA común ------------------------------ */
  iaComun(dt, mapa, obj, dist) {
    const ia = this.ia;
    if (ia.tipo === 'volador' && this.estado !== 'atacar') this.z = 6 + Math.sin(this.faseAnim * 4) * 2;
    switch (this.estado) {
      case 'perseguir': {
        this.mirarHacia(obj);
        if (ia.tipo === 'distancia') {
          // Mantiene la distancia: se aleja si te acercas demasiado
          if (dist < ia.alcance * 0.55) this.andar(obj.x, obj.y, ia.velocidad * 0.8, dt, mapa, true);
          else if (dist > ia.alcance * 0.9) this.andar(obj.x, obj.y, ia.velocidad, dt, mapa);
          else this.andar(this.x - this.dirY * 30, this.y + this.dirX * 30, ia.velocidad * 0.4, dt, mapa); // rodea
        } else if (ia.tipo === 'volador') {
          // Revolotea alrededor a cierta distancia
          const ang = Math.atan2(this.y - obj.y, this.x - obj.x) + dt * 1.6;
          const r = Math.max(30, Math.min(dist, ia.alcance * 0.9));
          this.andar(obj.x + Math.cos(ang) * r, obj.y + Math.sin(ang) * r, ia.velocidad, dt, mapa);
        } else if (dist > ia.alcance * 0.8 || ia.tipo === 'cuerpo' || ia.tipo === 'pesado') {
          if (dist > ia.alcance * 0.8) this.andar(obj.x, obj.y, ia.velocidad, dt, mapa);
        }
        if (dist <= ia.alcance && this.cd <= 0) this.preparar(obj);
        break;
      }
      case 'preparar': {
        this.t -= dt;
        if (ia.tipo !== 'embestida' && ia.tipo !== 'pesado') this.mirarHacia(obj);
        if (this.aviso) this.aviso.t += dt;
        if (this.t <= 0) this.atacar(obj);
        break;
      }
      case 'atacar': this.ejecutarAtaque(dt, mapa); break;
      case 'recuperar': {
        this.t -= dt;
        if (this.t <= 0) this.estado = 'perseguir';
        break;
      }
    }
  }

  preparar(obj) {
    const ia = this.ia;
    this.estado = 'preparar';
    this.t = ia.preparacion;
    this.mirarHacia(obj);
    this.aviso = null;
    if (ia.tipo === 'pesado') {
      const ax = this.x + this.dirX * 12, ay = this.y + this.dirY * 8;
      this.aviso = { tipo: 'circulo', x: ax, y: ay, r: ia.radioArea, t: 0, total: ia.preparacion };
    } else if (ia.tipo === 'embestida') {
      this.aviso = { tipo: 'linea', x: this.x, y: this.y, dx: this.dirX, dy: this.dirY, largo: ia.alcance + 24, ancho: 12, t: 0, total: ia.preparacion };
    }
  }

  atacar(obj) {
    const ia = this.ia;
    this.estado = 'atacar';
    this.golpeado = new Set();
    this.aviso = null;
    switch (ia.tipo) {
      case 'cuerpo':
        this.t = 0.16;
        this.vx = this.dirX * 110; this.vy = this.dirY * 110;
        Accion.corteEnemigo(this, ia.alcance + 8, 110, 1);
        break;
      case 'saltador':
        if (ia.proyectil && Math.random() < ia.probDisparo) {
          Accion.dispararEnemigo(this, ia.proyectil, this.dirX, this.dirY);
          this.t = 0; this.saltoTotal = 0;
          break;
        }
        // Salto hacia donde está el jugador ahora
        this.t = this.saltoTotal = 0.5;
        this.saltoDesde = { x: this.x, y: this.y };
        this.saltoHasta = { x: obj.x, y: obj.y };
        break;
      case 'volador':
        this.t = 0.4;
        this.picX = this.dirX * 170; this.picY = this.dirY * 170;
        break;
      case 'distancia':
        Accion.dispararEnemigo(this, ia.proyectil, this.dirX, this.dirY);
        this.t = 0;
        break;
      case 'embestida':
        this.t = (ia.alcance + 24) / ia.velocidadCarga;
        break;
      case 'pesado':
        Accion.areaEnemigo(this, this.x + this.dirX * 12, this.y + this.dirY * 8, ia.radioArea, 1.15, { temblor: 4 });
        this.t = 0.1;
        break;
    }
  }

  ejecutarAtaque(dt, mapa) {
    const ia = this.ia;
    this.t -= dt;
    if (ia.tipo === 'saltador' && this.saltoTotal) {
      const p = 1 - Math.max(0, this.t) / this.saltoTotal;
      const nx = this.saltoDesde.x + (this.saltoHasta.x - this.saltoDesde.x) * p;
      const ny = this.saltoDesde.y + (this.saltoHasta.y - this.saltoDesde.y) * p;
      this.mover(nx - this.x, ny - this.y, mapa);
      this.z = Math.sin(p * Math.PI) * 16;
      if (this.t <= 0) {
        this.z = 0;
        Accion.areaEnemigo(this, this.x, this.y, 15, 1, { polvo: true });
      }
    } else if (ia.tipo === 'embestida') {
      const v = ia.velocidadCarga;
      if (!this.mover(this.dirX * v * dt, this.dirY * v * dt, mapa)) this.t = 0;
      Accion.contactoEnemigo(this, 1.15);
      if (Math.random() < 0.6) Accion.polvo(this.x, this.y, 1);
    } else if (ia.tipo === 'volador') {
      this.z = Math.max(0, this.z - dt * 40);
      this.mover(this.picX * dt, this.picY * dt, mapa);
      Accion.contactoEnemigo(this, 1);
    }
    if (this.t <= 0) {
      this.estado = 'recuperar';
      this.t = ia.tipo === 'embestida' ? 0.6 : 0.3;
      this.cd = ia.cadencia * (0.8 + Math.random() * 0.45);
    }
  }

  /* ------------------------------ Jefe ------------------------------ */
  /**
   * Caballero sin Rostro:
   *  - combo de dos tajos cuando estás cerca
   *  - embestida cada pocos segundos si estás lejos
   *  - Tajo del Vacío (círculo enorme avisado) y, desde la fase 2,
   *    anillo de orbes oscuros
   */
  iaJefe(dt, mapa, obj, dist) {
    const ia = this.ia, esp = this.def.especial;
    const prisa = this.stat('velocidad') / this.base.velocidad;
    this.tEspecial -= dt; this.tCarga -= dt;
    switch (this.estado) {
      case 'perseguir': {
        this.mirarHacia(obj);
        if (this.tEspecial <= 0) {
          this.estado = 'preparar'; this.ataque = 'especial'; this.t = 1.35;
          this.aviso = { tipo: 'circulo', x: this.x, y: this.y - 4, r: 62, t: 0, total: 1.35, fuerte: true };
          Accion.anunciar(esp.aviso, '#b9a3ff', true);
          Audio.sonido('carga');
          break;
        }
        if (dist > 70 && this.tCarga <= 0) {
          this.estado = 'preparar'; this.ataque = 'carga'; this.t = 0.55;
          this.aviso = { tipo: 'linea', x: this.x, y: this.y, dx: this.dirX, dy: this.dirY, largo: 150, ancho: 18, t: 0, total: 0.55 };
          break;
        }
        if (dist > ia.alcance * 0.85) this.andar(obj.x, obj.y, ia.velocidad * prisa, dt, mapa);
        if (dist <= ia.alcance && this.cd <= 0) {
          this.estado = 'preparar'; this.ataque = 'combo'; this.t = ia.preparacion / prisa; this.combo = 0;
        }
        break;
      }
      case 'preparar': {
        this.t -= dt;
        if (this.aviso) this.aviso.t += dt;
        if (this.ataque === 'combo') this.mirarHacia(obj);
        if (this.t > 0) break;
        this.aviso = null;
        this.golpeado = new Set();
        if (this.ataque === 'especial') {
          Accion.areaEnemigo(this, this.x, this.y - 4, 62, esp.mult * COMBATE.MULT_ESPECIAL_JEFE, { ignoraDefensa: esp.ignoraDefensa, estado: esp.estado, temblor: 9, vacio: true });
          if (this.fase >= 1) Accion.anilloEnemigo(this, 'orbe_vacio', this.fase >= 2 ? 14 : 9);
          this.tEspecial = 9 - this.fase * 1.2;
          this.estado = 'recuperar'; this.t = 0.9;
        } else if (this.ataque === 'carga') {
          this.estado = 'atacar'; this.t = 150 / 250;
        } else {
          Accion.corteEnemigo(this, 36, 150, this.combo === 1 ? 1.35 : 1.1, { estado: this.combo === 1 ? (this.def.habilidades[0] || {}).estado : null });
          this.vx = this.dirX * 90; this.vy = this.dirY * 90;
          if (this.combo === 0) { this.combo = 1; this.t = 0.32 / prisa; this.estado = 'preparar'; }
          else { this.estado = 'recuperar'; this.t = 0.5; this.cd = ia.cadencia / prisa; }
        }
        break;
      }
      case 'atacar': {
        this.t -= dt;
        if (!this.mover(this.dirX * 250 * dt, this.dirY * 250 * dt, mapa)) this.t = 0;
        Accion.contactoEnemigo(this, 1.3);
        if (Math.random() < 0.8) Accion.polvo(this.x, this.y, 1, '#7d5cff');
        if (this.t <= 0) { this.estado = 'recuperar'; this.t = 0.7; this.tCarga = 5 - this.fase; }
        break;
      }
      case 'recuperar':
        this.t -= dt;
        if (this.t <= 0) this.estado = 'perseguir';
        break;
    }
  }

  /**
   * En línea, si otro jugador manda en la zona: no se piensa nada,
   * solo se desliza hacia la posición que llega por la red.
   */
  interpolar(dt) {
    this.faseAnim += dt;
    if (this.flash > 0) this.flash -= dt;
    if (!this.vivo) { this.muriendo += dt; return; }
    if (this.red) {
      if (Util.distancia(this.x, this.y, this.red.x, this.red.y) > 64) { this.x = this.red.x; this.y = this.red.y; }
      const k = 1 - Math.pow(0.0005, dt);
      this.x += (this.red.x - this.x) * k; this.y += (this.red.y - this.y) * k;
    }
    if (this.aviso) this.aviso.t += dt;
    if (this.aturdido > 0) this.aturdido -= dt;
  }

  /** Comprueba si el jefe cambia de fase (lo llama Accion al hacerle daño) */
  comprobarFase() {
    if (!this.jefe) return;
    const fases = this.def.fases, pct = this.vida / this.max;
    while (this.fase + 1 < fases.length && pct <= fases[this.fase + 1].umbral) {
      this.fase++;
      Accion.cambioFase(this, fases[this.fase]);
    }
  }

  /* ------------------------------ Dibujo ------------------------------ */
  dibujar(ctx, cam) {
    const tam = this.tam;
    let alpha = 1, escala = 1;
    if (!this.vivo) {
      const p = Math.min(1, this.muriendo / 0.45);
      alpha = 1 - p; escala = 1 + p * 0.3;
      if (alpha <= 0) return;
    }
    const q = Iso.pant(this.x, this.y, cam);
    let sx = q.x, sy = q.y;
    // Sombra (más pequeña cuanto más alto)
    Pixel.sombra(ctx, sx, sy, Math.max(3, tam * 0.42 - this.z * 0.15), 3);
    // Temblor al preparar un ataque
    if (this.estado === 'preparar' && this.vivo) sx += Math.round(Math.sin(this.faseAnim * 60) * 1);
    const bob = this.estado === 'vagar' || this.estado === 'perseguir' ? Math.round(Math.sin(this.faseAnim * (this.agro ? 9 : 4)) * 1) : 0;
    // Aplastarse antes del salto (slimes)
    let estirarY = 1;
    if (this.ia.tipo === 'saltador') {
      if (this.estado === 'preparar') estirarY = 0.8;
      else if (this.estado === 'atacar' && this.saltoTotal) estirarY = 1.15;
    }
    if (this.elite && this.vivo) {
      // Aura roja palpitante de los élites
      const a = 0.25 + Math.sin(this.faseAnim * 5) * 0.12;
      Pixel.elipse(ctx, sx, sy - tam / 2 - Math.round(this.z), tam * 0.7, tam * 0.6, `rgba(255,60,60,${a})`);
      Pixel.elipse(ctx, sx, sy, tam * 0.45, 2, `rgba(255,80,80,${a + 0.2})`);
    }
    if (this.jefe && this.vivo) {
      const brillo = this.fase === 2 ? '224,72,79' : '125,92,255';
      ctx.fillStyle = `rgba(${brillo},${0.18 + Math.sin(this.faseAnim * 3) * 0.08})`;
      Pixel.elipse(ctx, sx, sy - tam / 2, tam * 0.75, tam * 0.65, ctx.fillStyle);
    }
    // Fotograma (solo los monstruos animados del atlas)
    let frame;
    const at = this.def.atlas;
    if (at) {
      const fr = at.frames;
      if (!this.vivo) { frame = at.muerte + '_' + Math.min(fr.muerte - 1, Math.floor(this.muriendo / 0.45 * fr.muerte)); alpha = Math.min(1, alpha + 0.6); escala = 1; }
      else if (this.flash > 0) frame = at.golpe + '_1';
      else if (this.estado === 'atacar' || this.estado === 'preparar') frame = at.ataque + '_' + (Math.floor(this.faseAnim * 10) % fr.ataque);
      else frame = at.idle + '_' + (Math.floor(this.faseAnim * 8) % fr.idle);
    }
    const sprite = this.flash > 0 && !at ? Monstruos.sprite(this.id, { blanco: true })
      : this.estado === 'preparar' && Math.sin(this.faseAnim * 30) > 0.3 ? Monstruos.sprite(this.id, { tinte: '#ff3030', frame })
      : Monstruos.sprite(this.id, { frame });
    ctx.globalAlpha = alpha * (this.aturdido > 0 ? 0.75 : 1);
    const w = Math.round(sprite.width * escala), h = Math.round(sprite.height * escala * estirarY);
    ctx.drawImage(sprite, sx - (w >> 1), sy - h - Math.round(this.z) + bob, w, h);
    ctx.globalAlpha = 1;
    // Estrellitas de aturdimiento
    if (this.aturdido > 0 && this.vivo) {
      for (let i = 0; i < 3; i++) {
        const a = this.faseAnim * 5 + i * 2.1;
        ctx.fillStyle = i % 2 ? '#fff3c4' : '#f2c14e';
        ctx.fillRect(Math.round(sx + Math.cos(a) * 6), Math.round(sy - tam - 3 + Math.sin(a) * 2 - this.z), 1, 1);
      }
    }
  }

  /** Zona de peligro en el suelo (se dibuja antes que las entidades), sobre el plano del suelo */
  dibujarAviso(ctx, cam) {
    const a = this.aviso;
    if (!a || !this.vivo) return;
    const p = Util.limitar(a.t / a.total, 0, 1);
    const parpadeo = 0.5 + Math.sin(this.faseAnim * 22) * 0.5;
    const color = a.fuerte ? '125,92,255' : '224,60,60';
    ctx.save();
    Iso.planoSuelo(ctx, cam);
    if (a.tipo === 'circulo') {
      ctx.fillStyle = `rgba(${color},${0.12 + 0.1 * parpadeo})`;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(${color},0.3)`;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r * p, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(${a.fuerte ? '190,170,255' : '255,120,120'},${0.6 + 0.4 * parpadeo})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.stroke();
    } else if (a.tipo === 'linea') {
      ctx.translate(a.x, a.y);
      ctx.rotate(Math.atan2(a.dy, a.dx));
      ctx.fillStyle = `rgba(${color},${0.12 + 0.1 * parpadeo})`;
      ctx.fillRect(0, -a.ancho / 2, a.largo, a.ancho);
      ctx.fillStyle = `rgba(${color},0.3)`;
      ctx.fillRect(0, -a.ancho / 2, a.largo * p, a.ancho);
      ctx.strokeStyle = `rgba(${a.fuerte ? '190,170,255' : '255,120,120'},${0.5 + 0.4 * parpadeo})`;
      ctx.lineWidth = 1; ctx.strokeRect(0, -a.ancho / 2, a.largo, a.ancho);
    }
    ctx.restore();
  }
}
Enemigo.siguienteUid = 1;
