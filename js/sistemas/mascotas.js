/* =====================================================================
   SISTEMA DE MASCOTAS
   ---------------------------------------------------------------------
   Juego.datos.jugador.mascotas = { tiene: { id: { nivel, xp } }, activa }
   - La mascota activa te sigue por todas partes (y la ven tus amigos).
   - En la Torre ataca a los monstruos y algunas te curan.
   - Suma sus bonificaciones a tus estadísticas (Stats.mascota).
   - Gana XP con cada monstruo derrotado (subir de nivel cuesta).
   ===================================================================== */
const Mascotas = {
  ent: null,            // la mascota en el mundo { x, y, cd, apoyo, t, mira, ataque }
  _sprites: {},         // id -> canvas 12×11

  datos() {
    const j = Juego.datos.jugador;
    if (!j.mascotas) j.mascotas = { tiene: {}, activa: null };
    return j.mascotas;
  },
  tiene(id) { return !!this.datos().tiene[id]; },
  activa() { const m = this.datos(); return m.activa && m.tiene[m.activa] ? m.activa : null; },
  nivel(id) { const m = this.datos().tiene[id]; return m ? m.nivel : 0; },
  /** Multiplicador por nivel: +20 % de bonificación y daño por nivel */
  factor(id) { return 1 + 0.2 * (this.nivel(id) - 1); },

  /** Bonificaciones que suma la mascota activa (las usa Stats) */
  bonus(j) {
    const s = Stats.vacio();
    const m = j.mascotas, id = m && m.activa;
    if (!id || !m.tiene[id] || !MASCOTAS[id]) return s;
    return Stats.sumar(s, MASCOTAS[id].bonus, 1 + 0.2 * (m.tiene[id].nivel - 1));
  },

  /** Al usar un huevo */
  desbloquear(id) {
    const m = this.datos();
    if (m.tiene[id]) { Notificaciones.mostrar('Ya tienes a ' + MASCOTAS[id].nombre, 'info'); return false; }
    m.tiene[id] = { nivel: 1, xp: 0 };
    if (!m.activa) m.activa = id;
    this.ent = null;
    Accion.invalidar();
    Audio.sonido('victoria');
    Notificaciones.mostrar('¡El huevo se ha abierto! ' + MASCOTAS[id].nombre + ' es tu nueva mascota (tecla N)', 'especial');
    HUD.actualizar();
    Juego.guardar(true);
    return true;
  },

  llevar(id) {
    const m = this.datos();
    m.activa = m.activa === id ? null : id;
    this.ent = null;
    Accion.invalidar();
    Stats.ajustar(Juego.datos.jugador);
    HUD.actualizar();
    Juego.guardar(true);
  },

  /** XP al derrotar un monstruo con la mascota fuera */
  ganarXP(e) {
    const id = this.activa();
    if (!id) return;
    const p = this.datos().tiene[id];
    if (p.nivel >= MASCOTA_NIVEL_MAX) return;
    p.xp += e.jefe ? 12 : e.elite ? 4 : 1;
    while (p.nivel < MASCOTA_NIVEL_MAX && p.xp >= xpMascota(p.nivel)) {
      p.xp -= xpMascota(p.nivel);
      p.nivel++;
      Accion.invalidar();
      Notificaciones.mostrar(MASCOTAS[id].nombre + ' sube a nivel ' + p.nivel + '!', 'exito');
      if (this.ent) Superpuesto.numero(...Iso.va(this.ent.x, this.ent.y, 20), '¡Nivel ' + p.nivel + '!', 'xp');
    }
  },

  /* ----------------------------- En el mundo ----------------------------- */
  actualizar(dt) {
    const id = this.activa(), j = Mundo.jugador;
    if (!id || !j || !Mundo.mapa) { this.ent = null; return; }
    const def = MASCOTAS[id];
    if (!this.ent || this.ent.id !== id || this.ent.mapa !== Mundo.mapa) {
      this.ent = { id, mapa: Mundo.mapa, x: j.x - 14, y: j.y + 2, cd: 1, apoyo: 0, t: 0, izquierda: false, ataque: 0, objetivo: null };
    }
    const m = this.ent;
    m.t += dt;
    m.cd = Math.max(0, m.cd - dt);
    m.ataque = Math.max(0, m.ataque - dt);

    // ¿Algo que atacar? (solo en la Torre, monstruos que ya pelean o muy cerca de ti)
    // (prefiere los que están más cerca de ti: te defiende)
    let obj = null;
    if (Torre.dentro() && !j.muerto) {
      let mejor = 140;
      for (const e of Mundo.mapa.enemigos) {
        if (!e.vivo) continue;
        const dj = Util.distancia(e.x, e.y, j.x, j.y);
        if (!e.agro && dj > 70) continue;
        if (dj < mejor) { mejor = dj; obj = e; }
      }
    }
    m.objetivo = obj;

    // Destino: el monstruo (o a distancia si dispara) o detrás de ti
    let tx, ty;
    const a = def.ataque;
    if (obj) {
      const d = Util.distancia(obj.x, obj.y, m.x, m.y);
      if (a.tipo === 'cuerpo' || d > a.alcance * 0.9) { tx = obj.x - Math.sign(obj.x - m.x || 1) * 8; ty = obj.y + 1; }
      else { tx = m.x; ty = m.y; }
      if (a.tipo === 'proyectil' && d <= a.alcance) { tx = m.x; ty = m.y; }
    } else {
      const dir = j.mira || { x: 0, y: 1 };
      tx = j.x - dir.x * 16 + (dir.y ? -12 : 0);
      ty = j.y - dir.y * 12 + 2;
    }
    const dx = tx - m.x, dy = ty - m.y, dist = Math.hypot(dx, dy);
    if (Util.distancia(m.x, m.y, j.x, j.y) > 220) { m.x = j.x - 12; m.y = j.y + 2; }   // se perdió: aparece a tu lado
    else if (dist > 3) {
      const vel = Math.min(dist * 4, CONFIG.VELOCIDAD_JUGADOR * def.velocidad * (dist > 60 ? 1.6 : 1));
      m.x += dx / dist * vel * dt; m.y += dy / dist * vel * dt;
      if (Math.abs(dx) > 1) m.izquierda = dx < 0;
      m.moviendo = true;
    } else m.moviendo = false;
    if (obj) m.izquierda = obj.x < m.x;

    // Ataque
    if (obj && m.cd <= 0) {
      const d = Util.distancia(obj.x, obj.y, m.x, m.y);
      const mult = a.mult * this.factor(id);
      const op = { mascota: true, empuje: 18, origen: { x: m.x, y: m.y - 6 } };
      if (a.estado) { op.estado = { id: a.estado, prob: 0.5, turnos: 2 }; op.nivel = 1; }
      if (a.tipo === 'cuerpo' && d <= a.alcance + obj.radio) {
        Accion.danarEnemigo(obj, mult, op);
        m.cd = a.cadencia; m.ataque = 0.2;
      } else if (a.tipo === 'proyectil' && d <= a.alcance) {
        const ang = Math.atan2(obj.cy - (m.y - 6), obj.cx - m.x);
        Accion.disparar({ x: m.x, y: m.y + (def.vuela ? -2 : 1) }, a.proyectil, ang, { mult, ...op });
        m.cd = a.cadencia; m.ataque = 0.2;
      }
    }

    // Apoyo (curar / maná) mientras hay pelea
    if (def.apoyo && Torre.dentro() && Accion.enCombate()) {
      m.apoyo += dt;
      if (m.apoyo >= def.apoyo.cada) {
        m.apoyo = 0;
        const jd = Juego.datos.jugador, t = Accion.stats(), f = this.factor(id);
        if (def.apoyo.vida && jd.vida < t.vida && jd.vida > 0) {
          const c = Math.round(Math.min(t.vida - jd.vida, t.vida * def.apoyo.vida * f));
          jd.vida += c; Superpuesto.numero(...Iso.va(j.x, j.y, 22), '+' + c, 'cura'); Accion.chispas(j.x - 8, j.y - 8, '#7dffa0', 6, -30);
        }
        if (def.apoyo.mana && jd.mana < t.mana) {
          const c = Math.round(Math.min(t.mana - jd.mana, t.mana * def.apoyo.mana * f));
          jd.mana += c; Superpuesto.numero(...Iso.va(j.x, j.y, 22), '+' + c, 'mana');
        }
      }
    }
  },

  /** Canvas 12×11 de la mascota (se genera una vez) */
  sprite(id) {
    if (this._sprites[id]) return this._sprites[id];
    const def = MASCOTAS[id];
    const { canvas, ctx } = Util.crearCanvas(12, 11);
    def.sprite.forEach((fila, y) => [...fila].forEach((c, x) => {
      if (c === '.' || !def.paleta[c]) return;
      ctx.fillStyle = def.paleta[c]; ctx.fillRect(x, y, 1, 1);
    }));
    return (this._sprites[id] = canvas);
  },

  /** Dibuja una mascota en coordenadas de mundo */
  dibujarEn(ctx, cam, id, x, y, t, izquierda, moviendo, atacando) {
    const def = MASCOTAS[id];
    if (!def) return;
    const q = Iso.pant(x, y, cam), sx = q.x, sy = q.y;
    const vuelo = def.vuela ? 7 + Math.round(Math.sin(t * 5) * 1.5) : 0;
    const salto = !def.vuela && moviendo ? Math.round(Math.abs(Math.sin(t * 12)) * 2) : 0;
    Pixel.sombra(ctx, sx, sy, def.vuela ? 4 : 5, 2);
    const spr = this.sprite(id);
    ctx.save();
    let ox = sx - 6, oy = sy - 11 - vuelo - salto;
    if (atacando) ox += izquierda ? -2 : 2;
    if (izquierda) { ctx.translate(ox + 12, oy); ctx.scale(-1, 1); ctx.drawImage(spr, 0, 0); }
    else ctx.drawImage(spr, ox, oy);
    ctx.restore();
  },

  dibujar(ctx, cam, t) {
    const m = this.ent;
    if (m) this.dibujarEn(ctx, cam, m.id, m.x, m.y, t, m.izquierda, m.moviendo, m.ataque > 0);
  },

  /** Para el perfil en línea */
  perfil() {
    const id = this.activa();
    return id ? { id, nivel: this.nivel(id) } : null;
  }
};
