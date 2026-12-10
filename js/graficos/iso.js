/* =====================================================================
   PROYECCIÓN ISOMÉTRICA (2:1, estilo ARPG)
   ---------------------------------------------------------------------
   La lógica del juego sigue en coordenadas de MUNDO (x, y en píxeles,
   los mismos tiles de 16 px de siempre). Solo el dibujo pasa por aquí:
     pantalla.x = x − y        pantalla.y = (x + y) / 2 − altura
   Un tile de 16×16 se ve como un rombo de 32×16.
   Convención de "altura": un punto a h píxeles del suelo sobre (x, y)
   se guarda en el mundo como (x − h, y − h) → Iso.v(x, y, h). Así los
   golpes, proyectiles y números flotan justo encima de los pies.
   ===================================================================== */
const Iso = {
  /** Mundo → pantalla (sin cámara) */
  p(x, y) { return { x: x - y, y: (x + y) * 0.5 }; },
  /** Pantalla → mundo (sin cámara) */
  inv(ix, iy) { return { x: iy + ix * 0.5, y: iy - ix * 0.5 }; },
  /** Mundo → pantalla restando la cámara (redondeado: píxeles nítidos) */
  pant(x, y, cam) { return { x: Math.round(x - y - cam.x), y: Math.round((x + y) * 0.5 - cam.y) }; },
  /** Punto a 'h' píxeles de altura sobre (x, y), en coordenadas de mundo */
  v(x, y, h) { return { x: x - h, y: y - h }; },
  va(x, y, h) { return [x - h, y - h]; },
  /** Altura en el suelo de un punto "visual" (inverso de v para alturas conocidas) */
  suelo(x, y, h) { return { x: x + h, y: y + h }; },

  /** Vector de pantalla → vector de mundo (direcciones de movimiento) */
  vMundo(sx, sy) { return { x: sy + sx * 0.5, y: sy - sx * 0.5 }; },
  /** Vector de mundo → vector de pantalla */
  vPant(vx, vy) { return { x: vx - vy, y: (vx + vy) * 0.5 }; },

  /** Coloca el contexto sobre el plano del suelo: se dibuja con coordenadas de mundo */
  planoSuelo(ctx, cam) { ctx.setTransform(1, 0.5, -1, 0.5, -cam.x, -cam.y); },
  /** Plano vertical de la cara SUR de un muro cuya base está en y = yBase (para dibujar "de frente") */
  planoFachadaSur(ctx, cam, yBase) { ctx.setTransform(1, 0.5, 0, 1, -yBase - cam.x, -yBase * 0.5 - cam.y); },
  normal(ctx) { ctx.setTransform(1, 0, 0, 1, 0, 0); },

  /** Línea de píxeles (para rombos y contornos nítidos). 'trazo': cada cuántos píxeles hay hueco (0 = continua) */
  lineaPixel(ctx, a, b, trazo = 0) {
    const dx = b.x - a.x, dy = b.y - a.y, n = Math.max(Math.abs(dx), Math.abs(dy));
    for (let i = 0; i <= n; i++) {
      if (trazo && (i % (trazo + 2)) >= trazo) continue;
      ctx.fillRect(Math.round(a.x + dx * i / n), Math.round(a.y + dy * i / n), 1, 1);
    }
  },

  /** Proyección 3D: (x, y, z) del mundo → pantalla sin cámara */
  p3(x, y, z) { return { x: x - y, y: (x + y) * 0.5 - z }; }
};

/* ------------------------- Ruido y colores ------------------------- */
const Ruido = {
  h(x, y, s = 0) {
    const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
    return v - Math.floor(v);
  },
  /** Ruido de valor suave (0-1) */
  v(x, y, s = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const a = this.h(xi, yi, s), b = this.h(xi + 1, yi, s), c = this.h(xi, yi + 1, s), d = this.h(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  },
  /** Dos octavas */
  f(x, y, s = 0) { return this.v(x, y, s) * 0.65 + this.v(x * 2.3, y * 2.3, s + 9) * 0.35; }
};

const RGB = {
  cache: {},
  de(hex) {
    if (this.cache[hex]) return this.cache[hex];
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return (this.cache[hex] = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
  },
  mezcla(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
  escala(a, f) { return [a[0] * f, a[1] * f, a[2] * f]; },
  css(a, al = 1) { return `rgba(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])},${al})`; }
};
