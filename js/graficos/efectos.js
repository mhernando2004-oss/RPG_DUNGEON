/* =====================================================================
   EFECTOS: ciclo de día y noche, iluminación y partículas
   ---------------------------------------------------------------------
   - La hora del juego vive en Juego.datos.mundo.hora (0-24).
   - De noche se oscurece la escena con el color --mundo-noche y se
     "recortan" círculos de luz en farolas, ventanas, fuegos...
   - Partículas: hojas (día), luciérnagas (noche), copos, chispas,
     humo y polvo en interiores.
   ===================================================================== */
const Efectos = {
  particulas: [],
  lucesDinamicas: [],      // luces de un solo fotograma (proyectiles, explosiones...): las rellena Accion
  capaLuz: null,
  temporizadores: new Map(),
  MAX_PARTICULAS: 600,

  /** 1 = pleno día, 0 = noche cerrada */
  /** Hora actual (en la pantalla de título se usa una hora fija de atardecer) */
  hora() {
    return Juego.datos ? Juego.datos.mundo.hora : Juego.horaDecorado;
  },

  luzDelDia() {
    const h = this.hora();
    if (h >= 8 && h < 18) return 1;
    if (h >= 18 && h < 21) return 1 - (h - 18) / 3;
    if (h >= 5 && h < 8) return (h - 5) / 3;
    return 0;
  },

  /** Tono cálido del amanecer/atardecer (0-1) */
  tonoCrepusculo() {
    const h = this.hora();
    if (h >= 17 && h < 20.5) return Math.sin(((h - 17) / 3.5) * Math.PI);
    if (h >= 5 && h < 8) return Math.sin(((h - 5) / 3) * Math.PI) * 0.7;
    return 0;
  },

  /* -------------------- Iluminación -------------------- */
  dibujarIluminacion(ctx, mapa, camara, t) {
    const ancho = ctx.canvas.width, alto = ctx.canvas.height;
    let oscuridad, colorNoche;
    if (mapa.exterior) {
      oscuridad = (1 - this.luzDelDia()) * 0.68;
      colorNoche = P.noche;
      // tinte anaranjado al atardecer
      const tono = this.tonoCrepusculo();
      if (tono > 0.01) {
        ctx.fillStyle = `rgba(255,140,70,${0.12 * tono})`;
        ctx.fillRect(0, 0, ancho, alto);
      }
    } else {
      oscuridad = (mapa.ambiente && mapa.ambiente.oscuridad) || 0.15;
      colorNoche = '#1a0f1c';
    }

    const luces = this.lucesDinamicas.length ? mapa.luces.concat(this.lucesDinamicas) : mapa.luces;
    if (oscuridad > 0.01) {
      if (!this.capaLuz || this.capaLuz.canvas.width !== ancho || this.capaLuz.canvas.height !== alto) {
        this.capaLuz = Util.crearCanvas(ancho, alto);
      }
      const c = this.capaLuz.ctx;
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, ancho, alto);
      c.fillStyle = Util.rgba(colorNoche, oscuridad);
      c.fillRect(0, 0, ancho, alto);
      c.globalCompositeOperation = 'destination-out';
      for (const l of luces) {
        if (l.soloNoche && mapa.exterior && oscuridad < 0.15) continue;
        const q = Iso.p(l.x, l.y), sx = q.x - camara.x, sy = q.y - camara.y;
        const radio = l.radio * 1.15 * (l.parpadeo ? 1 + Math.sin(t * 11 + l.x) * 0.05 + Math.sin(t * 23 + l.y) * 0.03 : 1);
        if (sx < -radio * 1.4 || sy < -radio || sx > ancho + radio * 1.4 || sy > alto + radio) continue;
        c.save(); c.translate(sx, sy); c.scale(1.35, 0.8);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, radio);
        g.addColorStop(0, `rgba(0,0,0,${l.intensidad})`);
        g.addColorStop(0.6, `rgba(0,0,0,${l.intensidad * 0.45})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(-radio, -radio, radio * 2, radio * 2);
        c.restore();
      }
      ctx.drawImage(this.capaLuz.canvas, 0, 0);
    }

    // Resplandor cálido aditivo (se nota más de noche)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const l of luces) {
      const fuerza = (l.soloNoche ? oscuridad : Math.max(0.12, oscuridad)) * l.intensidad * 0.5;
      if (fuerza < 0.02) continue;
      const q = Iso.p(l.x, l.y), sx = q.x - camara.x, sy = q.y - camara.y;
      const radio = l.radio * 0.8 * (l.parpadeo ? 1 + Math.sin(t * 9 + l.y) * 0.06 : 1);
      if (sx < -radio * 1.4 || sy < -radio || sx > ancho + radio * 1.4 || sy > alto + radio) continue;
      ctx.save(); ctx.translate(sx, sy); ctx.scale(1.35, 0.8);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radio);
      g.addColorStop(0, Util.rgba(l.color || P.luz, fuerza));
      g.addColorStop(1, Util.rgba(l.color || P.luz, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-radio, -radio, radio * 2, radio * 2);
      ctx.restore();
    }
    ctx.restore();
  },

  /* -------------------- Partículas -------------------- */
  /** Las partículas viven en el espacio de PANTALLA isométrico (sin cámara): se convierten al nacer */
  crear(p) {
    if (this.particulas.length >= this.MAX_PARTICULAS) return;
    if (!p.iso) { const q = Iso.p(p.x, p.y); p.x = q.x; p.y = q.y; p.iso = true; }
    p.vida = 0;
    this.particulas.push(p);
  },

  limpiar() { this.particulas.length = 0; this.temporizadores.clear(); },

  actualizar(dt, mapa, camara, t) {
    const ancho = camara.ancho, alto = camara.alto;
    const dia = this.luzDelDia();

    /* ----- Ambientales ----- */
    if (mapa.exterior) {
      // Hojas que caen (de día)
      if (dia > 0.3 && Math.random() < dt * 1.6 * dia) {
        const colores = [P.hierbaClara, '#d9a441', '#c9692f', P.bosqueClaro];
        this.crear({ iso: true, tipo: 'hoja', x: camara.x + Math.random() * (ancho + 60), y: camara.y - 6, vx: -8 - Math.random() * 10, vy: 12 + Math.random() * 8,
          max: 7, color: Util.elegir(colores), fase: Math.random() * 6 });
      }
      // Luciérnagas (de noche)
      if (dia < 0.5 && Math.random() < dt * 3 * (1 - dia)) {
        this.crear({ iso: true, tipo: 'luciernaga', x: camara.x + Math.random() * ancho, y: camara.y + Math.random() * alto, vx: 0, vy: 0, max: 4 + Math.random() * 3, fase: Math.random() * 6 });
      }
      // Copos sueltos (escarcha)
      if (CONFIG.ESCARCHA && Math.random() < dt * 2.2) {
        this.crear({ iso: true, tipo: 'copo', x: camara.x + Math.random() * (ancho + 40), y: camara.y - 4, vx: -4, vy: 10 + Math.random() * 6, max: 9, fase: Math.random() * 6 });
      }
    } else if (dia > 0.2 && Math.random() < dt * 2) {
      // Polvo flotando en la luz del interior
      this.crear({ iso: true, tipo: 'polvo', x: camara.x + Math.random() * ancho, y: camara.y + Math.random() * alto, vx: (Math.random() - 0.5) * 3, vy: -2 + Math.random() * 1, max: 4, fase: Math.random() * 6 });
    }

    /* ----- Emisores de objetos (humo, chispas) ----- */
    for (const e of mapa.emisores) {
      const q = Iso.p(e.x, e.y);
      if (q.x < camara.x - 80 || q.x > camara.x + ancho + 80 || q.y < camara.y - 120 || q.y > camara.y + alto + 80) continue;
      let acum = (this.temporizadores.get(e) || 0) + dt;
      while (acum > e.cada) {
        acum -= e.cada;
        if (e.tipo === 'humo') this.crear({ tipo: 'humo', x: e.x + (Math.random() - 0.5) * 3, y: e.y, vx: 3 + Math.random() * 4, vy: -10 - Math.random() * 5, max: 2.6, tam: 2 });
        if (e.tipo === 'chispa') this.crear({ tipo: 'chispa', x: e.x + (Math.random() - 0.5) * 6, y: e.y, vx: (Math.random() - 0.5) * 10, vy: -18 - Math.random() * 16, max: 0.6 + Math.random() * 0.6 });
      }
      this.temporizadores.set(e, acum);
    }

    /* ----- Movimiento ----- */
    for (let i = this.particulas.length - 1; i >= 0; i--) {
      const p = this.particulas[i];
      p.vida += dt;
      if (p.vida >= p.max) { this.particulas.splice(i, 1); continue; }
      switch (p.tipo) {
        case 'hoja':
          p.x += (p.vx + Math.sin(t * 2 + p.fase) * 14) * dt; p.y += p.vy * dt; break;
        case 'copo':
          p.x += (p.vx + Math.sin(t * 1.5 + p.fase) * 6) * dt; p.y += p.vy * dt; break;
        case 'luciernaga':
          p.vx += (Math.random() - 0.5) * 40 * dt; p.vy += (Math.random() - 0.5) * 40 * dt;
          p.vx *= 0.97; p.vy *= 0.97; p.x += p.vx * dt; p.y += p.vy * dt; break;
        case 'humo':
          p.x += p.vx * dt; p.y += p.vy * dt; p.tam = 2 + p.vida * 2.2; break;
        case 'chispa':
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 6 * dt; break;
        case 'polvo':
          p.x += (p.vx + Math.sin(t + p.fase) * 2) * dt; p.y += p.vy * dt; break;
        case 'fx': {
          // Partícula genérica de combate: gravedad (g) y rozamiento (roce)
          const roce = Math.pow(p.roce || 0.02, dt);
          p.vx *= roce; p.vy *= roce; p.vy += (p.g || 0) * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; break;
        }
      }
    }
  },

  dibujarParticulas(ctx, camara, t) {
    for (const p of this.particulas) {
      const x = Math.round(p.x - camara.x), y = Math.round(p.y - camara.y);
      const prog = p.vida / p.max;
      switch (p.tipo) {
        case 'hoja': {
          ctx.fillStyle = p.color;
          const giro = Math.sin(t * 5 + p.fase) > 0;
          ctx.fillRect(x, y, giro ? 2 : 1, giro ? 1 : 2);
          break;
        }
        case 'copo':
          ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - prog * 0.5)})`;
          ctx.fillRect(x, y, 1, 1);
          break;
        case 'luciernaga': {
          const brillo = (Math.sin(t * 4 + p.fase) * 0.5 + 0.5) * Math.sin(prog * Math.PI);
          ctx.fillStyle = `rgba(214,255,120,${0.25 * brillo})`;
          ctx.fillRect(x - 1, y - 1, 3, 3);
          ctx.fillStyle = `rgba(240,255,170,${brillo})`;
          ctx.fillRect(x, y, 1, 1);
          break;
        }
        case 'humo': {
          const s = Math.round(p.tam);
          ctx.fillStyle = `rgba(200,200,212,${0.45 * (1 - prog)})`;
          ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s);
          break;
        }
        case 'chispa':
          ctx.fillStyle = prog < 0.5 ? P.fuegoClaro : P.fuego;
          ctx.fillRect(x, y, 1, 1);
          break;
        case 'polvo':
          ctx.fillStyle = `rgba(255,240,200,${0.5 * Math.sin(prog * Math.PI)})`;
          ctx.fillRect(x, y, 1, 1);
          break;
        case 'fx': {
          const s = Math.max(1, Math.round((p.tam || 2) * (p.encoge === false ? 1 : 1 - prog * 0.8)));
          ctx.globalAlpha = p.fijo ? 1 : Math.min(1, (1 - prog) * 1.6);
          ctx.fillStyle = p.color2 && prog > 0.5 ? p.color2 : p.color;
          ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s);
          ctx.globalAlpha = 1;
          break;
        }
      }
    }
  }
};
