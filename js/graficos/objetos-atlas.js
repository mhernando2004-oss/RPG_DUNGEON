/* =====================================================================
   OBJETOS CON SPRITE DEL ATLAS (arte de los packs, ver CREDITOS.md)
   { tipo: 'imagen', sprite: 'cerezo', x, y, w, h, ... }
   - x, y, w, h: el "pie" del objeto en tiles (lo que choca)
   - el sprite se apoya centrado sobre el borde de abajo del pie
   - sinColision: se puede atravesar (flores, hierbas)
   - colisionRel: [dx, dy, ancho, alto] en píxeles desde la esquina del pie
   - espejo: se dibuja reflejado · sombra: sombra ovalada en el suelo
   - luz: { radio, color, intensidad, alto } · brillo: destellos (cristales)
   ===================================================================== */
Object.assign(TIPOS_OBJETO, {
  imagen: {
    alPreparar(o) {
      const s = Atlas.tam(o.sprite), W = o.w * 16, H = o.h * 16;
      o.margen = [Math.max(2, s.h - H + 2), Math.max(2, Math.ceil((s.w - W) / 2) + 2), 4];
    },
    dibujar(ctx, o, x, y) {
      const s = Atlas.tam(o.sprite), W = o.w * 16, H = o.h * 16;
      if (o.sombra) Pixel.sombra(ctx, x + W / 2, y + H - 2, Math.max(4, Math.round(s.w * 0.32)), 3);
      Atlas.dibujar(ctx, o.sprite, x + Math.round(W / 2 - s.w / 2), y + H - s.h + (o.dy || 0), { espejo: o.espejo });
    },
    animar(ctx, o, x, y, t) {
      if (!o.brillo) return;
      const s = Atlas.tam(o.sprite), W = o.w * 16, H = o.h * 16;
      const f = (t * 1.3 + o.x * 0.37 + o.y * 0.21) % 2.2;
      if (f < 0.35) {
        const px = x + W / 2 - s.w / 2 + ((o.x * 7) % Math.max(1, s.w - 4)) + 2, py = y + H - s.h + ((o.y * 5) % Math.max(1, s.h - 6)) + 2;
        const a = f < 0.17 ? f / 0.17 : (0.35 - f) / 0.18;
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fillRect(px, py - 2, 1, 5); ctx.fillRect(px - 2, py, 5, 1);
      }
    },
    colision(o, x, y) {
      if (o.sinColision) return [];
      if (o.colisionRel) { const r = o.colisionRel; return [{ x: x + r[0], y: y + r[1], w: r[2], h: r[3] }]; }
      return [{ x, y, w: o.w * 16, h: o.h * 16 }];
    },
    luces(o, x, y) {
      if (!o.luz) return [];
      return [{ x: x + o.w * 8, y: y + o.h * 16 - (o.luz.alto || 10), radio: o.luz.radio || 40, intensidad: o.luz.intensidad || 0.8, color: o.luz.color, parpadeo: !!o.luz.parpadeo }];
    }
  }
});
