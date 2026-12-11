/* =====================================================================
   SPRITES DE MONSTRUOS Y OBJETOS DE LA TORRE
   Los monstruos se dibujan desde las matrices de datos/enemigos.js
   (mitad izquierda reflejada). Se guardan en caché.
   ===================================================================== */
const Monstruos = {
  cache: {},

  /** Canvas del monstruo. op.tinte: color superpuesto · op.silueta: color plano */
  sprite(id, op = {}) {
    const clave = id + '|' + (op.tinte || '') + '|' + (op.silueta || '') + '|' + (op.blanco ? 1 : 0);
    if (this.cache[clave]) return this.cache[clave];
    const def = ENEMIGOS[id];
    // Monstruos con sprite animado del atlas (p. ej. el rábano mágico)
    if (def.atlas) {
      const n = op.frame || (def.atlas.idle + '_0');
      if (op.blanco) return Atlas.tenido(n, '#ffffff');
      if (op.silueta) return Atlas.tenido(n, op.silueta);
      if (op.tinte) return Atlas.tenido(n, op.tinte, 0.35);
      return Atlas.lienzo(n);
    }
    const mapa = def.sprite || ENEMIGOS[def.spriteDe].sprite;
    const tam = def.tamano || 16, mitad = tam / 2;
    const { canvas, ctx } = Util.crearCanvas(tam, tam);
    for (let y = 0; y < tam; y++) {
      for (let x = 0; x < mitad; x++) {
        const l = mapa[y][x];
        if (l === '.') continue;
        ctx.fillStyle = op.silueta || (op.blanco ? '#ffffff' : def.paleta[l]);
        ctx.fillRect(x, y, 1, 1);
        ctx.fillRect(tam - 1 - x, y, 1, 1);
      }
    }
    if (op.tinte) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = Util.rgba(op.tinte, 0.35);
      ctx.fillRect(0, 0, tam, tam);
    }
    return (this.cache[clave] = canvas);
  },

  /** Icono del monstruo como imagen (bestiario) */
  url(id, op) { return this.sprite(id, op).toDataURL(); }
};

/* ------------------------- Objetos de la Torre ------------------------- */
Object.assign(TIPOS_OBJETO, {
  escalera: {
    margen: [30, 4, 2],
    dibujar(ctx, o, x, y) {
      const w = o.w * 16;
      if (o.puertaCumbre) return TIPOS_OBJETO.escalera.dibujarPuertaCumbre(ctx, o, x, y, w);
      // arco en el muro
      r(ctx, x - 2, y - 28, w + 4, 30, P.contorno);
      r(ctx, x, y - 26, w, 28, '#0b0912');
      Pixel.elipse(ctx, x + w / 2, y - 26, w / 2 + 2, 6, P.contorno);
      Pixel.elipse(ctx, x + w / 2, y - 25, w / 2, 5, '#0b0912');
      // escalones que suben hacia la oscuridad
      for (let i = 0; i < 6; i++) {
        const sy = y + 12 - i * 5, inset = i * 1.5;
        r(ctx, x + inset, sy, w - inset * 2, 4, Util.mezclar('#6a6780', '#1b1a26', i / 6));
        r(ctx, x + inset, sy, w - inset * 2, 1, Util.mezclar('#8c89a3', '#1b1a26', i / 6));
      }
      // marco de piedra
      r(ctx, x - 4, y - 28, 4, 44, '#4a4858'); r(ctx, x + w, y - 28, 4, 44, '#4a4858');
      r(ctx, x - 4, y - 28, 1, 44, '#6a6780'); r(ctx, x + w, y - 28, 1, 44, '#6a6780');
      Pixel.texto(ctx, 'UP', x + w / 2 - 3, y - 22, '#8c89a3');
    },
    /** Piso 20: gran puerta de piedra con un sol tallado (lleva a la hoguera de la Cumbre) */
    dibujarPuertaCumbre(ctx, o, x, y, w) {
      r(ctx, x - 7, y - 36, w + 14, 52, P.contorno);
      r(ctx, x - 6, y - 35, w + 12, 51, '#5e5048');
      r(ctx, x - 6, y - 35, w + 12, 1, '#8f7c68'); r(ctx, x - 6, y - 35, 1, 51, '#7a6a5a');
      for (let i = 0; i < 5; i++) r(ctx, x - 6, y - 26 + i * 9, 5, 1, '#463a34'), r(ctx, x + w + 1, y - 22 + i * 9, 5, 1, '#463a34');
      Pixel.elipse(ctx, x + w / 2, y - 26, w / 2 + 2, 7, P.contorno);
      Pixel.elipse(ctx, x + w / 2, y - 25, w / 2, 6, '#0b0912');
      r(ctx, x - 1, y - 26, w + 2, 42, P.contorno);
      r(ctx, x, y - 25, w, 41, '#0b0912');
      // escalones dorados que suben hacia la luz
      for (let i = 0; i < 6; i++) {
        const sy = y + 11 - i * 5, inset = i * 1.5;
        r(ctx, x + inset, sy, w - inset * 2, 4, Util.mezclar('#8a6a3a', '#1b1410', i / 6));
        r(ctx, x + inset, sy, w - inset * 2, 1, Util.mezclar('#d8a850', '#1b1410', i / 6));
      }
      // sol tallado sobre el arco
      const cx = x + w / 2, cy = y - 31;
      for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2; r(ctx, Math.round(cx + Math.cos(ang) * 6), Math.round(cy + Math.sin(ang) * 4), 1, 1, '#c9a050'); }
      Pixel.elipse(ctx, cx, cy, 3, 3, '#e8c060'); r(ctx, cx - 1, cy - 1, 2, 2, '#fff0b0');
    },
    animar(ctx, o, x, y, t) {
      if (o.puertaCumbre) {
        const w = o.w * 16;
        if (Torre.restantes() > 0) {
          // Cerrada: dos hojas de madera con herrajes y un sello rojo que late
          r(ctx, x, y - 25, w, 41, '#3a2618');
          for (let i = 0; i < 5; i++) r(ctx, x, y - 21 + i * 8, w, 1, '#24170e');
          r(ctx, x + w / 2 - 1, y - 25, 2, 41, '#1a100a');
          r(ctx, x, y - 17, w, 2, '#4a4858'); r(ctx, x, y + 7, w, 2, '#4a4858');
          r(ctx, x, y - 17, w, 1, '#6a6780'); r(ctx, x, y + 7, w, 1, '#6a6780');
          const a = 0.55 + Math.sin(t * 3) * 0.3;
          Pixel.elipse(ctx, x + w / 2, y - 6, 5, 5, `rgba(255,80,40,${a})`);
          Pixel.elipse(ctx, x + w / 2, y - 6, 2, 2, `rgba(255,210,150,${a})`);
          return;
        }
        // Abierta: luz dorada que sale de dentro y motas que suben
        const a = 0.42 + Math.sin(t * 2.5) * 0.14;
        ctx.fillStyle = `rgba(255,206,110,${a})`; ctx.fillRect(x + 1, y - 25, w - 2, 41);
        ctx.fillStyle = `rgba(255,246,214,${a + 0.2})`; ctx.fillRect(x + w / 2 - 3, y - 25, 6, 41);
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = 'rgba(255,240,190,0.85)';
          ctx.fillRect(x + 2 + ((i * 7 + Math.floor(t * 3)) % (w - 4)), Math.floor(y + 14 - ((t * 14 + i * 6) % 40)), 1, 2);
        }
        return;
      }
      if (Torre.restantes() <= 0 && !o.sellada) {
        // brillo dorado: la escalera está abierta
        const a = 0.25 + Math.sin(t * 3) * 0.15;
        ctx.fillStyle = `rgba(242,193,78,${a})`;
        ctx.fillRect(x + 2, y - 24, o.w * 16 - 4, 36);
        return;
      }
      const a = 0.35 + Math.sin(t * 2.4) * 0.1;
      ctx.fillStyle = o.sellada ? `rgba(240,240,255,${a})` : `rgba(140,100,255,${a})`;
      ctx.fillRect(x, y - 24, o.w * 16, 38);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = 'rgba(210,190,255,0.7)';
        ctx.fillRect(x + ((i * 9 + Math.floor(t * 4)) % (o.w * 16)), Math.floor(y - 24 + ((t * 12 + i * 7) % 36)), 1, 2);
      }
    },
    colision: () => [],
    luces: (o, x, y) => [{ x: x + o.w * 8, y: y - 8, radio: o.puertaCumbre ? 48 : 36, intensidad: o.puertaCumbre ? 0.9 : 0.7, color: o.puertaCumbre ? '#f2b04e' : '#a58bff' }]
  },

  portal: {
    capa: 'suelo',
    margen: [4, 4, 4],
    dibujar(ctx, o, x, y) {
      const cx = x + o.w * 8, cy = y + 8;
      Pixel.elipse(ctx, cx, cy, 15, 7, '#1b1d2b');
      Pixel.elipse(ctx, cx, cy, 14, 6, '#2a3f7a');
      Pixel.elipse(ctx, cx, cy, 11, 4, '#1b2550');
    },
    animar(ctx, o, x, y, t) {
      const cx = x + o.w * 8, cy = y + 8;
      for (let i = 0; i < 10; i++) {
        const a = t * 1.6 + (i / 10) * Math.PI * 2;
        ctx.fillStyle = i % 2 ? '#8fd3ff' : '#d6f0ff';
        ctx.fillRect(Math.round(cx + Math.cos(a) * 12), Math.round(cy + Math.sin(a) * 5), 1, 1);
      }
      for (let i = 0; i < 4; i++) {
        const f = (t * 0.8 + i / 4) % 1;
        ctx.fillStyle = `rgba(143,211,255,${1 - f})`;
        ctx.fillRect(Math.round(cx - 8 + i * 5), Math.round(cy - f * 14), 1, 2);
      }
    },
    colision: () => [],
    luces: (o, x, y) => [{ x: x + o.w * 8, y: y + 6, radio: 40, intensidad: 0.8, color: '#8fd3ff' }]
  },

  cofre: {
    margen: [6, 4, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 8, 2);
      if (o.abierto) {
        caja(ctx, x + 1, y + 4, 14, 10, '#6b4423');
        r(ctx, x + 2, y + 5, 12, 3, '#1b1012');
        caja(ctx, x + 1, y - 2, 14, 6, '#9e6c43');
        r(ctx, x + 1, y + 7, 14, 1, P.dorado);
        return;
      }
      caja(ctx, x + 1, y + 2, 14, 12, '#9e6c43');
      r(ctx, x + 2, y + 3, 12, 1, '#c08a52');
      r(ctx, x + 1, y + 6, 14, 2, P.dorado); r(ctx, x + 1, y + 6, 14, 1, '#ffe39a');
      caja(ctx, x + 6, y + 6, 4, 4, P.dorado); r(ctx, x + 7, y + 8, 2, 1, P.contorno);
      r(ctx, x + 2, y + 12, 12, 1, '#6b4423');
    },
    animar(ctx, o, x, y, t) { if (!o.abierto) destello(ctx, x + 13, y + 1, t, o.x * 0.37); },
    colision: (o, x, y) => [{ x: x + 1, y: y + 4, w: 14, h: 10 }]
  },

  antorchaPared: {
    capa: 'pared',
    margen: [10, 2, 2],
    dibujar(ctx, o, x, y) {
      r(ctx, x + 6, y + 6, 4, 6, P.contorno); r(ctx, x + 7, y + 7, 2, 4, '#3b3d4c');
      r(ctx, x + 5, y + 4, 6, 3, P.maderaOscura);
    },
    animar(ctx, o, x, y, t) { dibujarLlama(ctx, x + 8, y + 5, 6, t, o.x); },
    colision: () => [],
    luces: (o, x, y) => [{ x: x + 8, y: y + 2, radio: 58, intensidad: 1, parpadeo: true }],
    emisores: (o, x, y) => [{ tipo: 'chispa', x: x + 8, y: y - 2, cada: 0.5 }]
  },

  pilar: {
    margen: [26, 2, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 8, 2);
      caja(ctx, x + 1, y + 9, 14, 6, '#4a4858');
      caja(ctx, x + 3, y - 18, 10, 28, '#6a6780');
      r(ctx, x + 4, y - 17, 2, 26, '#8c89a3'); r(ctx, x + 10, y - 17, 2, 26, '#4a4858');
      caja(ctx, x + 1, y - 22, 14, 6, '#4a4858');
      r(ctx, x + 2, y - 21, 12, 1, '#6a6780');
    },
    colision: (o, x, y) => [{ x: x + 2, y: y + 6, w: 12, h: 9 }]
  }
});
