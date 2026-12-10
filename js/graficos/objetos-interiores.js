/* =====================================================================
   OBJETOS DE INTERIOR: banco, posada y tu habitación
   (se añaden a TIPOS_OBJETO; mismo formato que graficos/objetos.js)
   ===================================================================== */
Object.assign(TIPOS_OBJETO, {
  /** Salida por el borde de un mapa exterior (camino a otra zona): flecha dorada que late */
  borde: {
    capa: 'suelo',
    margen: [10, 10, 10],
    dibujar() {},
    animar(ctx, o, x, y, t) {
      const W = o.w * 16, H = o.h * 16, cx = x + W / 2, cy = y + H / 2;
      const d = Math.round(Math.sin(t * 4) * 2);
      const v = { arriba: [0, -1], abajo: [0, 1], izquierda: [-1, 0], derecha: [1, 0] }[o.flecha || 'abajo'];
      const bloqueado = o.destino && o.destino.bloqueo && !(o.destino.bloqueo.flag && Juego.datos && Juego.datos.flags[o.destino.bloqueo.flag]);
      const col = bloqueado ? '#b0b4c4' : P.dorado;
      // Flecha de 7 píxeles en la dirección del camino
      for (let i = 0; i < 4; i++) {
        const ancho = 7 - i * 2, px = cx + v[0] * (i + d) , py = cy + v[1] * (i + d);
        if (v[1]) { ctx.fillStyle = P.contorno; ctx.fillRect(px - ancho / 2 - 1, py - 1, ancho + 2, 3); ctx.fillStyle = col; ctx.fillRect(px - ancho / 2, py, ancho, 1); }
        else { ctx.fillStyle = P.contorno; ctx.fillRect(px - 1, py - ancho / 2 - 1, 3, ancho + 2); ctx.fillStyle = col; ctx.fillRect(px, py - ancho / 2, 1, ancho); }
      }
    },
    colision: () => []
  },

  /** Cama de 2×2 con almohada y manta (o.color = color de la manta) */
  cama: {
    margen: [6, 2, 2],
    dibujar(ctx, o, x, y) {
      const manta = o.color || '#7a2430', W = o.w * 16, H = o.h * 16;
      Pixel.sombra(ctx, x + W / 2, y + H, W / 2, 3);
      caja(ctx, x + 1, y - 5, W - 2, 10, P.maderaOscura);           // cabecero
      r(ctx, x + 3, y - 3, W - 6, 2, P.madera);
      caja(ctx, x + 1, y + 3, W - 2, H - 4, P.madera);              // armazón
      r(ctx, x + 3, y + 5, W - 6, 8, '#f1e6c8');                    // sábana
      caja(ctx, x + 6, y + 5, W - 12, 6, '#ffffff');                // almohada
      r(ctx, x + 7, y + 6, W - 14, 1, '#e6eaf5');
      caja(ctx, x + 2, y + 12, W - 4, H - 13, manta);               // manta
      r(ctx, x + 3, y + 13, W - 6, 2, Util.tono(manta, 0.25));
      for (let i = x + 6; i < x + W - 4; i += 6) r(ctx, i, y + 17, 2, H - 20, Util.tono(manta, -0.2));
    },
    colision: (o, x, y) => [{ x: x + 1, y: y, w: o.w * 16 - 2, h: o.h * 16 - 2 }]
  },

  /** Caja fuerte del banco: se abre directamente (el almacén) */
  cajaFuerte: {
    margen: [12, 2, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 15, 8, 2);
      caja(ctx, x, y - 10, 16, 25, '#545668');
      r(ctx, x + 1, y - 9, 14, 2, '#7d7f8d');
      caja(ctx, x + 2, y - 6, 12, 18, '#3b3d4c');
      Pixel.elipse(ctx, x + 8, y + 2, 4, 4, P.contorno);
      Pixel.elipse(ctx, x + 8, y + 2, 3, 3, '#a3a5b3');
      r(ctx, x + 8, y, 1, 3, P.contorno);
      r(ctx, x + 11, y - 2, 2, 7, P.dorado);
      r(ctx, x + 3, y - 5, 1, 16, '#7d7f8d');
    },
    animar(ctx, o, x, y, t) { destello(ctx, x + 13, y - 9, t, o.x * 0.7); },
    colision: (o, x, y) => [{ x, y: y + 2, w: 16, h: 14 }]
  },

  /** Baúl de tu habitación (también abre el almacén) */
  baul: {
    margen: [6, 2, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 15, 8, 2);
      caja(ctx, x, y - 2, 16, 16, '#8f5c34');
      r(ctx, x + 1, y - 1, 14, 5, '#b78050');
      r(ctx, x, y + 4, 16, 2, P.contorno);
      r(ctx, x + 3, y - 2, 2, 16, '#545668'); r(ctx, x + 11, y - 2, 2, 16, '#545668');
      caja(ctx, x + 6, y + 3, 4, 5, P.dorado);
    },
    animar(ctx, o, x, y, t) { destello(ctx, x + 12, y - 3, t, o.x); },
    colision: (o, x, y) => [{ x, y: y + 1, w: 16, h: 14 }]
  },

  /** Vitrina con monedas y lingotes (decoración del banco) */
  vitrina: {
    margen: [10, 2, 2],
    dibujar(ctx, o, x, y) {
      const W = o.w * 16;
      Pixel.sombra(ctx, x + W / 2, y + 15, W / 2, 2);
      caja(ctx, x, y + 2, W, 13, P.maderaOscura);
      caja(ctx, x + 1, y - 8, W - 2, 11, '#9fc4d8');
      r(ctx, x + 2, y - 7, W - 4, 9, '#cfe6f2');
      for (let i = 0; i < W - 8; i += 5) { r(ctx, x + 4 + i, y - 1, 4, 3, P.dorado); r(ctx, x + 5 + i, y - 1, 2, 1, '#fff3c4'); }
      r(ctx, x + 3, y - 6, 1, 6, '#ffffff');
    },
    colision: (o, x, y) => [{ x, y: y, w: o.w * 16, h: 15 }]
  },

  /** Puerta en la pared (habitaciones): se usa con E, no se pisa */
  puertaInterior: {
    capa: 'pared',
    margen: [2, 2, 2],
    dibujar(ctx, o, x, y) {
      const W = o.w * 16, H = o.h * 16;
      caja(ctx, x + 2, y + 2, W - 4, H - 2, P.maderaOscura);
      r(ctx, x + 4, y + 4, W - 8, H - 4, '#8f5c34');
      for (let i = x + 6; i < x + W - 5; i += 4) r(ctx, i, y + 5, 1, H - 6, '#6b4423');
      r(ctx, x + W - 9, y + H / 2 + 2, 2, 2, P.dorado);
      // Placa con el número
      caja(ctx, x + W / 2 - 5, y + 6, 10, 6, P.dorado);
      r(ctx, x + W / 2 - 1, y + 7, 2, 4, '#5a3c10');
    },
    colision: () => []
  }
});
