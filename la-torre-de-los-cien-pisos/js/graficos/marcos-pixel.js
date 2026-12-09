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

  /** Se llama una vez al arrancar: rellena las variables --marco-* */
  generar() {
    const r = document.documentElement.style;
    const fondo = '#161b31';
    r.setProperty('--marco-ventana', this.crear({ tam: 14, capas: ['#05060c', '#f2c14e', '#8a5e1c', '#05060c'], luz: '#3a4570', sombra: '#0c0f1e', relleno: fondo, remaches: '#fff3c4', muesca: 3 }));
    r.setProperty('--marco-panel', this.crear({ tam: 10, capas: ['#05060c', '#2f3858'], luz: '#3d4874', sombra: '#0c0f1e', relleno: '#121629' }));
    r.setProperty('--marco-tooltip', this.crear({ tam: 10, capas: ['#05060c', '#a9b1cc', '#05060c'], luz: '#2a3456', relleno: '#0d1120' }));
    r.setProperty('--marco-boton', this.crear({ tam: 10, capas: ['#05060c', '#4a5684'], luz: '#5d6aa0', sombra: '#1a2040', relleno: '#283157' }));
    r.setProperty('--marco-boton-hover', this.crear({ tam: 10, capas: ['#05060c', '#f2c14e'], luz: '#6d7ab0', sombra: '#1a2040', relleno: '#323d6b' }));
    r.setProperty('--marco-boton-dorado', this.crear({ tam: 10, capas: ['#05060c', '#fff1c4'], luz: '#ffe7a3', sombra: '#a87a22', relleno: '#f2c14e' }));
    r.setProperty('--marco-boton-peligro', this.crear({ tam: 10, capas: ['#05060c', '#a8384a'], luz: '#6a2a3a', sombra: '#2a0f16', relleno: '#41202c' }));
    r.setProperty('--marco-pestana', this.crear({ tam: 8, capas: ['#05060c'], luz: '#3d4874', sombra: '#141a30', relleno: '#222a4a', muesca: 1 }));
    r.setProperty('--marco-pestana-activa', this.crear({ tam: 8, capas: ['#05060c'], luz: '#fff1c4', sombra: '#a87a22', relleno: '#f2c14e', muesca: 1 }));
    // Mirilla del ratón (PC) para apuntar en la Torre: 17×17 a doble tamaño
    const { canvas, ctx } = Util.crearCanvas(34, 34);
    const p = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x * 2, y * 2, 2, 2); };
    for (const [x, y] of [[8, 1], [8, 2], [8, 3], [8, 4], [8, 12], [8, 13], [8, 14], [8, 15], [1, 8], [2, 8], [3, 8], [4, 8], [12, 8], [13, 8], [14, 8], [15, 8]]) {
      p(x - 1, y, '#05060c'); p(x + 1, y, '#05060c'); p(x, y - 1, '#05060c'); p(x, y + 1, '#05060c');
    }
    for (const [x, y] of [[8, 1], [8, 2], [8, 3], [8, 4], [8, 12], [8, 13], [8, 14], [8, 15], [1, 8], [2, 8], [3, 8], [4, 8], [12, 8], [13, 8], [14, 8], [15, 8]]) p(x, y, '#fff3c4');
    p(8, 8, '#ff5a5a');
    r.setProperty('--cursor-mirilla', 'url(' + canvas.toDataURL() + ') 17 17, crosshair');

    // Huecos de objeto: un marco por rareza
    const rarezas = {
      vacio: ['#05060c', '#232b47'], comun: ['#05060c', '#8f949c'], pococomun: ['#05060c', '#5fc25a'], raro: ['#05060c', '#4d9be6'],
      epico: ['#05060c', '#a65fe0'], legendario: ['#05060c', '#f2c14e'], mitico: ['#05060c', '#ff5a64']
    };
    const rellenos = { vacio: '#0b0e1a', comun: '#151a2c', pococomun: '#12241a', raro: '#10203a', epico: '#211336', legendario: '#2c2010', mitico: '#2c1016' };
    for (const [id, capas] of Object.entries(rarezas)) {
      const c = capas[1];
      r.setProperty('--marco-slot-' + id, this.crear({ tam: 10, capas, luz: id === 'vacio' ? '#141a30' : Util.tono(c, -0.35), sombra: '#05060c', relleno: rellenos[id] }));
    }
  }
};
