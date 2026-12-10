/* =====================================================================
   ATLAS: sprites dibujados a mano (packs de arte, ver CREDITOS.md)
   ---------------------------------------------------------------------
   Todo va en una sola imagen (js/datos/atlas.js, en base64). Aquí se
   carga y se recorta:
     Atlas.dibujar(ctx, 'templo', x, y, { espejo, escala, alpha })
     Atlas.url('item_espada_hierro')   → imagen para el HTML
     Atlas.lienzo('cristal_3')         → canvas recortado (caché)
   ===================================================================== */
const Atlas = {
  img: null,
  listo: false,
  _lienzos: {},
  _urls: {},

  cargar() {
    return new Promise(ok => {
      const im = new Image();
      im.onload = () => { this.img = im; this.listo = true; ok(); };
      im.onerror = () => { console.warn('No se pudo cargar el atlas de sprites'); ok(); };
      im.src = ATLAS_PNG;
    });
  },

  existe(nombre) { return this.listo && !!ATLAS_SPRITES[nombre]; },
  tam(nombre) { const s = ATLAS_SPRITES[nombre]; return s ? { w: s[2], h: s[3] } : { w: 0, h: 0 }; },

  /** Canvas con el sprite recortado (se crea una vez) */
  lienzo(nombre) {
    if (this._lienzos[nombre]) return this._lienzos[nombre];
    const s = ATLAS_SPRITES[nombre];
    if (!s || !this.img) return null;
    const { canvas, ctx } = Util.crearCanvas(s[2], s[3]);
    ctx.drawImage(this.img, s[0], s[1], s[2], s[3], 0, 0, s[2], s[3]);
    return (this._lienzos[nombre] = canvas);
  },

  /** Imagen (data URL) para usar en <img> */
  url(nombre) {
    if (this._urls[nombre]) return this._urls[nombre];
    const c = this.lienzo(nombre);
    return c ? (this._urls[nombre] = c.toDataURL()) : '';
  },

  /** Versión teñida / en blanco del sprite (golpes, avisos de ataque) */
  _tintes: {},
  tenido(nombre, color, mezcla = 1) {
    const clave = nombre + '|' + color + '|' + mezcla;
    if (this._tintes[clave]) return this._tintes[clave];
    const base = this.lienzo(nombre);
    if (!base) return null;
    const { canvas, ctx } = Util.crearCanvas(base.width, base.height);
    ctx.drawImage(base, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = mezcla >= 1 ? color : Util.rgba(color, mezcla);
    ctx.fillRect(0, 0, base.width, base.height);
    return (this._tintes[clave] = canvas);
  },

  /** Dibuja el sprite con su esquina superior izquierda en (x, y) */
  dibujar(ctx, nombre, x, y, op = {}) {
    const s = ATLAS_SPRITES[nombre];
    if (!s || !this.img) return;
    const e = op.escala || 1, w = s[2] * e, h = s[3] * e;
    if (op.alpha !== undefined) ctx.globalAlpha = op.alpha;
    if (op.espejo) {
      ctx.save(); ctx.translate(Math.round(x + w), Math.round(y)); ctx.scale(-1, 1);
      ctx.drawImage(this.img, s[0], s[1], s[2], s[3], 0, 0, w, h);
      ctx.restore();
    } else ctx.drawImage(this.img, s[0], s[1], s[2], s[3], Math.round(x), Math.round(y), w, h);
    if (op.alpha !== undefined) ctx.globalAlpha = 1;
  }
};
