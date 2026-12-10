/* =====================================================================
   ITEMS: creación de instancias, estadísticas, nombres y precios
   ===================================================================== */
const STATS_CLAVES = ['vida', 'mana', 'ataque', 'defensa', 'velocidad', 'critico'];
const NOMBRES_STAT = { vida: 'Vida', mana: 'Maná', ataque: 'Ataque', defensa: 'Defensa', velocidad: 'Velocidad', critico: 'Crítico' };
const TIPOS_APILABLES = ['consumible', 'material', 'gema', 'mision'];
const TIPOS_EQUIPO = HUECOS_EQUIPO.map(h => h.id);

const Items = {
  contador: 0,
  uid() { return 'i' + Date.now().toString(36) + (this.contador++).toString(36) + Math.floor(Math.random() * 1e4).toString(36); },

  base(it) { return CATALOGO[typeof it === 'string' ? it : it.base]; },
  apilable(it) { const b = this.base(it); return b && TIPOS_APILABLES.includes(b.tipo); },
  esEquipo(it) { const b = this.base(it); return b && TIPOS_EQUIPO.includes(b.tipo); },
  rareza(it) { return RAREZAS.find(r => r.id === (it.rareza || 'comun')) || RAREZAS[0]; },
  indiceRareza(id) { return Math.max(0, RAREZAS.findIndex(r => r.id === id)); },

  /** Crea una instancia de objeto */
  crear(id, op = {}) {
    const b = CATALOGO[id];
    if (!b) { console.warn('Objeto desconocido', id); return null; }
    if (TIPOS_APILABLES.includes(b.tipo)) return { uid: this.uid(), base: id, cantidad: op.cantidad || 1 };
    const rareza = op.rareza || 'comun';
    const r = RAREZAS.find(x => x.id === rareza) || RAREZAS[0];
    // Bonificaciones aleatorias distintas entre sí
    const bonus = {};
    const pool = [...BONUS_ALEATORIOS].sort(() => Math.random() - 0.5).slice(0, r.bonus);
    const factorNivel = 1 + ((b.nivel || 1) - 1) * 0.22;
    for (const p of pool) bonus[p.stat] = Math.max(1, Math.round(Util.aleatorio(p.min, p.max + 1) * factorNivel * (0.8 + this.indiceRareza(rareza) * 0.1)));
    return { uid: this.uid(), base: id, rareza, mejora: 0, gemas: new Array(r.huecos).fill(null), bonus, bloqueado: false };
  },

  /** Rareza aleatoria. suerte > 1 aumenta las probabilidades de las rarezas altas */
  rarezaAleatoria(suerte = 1, minimo = 'comun') {
    const min = this.indiceRareza(minimo);
    const pesos = RAREZAS.map((r, i) => i < min ? 0 : (i === 0 ? r.prob : r.prob * suerte));
    let total = pesos.reduce((a, b) => a + b, 0), tirada = Math.random() * total;
    for (let i = 0; i < pesos.length; i++) { tirada -= pesos[i]; if (tirada <= 0) return RAREZAS[i].id; }
    return RAREZAS[min].id;
  },

  /** Estadísticas finales de una pieza de equipo (rareza + mejora + bonus + gemas) */
  stats(it) {
    const b = this.base(it), r = this.rareza(it);
    const res = {};
    if (!b) return res;
    for (const [k, v] of Object.entries(b.stats || {})) res[k] = Math.round(v * ECONOMIA.MULT_EQUIPO * r.mult * (1 + 0.1 * (it.mejora || 0)));
    for (const [k, v] of Object.entries(it.bonus || {})) res[k] = (res[k] || 0) + v;
    for (const g of it.gemas || []) {
      if (!g) continue;
      for (const [k, v] of Object.entries(CATALOGO[g].gema)) res[k] = (res[k] || 0) + v;
    }
    return res;
  },

  nombre(it) {
    const b = this.base(it);
    return b.nombre + (it.mejora ? ' +' + it.mejora : '');
  },

  precioCompra(id, rareza = 'comun') {
    const r = RAREZAS.find(x => x.id === rareza) || RAREZAS[0];
    return Math.round(CATALOGO[id].precio * r.mult * ECONOMIA.MULT_PRECIO_COMPRA);
  },

  precioVenta(it) {
    const b = this.base(it);
    if (b.tipo === 'mision') return 0;
    if (this.apilable(it)) return Math.max(1, Math.floor(b.precio * 0.4));
    return Math.max(1, Math.floor(b.precio * this.rareza(it).mult * (1 + 0.15 * (it.mejora || 0)) * 0.35));
  },

  /** ¿Puede el jugador equiparlo? Devuelve el motivo si no */
  motivoNoEquipar(it, j) {
    const b = this.base(it);
    if (!TIPOS_EQUIPO.includes(b.tipo)) return 'No se puede equipar';
    if (b.clases && !b.clases.includes(j.clase)) return 'Solo para ' + b.clases.map(c => CLASES[c].nombre).join(', ');
    if ((b.nivel || 1) > j.nivel) return 'Necesitas nivel ' + b.nivel;
    return null;
  },

  /** Imagen del icono (se genera una vez por objeto base) */
  cacheIconos: {},
  icono(it) {
    const id = typeof it === 'string' ? it : it.base;
    const b = CATALOGO[id];
    // 1.º sprite dibujado a mano del atlas (packs de arte), 2.º icono pintado por código
    if (Atlas.existe('item_' + id)) return Atlas.url('item_' + id);
    if (IconosPintados.existe(b.icono)) return IconosPintados.pixel(b.icono, b.colores);
    return this.iconoPixel(id);
  },

  /** Icono pixel art 12×12 (se usa en el mundo: botín en el suelo) */
  iconoPixel(it) {
    const id = typeof it === 'string' ? it : it.base;
    if (this.cacheIconos[id]) return this.cacheIconos[id];
    const b = CATALOGO[id];
    const mapa = ICONOS_ITEMS[b.icono] || ICONOS[b.icono];
    const { canvas, ctx } = Util.crearCanvas(12, 12);
    if (mapa) {
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
        const l = mapa[y][x];
        if (l === '.') continue;
        ctx.fillStyle = (b.colores && b.colores[l]) || COLORES_ITEM_DEFECTO[l] || COLORES_ICONO[l] || '#f0f';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return (this.cacheIconos[id] = canvas.toDataURL());
  },

  /** Icono como canvas (para dibujarlo en el mundo, p. ej. botín en el suelo) */
  cacheLienzos: {},
  lienzoIcono(it) {
    const id = typeof it === 'string' ? it : it.base;
    if (this.cacheLienzos[id]) return this.cacheLienzos[id];
    if (Atlas.existe('item_' + id)) return (this.cacheLienzos[id] = Atlas.lienzo('item_' + id));
    const img = new Image();
    img.src = this.iconoPixel(id);
    return (this.cacheLienzos[id] = img);
  },

  /** Icono de habilidad o de cualquier mapa con colores propios */
  iconoLibre(nombre, colores = {}) {
    if (IconosPintados.existe(nombre)) return IconosPintados.pixel(nombre, colores);
    const clave = nombre + JSON.stringify(colores);
    if (this.cacheIconos[clave]) return this.cacheIconos[clave];
    const mapa = ICONOS_ITEMS[nombre] || ICONOS[nombre];
    const { canvas, ctx } = Util.crearCanvas(12, 12);
    if (mapa) for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const l = mapa[y][x];
      if (l === '.') continue;
      ctx.fillStyle = colores[l] || COLORES_ITEM_DEFECTO[l] || COLORES_ICONO[l] || '#f0f';
      ctx.fillRect(x, y, 1, 1);
    }
    return (this.cacheIconos[clave] = canvas.toDataURL());
  }
};
