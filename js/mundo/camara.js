/* =====================================================================
   CÁMARA
   Sigue al jugador con suavizado y no se sale de los bordes del mapa.
   ===================================================================== */
const Camara = {
  x: 0, y: 0, ancho: 320, alto: 180,
  objetivoX: 0, objetivoY: 0,
  sacudida: 0, sacudidaT: 0, sacudidaMax: 0.0001,  // temblor de cámara (golpes fuertes, jefes)

  /** Hace temblar la cámara: intensidad en píxeles durante 'duracion' segundos */
  temblor(intensidad, duracion) {
    if (Juego.ajustes && Juego.ajustes.temblor === false) return;
    if (intensidad >= this.sacudida * (this.sacudidaT / this.sacudidaMax)) {
      this.sacudida = intensidad; this.sacudidaT = duracion; this.sacudidaMax = duracion;
    }
  },

  /** Una vez por fotograma: calcula el desplazamiento del temblor */
  actualizarTemblor(dt) {
    this.ox = this.oy = 0;
    if (this.sacudidaT <= 0) return;
    this.sacudidaT = Math.max(0, this.sacudidaT - dt);
    const f = this.sacudida * (this.sacudidaT / this.sacudidaMax);
    this.ox = (Math.random() * 2 - 1) * f; this.oy = (Math.random() * 2 - 1) * f;
  },
  ox: 0, oy: 0,

  redimensionar(ancho, alto) { this.ancho = ancho; this.alto = alto; },

  /** Coloca la cámara centrada en un punto (sin suavizado) */
  centrar(px, py, mapa) {
    this.calcularObjetivo(px, py, mapa);
    this.x = this.objetivoX; this.y = this.objetivoY;
  },

  /** px, py: punto del MUNDO a centrar. La cámara vive en el espacio isométrico de pantalla. */
  calcularObjetivo(px, py, mapa) {
    const q = Iso.p(px, py);
    let x = q.x - this.ancho / 2, y = q.y - this.alto / 2;
    // Límites: el rombo del mapa con un margen (en exteriores se ve el bosque de alrededor)
    const m = mapa.exterior ? 70 : 30;
    const minX = -mapa.altoPx - m, maxX = mapa.anchoPx + m;
    const minY = -m - 50, maxY = (mapa.anchoPx + mapa.altoPx) / 2 + m;
    if (maxX - minX <= this.ancho) x = (minX + maxX - this.ancho) / 2;
    else x = Util.limitar(x, minX, maxX - this.ancho);
    if (maxY - minY <= this.alto) y = (minY + maxY - this.alto) / 2;
    else y = Util.limitar(y, minY, maxY - this.alto);
    this.objetivoX = x; this.objetivoY = y;
  },

  seguir(px, py, mapa, dt) {
    this.calcularObjetivo(px, py, mapa);
    const k = 1 - Math.pow(0.0005, dt); // suavizado independiente de los FPS
    this.x += (this.objetivoX - this.x) * k;
    this.y += (this.objetivoY - this.y) * k;
  },

  /** Posición redondeada para dibujar píxeles nítidos */
  get vista() {
    return { x: Math.round(this.x + this.ox), y: Math.round(this.y + this.oy), ancho: this.ancho, alto: this.alto };
  }
};
