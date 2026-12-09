/* =====================================================================
   MINIMAPA
   Imagen base del mapa (2 px por tile) + puntos de NPCs y jugador.
   Pulsa M o haz clic en él para agrandarlo.
   ===================================================================== */
const Minimapa = {
  PX: 2,          // píxeles por tile
  base: null,
  canvas: null,
  ctx: null,

  iniciar() {
    this.canvas = document.getElementById('minimapa');
    this.ctx = this.canvas.getContext('2d');
  },

  preparar(mapa) {
    const s = this.PX;
    const { canvas, ctx } = Util.crearCanvas(mapa.ancho * s, mapa.alto * s);
    for (let y = 0; y < mapa.alto; y++) {
      for (let x = 0; x < mapa.ancho; x++) {
        const def = TILES[mapa.tile(x, y)];
        ctx.fillStyle = P[def.minimapa] || '#000';
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
    // Edificios y objetos grandes
    for (const o of mapa.objetos) {
      let color = null;
      if (o.tipo === 'edificio') color = estiloEdificio(o.estilo).tejado;
      else if (o.tipo === 'fuente') color = P.agua;
      else if (o.tipo === 'forja') color = P.fuego;
      else if (o.tipo === 'arbol') color = P.bosque;
      else if (o.tipo === 'entradaTorre' || o.tipo === 'escalera') color = '#8f6bff';
      else if (o.tipo === 'portal') color = '#8fd3ff';
      else if (o.tipo === 'pilar') color = P.piedra;
      else if (['mostrador', 'mesa', 'chimenea'].includes(o.tipo)) color = P.madera;
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(o.x * s, o.y * s, o.w * s, o.h * s);
    }
    this.base = canvas;
    this.canvas.width = canvas.width;
    this.canvas.height = canvas.height;
    document.getElementById('minimapa-zona').textContent = mapa.nombre;
  },

  dibujar(t) {
    if (!this.base || !Mundo.mapa) return;
    const ctx = this.ctx, s = this.PX / CONFIG.TILE;
    ctx.drawImage(this.base, 0, 0);
    // Vista de la cámara
    const v = Camara.vista;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(v.x * s) + 0.5, Math.round(v.y * s) + 0.5, Math.round(v.ancho * s), Math.round(v.alto * s));
    // NPCs
    for (const n of Mundo.mapa.npcs) {
      ctx.fillStyle = n.def.mision ? '#f2c14e' : '#f4f1e8';
      ctx.fillRect(Math.round(n.x * s) - 1, Math.round(n.y * s) - 2, 2, 2);
    }
    // Enemigos de la Torre
    for (const e of Mundo.mapa.enemigos) {
      if (!e.vivo) continue;
      ctx.fillStyle = e.jefe ? '#b9a3ff' : '#ff6b6b';
      ctx.fillRect(Math.round(e.x * s) - 1, Math.round(e.y * s) - 2, e.jefe ? 3 : 2, e.jefe ? 3 : 2);
    }
    // Puertas
    for (const p of Mundo.mapa.puertas) {
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(Math.round((p.rect.x + p.rect.w / 2) * s) - 1, Math.round(p.rect.y * s), 2, 2);
    }
    // Jugador (parpadea)
    if (Mundo.jugador && Math.floor(t * 3) % 2 === 0) {
      ctx.fillStyle = '#ff4d4d';
      ctx.fillRect(Math.round(Mundo.jugador.x * s) - 2, Math.round(Mundo.jugador.y * s) - 3, 3, 3);
    }
  }
};
