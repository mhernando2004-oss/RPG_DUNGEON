/* =====================================================================
   PIXEL: utilidades de dibujo pixel art
   - rect / contorno: rectángulos con borde oscuro
   - texto en fuente 3×5 para carteles dentro del mundo ("PISO 1", "TIENDA")
   - conversión de los iconos de datos/iconos.js a imágenes
   ===================================================================== */
const Pixel = {
  /** Rellena un rectángulo (coordenadas redondeadas para que no se emborrone) */
  rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  },

  /** Rectángulo con contorno de 1px del color de contorno */
  caja(ctx, x, y, w, h, relleno, borde = P.contorno) {
    Pixel.rect(ctx, x, y, w, h, borde);
    Pixel.rect(ctx, x + 1, y + 1, w - 2, h - 2, relleno);
  },

  /** Círculo/elipse pixelada rellena */
  elipse(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      const ancho = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
      ctx.fillRect(Math.round(cx - ancho), Math.round(cy + y), ancho * 2 || 1, 1);
    }
  },

  /** Sombra suave bajo personajes y objetos */
  sombra(ctx, cx, cy, rx, ry = 2) {
    ctx.fillStyle = P.sombra;
    Pixel.elipse(ctx, cx, cy, rx, ry, P.sombra);
  },

  /* ---------------- Fuente 3×5 para carteles ---------------- */
  FUENTE: {
    A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'],
    D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
    G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
    J: ['..#', '..#', '..#', '#.#', '.#.'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
    M: ['#.#', '###', '###', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
    P: ['##.', '#.#', '##.', '#..', '#..'], Q: ['.#.', '#.#', '#.#', '##.', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
    S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
    V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
    Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
    0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'],
    3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '##.', '..#', '##.'],
    6: ['.##', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'],
    9: ['###', '#.#', '###', '..#', '##.'], ' ': ['...', '...', '...', '...', '...'], '!': ['.#.', '.#.', '.#.', '...', '.#.'],
    '-': ['...', '...', '###', '...', '...'], '+': ['...', '.#.', '###', '.#.', '...'], ':': ['...', '.#.', '...', '.#.', '...']
  },

  anchoTexto(texto) { return texto.length * 4 - 1; },

  texto(ctx, texto, x, y, color) {
    ctx.fillStyle = color;
    texto = texto.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    for (let i = 0; i < texto.length; i++) {
      const glifo = Pixel.FUENTE[texto[i]] || Pixel.FUENTE[' '];
      for (let fy = 0; fy < 5; fy++) {
        for (let fx = 0; fx < 3; fx++) {
          if (glifo[fy][fx] === '#') ctx.fillRect(Math.round(x + i * 4 + fx), Math.round(y + fy), 1, 1);
        }
      }
    }
  },

  /** Texto con contorno (para que se lea sobre cualquier fondo) */
  textoContorno(ctx, texto, x, y, color, borde = P.contorno) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) Pixel.texto(ctx, texto, x + dx, y + dy, borde);
    Pixel.texto(ctx, texto, x, y, color);
  },

  /* ---------------- Iconos de datos/iconos.js ---------------- */
  iconosURL: {},

  dibujarIcono(ctx, nombre, x, y, escala = 1) {
    const mapa = ICONOS[nombre];
    if (!mapa) return;
    for (let fy = 0; fy < mapa.length; fy++) {
      for (let fx = 0; fx < mapa[fy].length; fx++) {
        const c = COLORES_ICONO[mapa[fy][fx]];
        if (c) { ctx.fillStyle = c; ctx.fillRect(x + fx * escala, y + fy * escala, escala, escala); }
      }
    }
  },

  /** Convierte todos los iconos a data URL y los asigna a <img data-icono="..."> */
  generarIconos() {
    for (const nombre of Object.keys(ICONOS)) {
      const { canvas, ctx } = Util.crearCanvas(12, 12);
      Pixel.dibujarIcono(ctx, nombre, 0, 0, 1);
      Pixel.iconosURL[nombre] = canvas.toDataURL();
    }
    Pixel.aplicarIconos(document);
  },

  aplicarIconos(raiz) {
    raiz.querySelectorAll('img[data-icono]').forEach(img => {
      const url = Pixel.iconosURL[img.dataset.icono];
      if (url) img.src = url;
    });
  }
};
