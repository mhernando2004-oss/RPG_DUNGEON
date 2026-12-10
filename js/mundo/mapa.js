/* =====================================================================
   MAPA
   Carga una zona de datos/mapas.js: tiles, objetos, NPCs, colisiones,
   luces y puertas. El suelo se prerenderiza una sola vez.
   ===================================================================== */
class Mapa {
  constructor(id) {
    const def = MAPAS[id];
    if (!def) throw new Error('Mapa desconocido: ' + id);
    this.id = id;
    this.nombre = def.nombre;
    this.ancho = def.ancho;
    this.alto = def.alto;
    this.exterior = !!def.exterior;
    this.ambiente = def.ambiente || null;
    this.inicio = def.inicio;
    this.filas = def.tiles;
    this.relleno = def.relleno || (this.exterior ? 'T' : 'W'); // lo que hay fuera de los bordes
    this.tema = def.tema || null;          // colores de los pisos de la Torre
    this.subtitulo = def.subtitulo || null;
    // Escarcha (nieve en tejados y copas): por zona; El Claro es invierno, Villa Aurora primavera
    this.escarcha = def.escarcha !== undefined ? !!def.escarcha : true;
    CONFIG.ESCARCHA = this.escarcha;

    // Objetos (copia para no modificar los datos originales)
    this.objetos = Util.copiaProfunda(def.objetos);
    for (const o of this.objetos) Objetos.preparar(o, this);

    this.solidos = this.objetos.flatMap(o => o.solidos || []);
    this.luces = this.objetos.flatMap(o => o.luces || []);
    this.emisores = this.objetos.flatMap(o => o.emisores || []);
    this.puertas = this.calcularPuertas();

    // NPCs de esta zona y enemigos (solo en la Torre)
    this.npcs = NPCS.filter(n => n.mapa === id).map(n => new NPC(n));
    this.enemigos = (def.enemigos || []).map(e => new Enemigo(e, def.piso || 1));

    // Suelo prerenderizado
    EscenaIso.construir(this);
  }

  get anchoPx() { return this.ancho * CONFIG.TILE; }
  get altoPx() { return this.alto * CONFIG.TILE; }

  tile(x, y) {
    if (x < 0 || y < 0 || x >= this.ancho || y >= this.alto) return this.relleno;
    return this.filas[y][x];
  }

  esSolido(tx, ty) {
    const def = TILES[this.tile(tx, ty)];
    return !def || def.solido;
  }

  /** ¿El rectángulo (en píxeles) choca con tiles u objetos sólidos? */
  colisiona(caja) {
    const T = CONFIG.TILE;
    const x0 = Math.floor(caja.x / T), x1 = Math.floor((caja.x + caja.w - 0.01) / T);
    const y0 = Math.floor(caja.y / T), y1 = Math.floor((caja.y + caja.h - 0.01) / T);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.esSolido(tx, ty)) return true;
      }
    }
    for (const s of this.solidos) if (Util.rectsSeSolapan(caja, s)) return true;
    return false;
  }

  /** Zonas que cambian de mapa al pisarlas (puertas de edificios y salidas) */
  calcularPuertas() {
    const T = CONFIG.TILE, lista = [];
    for (const o of this.objetos) {
      if (o.tipo === 'edificio' && o.puerta) {
        lista.push({
          rect: { x: o.puerta.x * T + 3, y: (o.y + o.h - 1) * T + 2, w: o.puerta.w * T - 6, h: 12 },
          destino: o.puerta.destino, objeto: o
        });
      }
      if (o.tipo === 'borde' && o.destino) {
        lista.push({ rect: { x: o.px, y: o.py, w: o.w * T, h: o.h * T }, destino: o.destino, objeto: o });
      }
      if (o.tipo === 'salida' && o.destino) {
        lista.push({ rect: { x: o.px, y: o.py + 2, w: o.w * T, h: 14 }, destino: o.destino, objeto: o });
      }
      // Torre: escalera (subir) y portal (volver al Claro)
      if (o.tipo === 'escalera') lista.push({ rect: { x: o.px + 4, y: o.py, w: o.w * T - 8, h: 8 }, accion: 'subir', objeto: o });
      if (o.tipo === 'portal') lista.push({ rect: { x: o.px + 6, y: o.py + 4, w: o.w * T - 12, h: 8 }, accion: 'portal', objeto: o });
    }
    return lista;
  }

  /** Lista de cosas con las que se puede interactuar (objetos y NPCs) */
  interactuables() {
    const T = CONFIG.TILE;
    const lista = [];
    for (const o of this.objetos) {
      if (!o.interaccion && !o.accionInteraccion) continue;
      if (o.accionInteraccion && !o.etiqueta) continue; // p. ej. cofre ya abierto
      const a = o.areaInteraccion;
      const rect = a ? { x: a.x * T, y: a.y * T, w: a.w * T, h: a.h * T } : { x: o.px, y: o.py, w: o.w * T, h: o.h * T };
      lista.push({ tipo: 'objeto', objeto: o, rect, etiqueta: o.etiqueta || 'Examinar', dialogo: o.interaccion, accion: o.accionInteraccion });
    }
    for (const n of this.npcs) {
      lista.push({ tipo: 'npc', npc: n, rect: { x: n.x - 7, y: n.y - 18, w: 14, h: 18 }, etiqueta: 'Hablar', alcance: n.def.alcance || 0 });
    }
    return lista;
  }
}
