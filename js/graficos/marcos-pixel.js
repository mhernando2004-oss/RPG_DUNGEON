/* =====================================================================
   MARCOS PIXEL ART PARA LA INTERFAZ
   Genera pequeñas imágenes de marco (esquinas recortadas, contorno,
   filo de color y bisel) y las deja en variables CSS para usarlas con
   border-image a doble tamaño y sin suavizado. Así las ventanas, los
   huecos de objeto y los botones se ven como pixel art de verdad.
   ===================================================================== */
const MarcosPixel = {
  /**
   * @param {object} d
   *  tam: lado de la imagen · capas: colores de fuera a dentro (1 px cada uno)
   *  luz/sombra: bisel interior (arriba-izquierda / abajo-derecha) · relleno: centro
   *  muesca: píxeles recortados en cada esquina
   */
  crear(d) {
    const tam = d.tam, { canvas, ctx } = Util.crearCanvas(tam, tam);
    const n = d.capas.length;
    for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
      // Esquinas recortadas en diagonal
      const ex = Math.min(x, tam - 1 - x), ey = Math.min(y, tam - 1 - y);
      if (ex + ey < (d.muesca ?? 2)) continue;
      const r = Math.min(ex, ey);
      let color;
      if (r < n) color = d.capas[r];
      else if (r === n && d.luz && (y === n || x === n) && x < tam - 1 - n && y < tam - 1 - n) color = d.luz;
      else if (r === n && d.sombra && (y === tam - 1 - n || x === tam - 1 - n)) color = d.sombra;
      else color = d.relleno;
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
    // Remaches dorados en las esquinas (ventanas grandes)
    if (d.remaches) {
      ctx.fillStyle = d.remaches;
      for (const [x, y] of [[2, 2], [tam - 3, 2], [2, tam - 3], [tam - 3, tam - 3]]) ctx.fillRect(x, y, 1, 1);
    }
    return 'url(' + canvas.toDataURL() + ')';
  },

  /**
   * Marco ornamentado (estilo "Crimson"): filete de bronce y oro, esquinas con
   * volutas y una gema carmesí. tam par; el borde útil es tam/2.
   */
  crearOrnado(d) {
    const tam = d.tam, { canvas, ctx } = Util.crearCanvas(tam, tam);
    const px = (x, y, c) => { if (!c) return; ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
    const m = tam - 1;
    // Relleno y filetes (de fuera a dentro)
    for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
      const r = Math.min(x, y, m - x, m - y);
      const c = r === 0 ? d.negro : r === 1 ? d.bronce : r === 2 ? d.oro : r === 3 ? d.negro : r === 4 ? d.interior : d.relleno;
      px(x, y, c);
    }
    // Esquinas: escuadra dorada, voluta y gema (se repite en las cuatro con simetría)
    const esquina = [
      // [x, y, color]  (coordenadas en la esquina superior izquierda)
      [0, 0, null], [1, 0, null], [0, 1, null],
      [1, 1, d.negro], [2, 1, d.oro], [1, 2, d.oro], [2, 2, d.claro],
      [3, 2, d.oro], [2, 3, d.oro], [4, 2, d.oro], [2, 4, d.oro],
      [3, 3, d.gema], [4, 3, d.gemaOscura], [3, 4, d.gemaOscura], [4, 4, d.gemaOscura], [3, 3, d.gemaLuz],
      [5, 3, d.oro], [3, 5, d.oro], [5, 4, d.negro], [4, 5, d.negro],
      [6, 4, d.oro], [4, 6, d.oro], [7, 4, d.bronce], [4, 7, d.bronce],
      [5, 5, d.oro], [6, 5, d.negro], [5, 6, d.negro]
    ];
    for (const [x, y, c] of esquina) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const X = sx > 0 ? x : m - x, Y = sy > 0 ? y : m - y;
      if (c === null) ctx.clearRect(X, Y, 1, 1); else px(X, Y, c);
    }
    // Remate central en los lados (pequeño rombo dorado)
    if (d.remate) {
      const h = tam / 2;
      for (const [x, y] of [[h - 1, 1], [h, 1], [h - 1, m - 1], [h, m - 1], [1, h - 1], [1, h], [m - 1, h - 1], [m - 1, h]]) px(x, y, d.claro);
    }
    return 'url(' + canvas.toDataURL() + ')';
  },

  /** Se llama una vez al arrancar: rellena las variables --marco-* */
  generar() {
    const r = document.documentElement.style;
    const C = { negro: '#050403', bronce: '#5a4224', oro: '#c79a52', claro: '#f2d99a', interior: '#1c1610', relleno: '#110e0b',
                gema: '#c0303a', gemaOscura: '#6e1218', gemaLuz: '#ff9a8a' };
    r.setProperty('--marco-ventana', this.crearOrnado({ tam: 24, ...C }));
    r.setProperty('--marco-tooltip', this.crearOrnado({ tam: 20, ...C, relleno: '#0c0a08', interior: '#16120d' }));
    r.setProperty('--marco-panel', this.crear({ tam: 10, capas: ['#050403', '#3a2e1e'], luz: '#2c2418', sombra: '#0a0806', relleno: 'rgba(14,11,8,0.88)' }));
    r.setProperty('--marco-boton', this.crear({ tam: 10, capas: ['#050403', '#6a5232'], luz: '#3a3022', sombra: '#120e0a', relleno: '#211b14' }));
    r.setProperty('--marco-boton-hover', this.crear({ tam: 10, capas: ['#050403', '#d6ad5c'], luz: '#4a3c28', sombra: '#120e0a', relleno: '#2c2419' }));
    r.setProperty('--marco-boton-dorado', this.crear({ tam: 10, capas: ['#050403', '#d6ad5c'], luz: '#c0444a', sombra: '#4a0c12', relleno: '#8a1c24' }));
    r.setProperty('--marco-boton-peligro', this.crear({ tam: 10, capas: ['#050403', '#7a2a2a'], luz: '#4a1a1a', sombra: '#1a0808', relleno: '#2e1010' }));
    r.setProperty('--marco-pestana', this.crear({ tam: 8, capas: ['#050403'], luz: '#3a2e20', sombra: '#120e0a', relleno: '#1c1712', muesca: 1 }));
    r.setProperty('--marco-pestana-activa', this.crear({ tam: 8, capas: ['#050403', '#d6ad5c'], luz: '#4a3a24', sombra: '#120e0a', relleno: '#2a2016', muesca: 1 }));
    // Mirilla del ratón (PC) para apuntar en la Torre: 17×17 a doble tamaño
    const { canvas, ctx } = Util.crearCanvas(34, 34);
    const p = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x * 2, y * 2, 2, 2); };
    for (const [x, y] of [[8, 1], [8, 2], [8, 3], [8, 4], [8, 12], [8, 13], [8, 14], [8, 15], [1, 8], [2, 8], [3, 8], [4, 8], [12, 8], [13, 8], [14, 8], [15, 8]]) {
      p(x - 1, y, '#090806'); p(x + 1, y, '#090806'); p(x, y - 1, '#090806'); p(x, y + 1, '#090806');
    }
    for (const [x, y] of [[8, 1], [8, 2], [8, 3], [8, 4], [8, 12], [8, 13], [8, 14], [8, 15], [1, 8], [2, 8], [3, 8], [4, 8], [12, 8], [13, 8], [14, 8], [15, 8]]) p(x, y, '#fff3c4');
    p(8, 8, '#ff5a5a');
    r.setProperty('--cursor-mirilla', 'url(' + canvas.toDataURL() + ') 17 17, crosshair');

    // Huecos de objeto: marco fino del color de la rareza (el fondo degradado va en CSS)
    const rarezas = { vacio: '#2a2219', comun: '#8c8a86', pococomun: '#5fbf4a', raro: '#3f9be8', epico: '#b05ce8', legendario: '#f0a530', mitico: '#ff5a3c' };
    for (const [id, c] of Object.entries(rarezas)) {
      r.setProperty('--marco-slot-' + id, this.crear({ tam: 8, capas: ['#050403', c], luz: id === 'vacio' ? '#1e1812' : Util.tono(c, 0.35), sombra: Util.tono(c, -0.45), muesca: 1 }));
    }
  }
};
