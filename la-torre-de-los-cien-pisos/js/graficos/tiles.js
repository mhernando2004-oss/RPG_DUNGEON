/* =====================================================================
   RENDER DE TILES
   ---------------------------------------------------------------------
   El suelo de cada mapa se pinta una sola vez en un canvas grande
   (RenderTiles.prerenderizar) y luego solo se copia la parte visible.
   Cada tipo de tile tiene su función de dibujo. Se usan hashes
   deterministas para variar los detalles sin que parpadeen.
   ===================================================================== */
const RenderTiles = {
  /** Devuelve un canvas con todo el suelo del mapa */
  prerenderizar(mapa) {
    const T = CONFIG.TILE;
    const { canvas, ctx } = Util.crearCanvas(mapa.ancho * T, mapa.alto * T);
    // 1ª pasada: tiles base
    for (let y = 0; y < mapa.alto; y++) {
      for (let x = 0; x < mapa.ancho; x++) {
        const c = mapa.tile(x, y);
        const def = TILES[c] || TILES['.'];
        const fn = this[def.tipo];
        if (fn) fn.call(this, ctx, x * T, y * T, x, y, mapa);
      }
    }
    // 2ª pasada: copas del bosque (sobresalen de su tile, se pintan de arriba abajo)
    for (let y = 0; y < mapa.alto; y++) {
      for (let x = 0; x < mapa.ancho; x++) {
        if (mapa.tile(x, y) === 'T') this.copaBosque(ctx, x, y, mapa);
      }
    }
    // 3ª pasada: sombras proyectadas por acantilados y paredes
    for (let y = 1; y < mapa.alto; y++) {
      for (let x = 0; x < mapa.ancho; x++) {
        const arriba = mapa.tile(x, y - 1), aqui = mapa.tile(x, y);
        if ((arriba === '#' || arriba === 'W' || arriba === 'M') && !TILES[aqui].solido) {
          ctx.fillStyle = 'rgba(20,16,40,0.22)';
          ctx.fillRect(x * T, y * T, T, 5);
          ctx.fillStyle = 'rgba(20,16,40,0.14)';
          ctx.fillRect(x * T, y * T + 5, T, 3);
        }
      }
    }
    return canvas;
  },

  /* -------------------- EXTERIOR -------------------- */
  hierba(ctx, px, py, x, y) {
    Pixel.rect(ctx, px, py, 16, 16, P.hierba);
    // matas de hierba (2 px de alto) y brillos
    for (let i = 0; i < 4; i++) {
      const h = Util.hash(x, y, i);
      const hx = Math.floor(h * 14) + 1, hy = Math.floor(Util.hash(y, x, i + 9) * 13) + 1;
      if (h < 0.75) {
        Pixel.rect(ctx, px + hx, py + hy, 1, 2, P.hierbaOscura);
        Pixel.rect(ctx, px + hx + 1, py + hy + 1, 1, 1, P.hierbaOscura);
      } else {
        Pixel.rect(ctx, px + hx, py + hy, 1, 1, P.hierbaClara);
      }
    }
  },

  flores(ctx, px, py, x, y) {
    this.hierba(ctx, px, py, x, y);
    const colores = [P.flor1, P.flor2, P.flor3];
    const n = 1 + Math.floor(Util.hash(x, y, 31) * 3);
    for (let i = 0; i < n; i++) {
      const fx = px + 2 + Math.floor(Util.hash(x, y, 40 + i) * 11);
      const fy = py + 2 + Math.floor(Util.hash(y, x, 50 + i) * 11);
      const col = colores[Math.floor(Util.hash(x + i, y, 60) * 3)];
      Pixel.rect(ctx, fx, fy + 2, 1, 1, P.hierbaOscura);
      Pixel.rect(ctx, fx - 1, fy, 3, 1, col);
      Pixel.rect(ctx, fx, fy - 1, 1, 3, col);
      Pixel.rect(ctx, fx, fy, 1, 1, P.flor2 === col ? P.flor1 : P.flor2);
    }
  },

  /** Bordes irregulares entre el camino y la hierba */
  bordeHierba(ctx, px, py, x, y, mapa) {
    const esCamino = (c) => TILES_CAMINO.has(c) || TILES[c].solido;
    const lados = [
      [0, -1, (i, d) => [px + i, py, 1, d]],
      [0, 1, (i, d) => [px + i, py + 16 - d, 1, d]],
      [-1, 0, (i, d) => [px, py + i, d, 1]],
      [1, 0, (i, d) => [px + 16 - d, py + i, d, 1]]
    ];
    for (const [dx, dy, r] of lados) {
      const vecino = mapa.tile(x + dx, y + dy);
      if (esCamino(vecino)) continue;
      for (let i = 0; i < 16; i++) {
        const d = 1 + Math.floor(Util.hash(x * 16 + i, y * 16 + dx + dy * 3, 77) * 2.6);
        const [rx, ry, rw, rh] = r(i, d);
        Pixel.rect(ctx, rx, ry, rw, rh, P.hierba);
        // línea más oscura en el borde interior
        if (d >= 2) {
          const [ox, oy, ow, oh] = r(i, d + 1);
          if (dx === 0) Pixel.rect(ctx, ox, dy < 0 ? oy + d : oy, ow, 1, Util.rgba(P.tierraOscura, 0.6));
          else Pixel.rect(ctx, dx < 0 ? ox + d : ox, oy, 1, oh, Util.rgba(P.tierraOscura, 0.6));
        }
      }
    }
  },

  camino(ctx, px, py, x, y, mapa) {
    Pixel.rect(ctx, px, py, 16, 16, P.tierra);
    for (let i = 0; i < 5; i++) {
      const h = Util.hash(x, y, i + 100);
      const cx = px + Math.floor(h * 15), cy = py + Math.floor(Util.hash(y, x, i + 120) * 15);
      Pixel.rect(ctx, cx, cy, h > 0.6 ? 2 : 1, 1, i % 2 ? P.tierraOscura : P.tierraClara);
    }
    this.bordeHierba(ctx, px, py, x, y, mapa);
  },

  losas(ctx, px, py, x, y, mapa) {
    Pixel.rect(ctx, px, py, 16, 16, P.piedraClara);
    // losas de 8×8 desplazadas por filas
    for (let fila = 0; fila < 2; fila++) {
      const desp = ((y * 2 + fila) % 2) * 4;
      Pixel.rect(ctx, px, py + fila * 8 + 7, 16, 1, Util.tono(P.piedraClara, -0.18));
      for (let c = -1; c < 3; c++) {
        const lx = px + c * 8 + desp;
        if (lx >= px && lx < px + 16) Pixel.rect(ctx, lx, py + fila * 8, 1, 7, Util.tono(P.piedraClara, -0.18));
      }
      if (Util.hash(x, y, fila + 200) > 0.6) Pixel.rect(ctx, px + 2 + Math.floor(Util.hash(x, y, fila) * 10), py + fila * 8 + 2, 2, 1, Util.tono(P.piedraClara, 0.25));
    }
    this.bordeHierba(ctx, px, py, x, y, mapa);
  },

  arena(ctx, px, py, x, y) {
    Pixel.rect(ctx, px, py, 16, 16, Util.mezclar(P.tierra, P.tierraOscura, 0.35));
    for (let i = 0; i < 6; i++) {
      const cx = px + Math.floor(Util.hash(x, y, i + 300) * 16), cy = py + Math.floor(Util.hash(y, x, i + 320) * 16);
      Pixel.rect(ctx, cx, cy, 1, 1, i % 2 ? P.tierraOscura : P.tierraClara);
    }
  },

  agua(ctx, px, py, x, y, mapa) {
    Pixel.rect(ctx, px, py, 16, 16, P.agua);
    // Reflejos estáticos
    if (Util.hash(x, y, 400) > 0.4) Pixel.rect(ctx, px + 3 + Math.floor(Util.hash(x, y, 401) * 8), py + 4 + Math.floor(Util.hash(x, y, 402) * 8), 4, 1, P.aguaClara);
    // Orillas: sombra bajo el borde superior, espuma clara y hierba
    const agua = (dx, dy) => mapa.tile(x + dx, y + dy) === '~';
    // 1º detalles del agua, 2º la hierba encima (así no asoman líneas fuera)
    if (!agua(0, -1)) Pixel.rect(ctx, px, py + 3, 16, 3, P.aguaOscura);
    if (!agua(0, 1)) Pixel.rect(ctx, px, py + 12, 16, 1, P.aguaClara);
    if (!agua(-1, 0)) Pixel.rect(ctx, px + 3, py, 1, 16, P.aguaClara);
    if (!agua(1, 0)) Pixel.rect(ctx, px + 12, py, 1, 16, P.aguaClara);
    if (!agua(0, -1)) { Pixel.rect(ctx, px, py, 16, 3, P.hierba); Pixel.rect(ctx, px, py + 3, 16, 1, P.hierbaOscura); }
    if (!agua(0, 1)) Pixel.rect(ctx, px, py + 13, 16, 3, P.hierba);
    if (!agua(-1, 0)) Pixel.rect(ctx, px, py, 3, 16, P.hierba);
    if (!agua(1, 0)) Pixel.rect(ctx, px + 13, py, 3, 16, P.hierba);
    // Esquinas interiores (el vecino en diagonal no es agua)
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      if (agua(dx, 0) && agua(0, dy) && !agua(dx, dy)) {
        const cx = dx < 0 ? px : px + 13, cy = dy < 0 ? py : py + 13;
        Pixel.rect(ctx, cx, cy, 3, 3, P.hierba);
        Pixel.rect(ctx, dx < 0 ? cx + 3 : cx - 1, cy, 1, 3, P.aguaClara);
      }
    }
    // Esquinas exteriores redondeadas
    if (!agua(0, -1) && !agua(-1, 0)) Pixel.rect(ctx, px + 3, py + 3, 2, 2, P.hierba);
    if (!agua(0, -1) && !agua(1, 0)) Pixel.rect(ctx, px + 11, py + 3, 2, 2, P.hierba);
    if (!agua(0, 1) && !agua(-1, 0)) Pixel.rect(ctx, px + 3, py + 11, 2, 2, P.hierba);
    if (!agua(0, 1) && !agua(1, 0)) Pixel.rect(ctx, px + 11, py + 11, 2, 2, P.hierba);
  },

  bosque(ctx, px, py) {
    Pixel.rect(ctx, px, py, 16, 16, P.bosqueOscuro);
  },

  /** Copa redonda del bosque denso (con escarcha arriba, como en la imagen) */
  copaBosque(ctx, x, y, mapa) {
    const desplaza = (y % 2) ? 8 : 0;
    const cx = x * 16 + 8 + desplaza - 4 + Math.floor(Util.hash(x, y, 500) * 3);
    const cy = y * 16 + 7 + Math.floor(Util.hash(x, y, 501) * 3);
    this.dibujarCopa(ctx, cx, cy, 9, Util.hash(x, y, 502));
  },

  /** Copa de árbol genérica (se reutiliza en árboles sueltos) */
  dibujarCopa(ctx, cx, cy, r, variacion = 0) {
    Pixel.elipse(ctx, cx, cy + 1, r + 1, r, P.contorno);
    Pixel.elipse(ctx, cx, cy, r, r - 1, P.bosque);
    Pixel.elipse(ctx, cx, cy + 3, r - 1, r - 4, Util.tono(P.bosque, -0.12));
    Pixel.elipse(ctx, cx - 2, cy - 2, r - 4, r - 5, P.bosqueClaro);
    // bultos de hojas
    Pixel.rect(ctx, cx - r + 2, cy + 1, 2, 1, P.bosqueOscuro);
    Pixel.rect(ctx, cx + 2, cy + 4, 3, 1, P.bosqueOscuro);
    Pixel.rect(ctx, cx - 3, cy + 5, 2, 1, P.bosqueOscuro);
    if (CONFIG.ESCARCHA) {
      // casquete de nieve irregular
      const anchoNieve = r - 2;
      for (let i = -anchoNieve; i <= anchoNieve; i++) {
        const alto = 2 + Math.round(Math.cos((i / anchoNieve) * 1.4) * 2) + ((Math.abs(i) + Math.floor(variacion * 5)) % 3 === 0 ? 1 : 0);
        const base = cy - r + 1 + Math.round((i * i) / (anchoNieve * 1.6));
        Pixel.rect(ctx, cx + i, base, 1, alto, P.nieve);
        Pixel.rect(ctx, cx + i, base + alto, 1, 1, P.nieveSombra);
      }
      Pixel.rect(ctx, cx - anchoNieve + 1, cy - r + 2, 1, 1, P.nieveSombra);
    }
  },

  roca(ctx, px, py, x, y, mapa) {
    const arriba = mapa.tile(x, y - 1) !== '#';
    const abajo = mapa.tile(x, y + 1) !== '#';
    Pixel.rect(ctx, px, py, 16, 16, P.piedraOscura);
    // bloques de piedra
    for (let fila = 0; fila < 2; fila++) {
      const desp = ((y * 2 + fila) % 2) ? 5 : 0;
      for (let c = -1; c < 3; c++) {
        const bx = px + c * 10 + desp, by = py + fila * 8;
        const ancho = 9;
        const x0 = Math.max(bx, px), x1 = Math.min(bx + ancho, px + 16);
        if (x1 <= x0) continue;
        const tono = Util.hash(x * 3 + c, y * 2 + fila, 600) > 0.5 ? P.piedra : Util.mezclar(P.piedra, P.piedraClara, 0.3);
        Pixel.rect(ctx, x0, by, x1 - x0, 7, tono);
        Pixel.rect(ctx, x0, by, x1 - x0, 1, P.piedraClara);
        Pixel.rect(ctx, x0, by + 6, x1 - x0, 1, Util.tono(P.piedra, -0.2));
      }
    }
    if (arriba) {
      // borde superior del acantilado con escarcha o hierba
      const capa = CONFIG.ESCARCHA ? P.nieve : P.hierba;
      const sombra = CONFIG.ESCARCHA ? P.nieveSombra : P.hierbaOscura;
      for (let i = 0; i < 16; i++) {
        const alto = 3 + Math.floor(Util.hash(px + i, py, 610) * 3);
        Pixel.rect(ctx, px + i, py, 1, alto, capa);
        Pixel.rect(ctx, px + i, py + alto, 1, 1, sombra);
      }
    }
    if (abajo) {
      Pixel.rect(ctx, px, py + 13, 16, 3, Util.tono(P.piedraOscura, -0.25));
      Pixel.rect(ctx, px, py + 15, 16, 1, P.contorno);
    }
  },

  valla(ctx, px, py, x, y, mapa) {
    // Debajo: hierba o arena según el vecino
    const dentro = mapa.tile(x, y + 1) === 'r' || mapa.tile(x, y - 1) === 'r' || mapa.tile(x + 1, y) === 'r' || mapa.tile(x - 1, y) === 'r';
    this.hierba(ctx, px, py, x, y);
    const esV = (c) => c === 'F';
    const izq = esV(mapa.tile(x - 1, y)), der = esV(mapa.tile(x + 1, y));
    const arr = esV(mapa.tile(x, y - 1)), aba = esV(mapa.tile(x, y + 1));
    const m = P.madera, mo = P.maderaOscura, mc = P.maderaClara;
    // travesaños horizontales
    if (izq || der || (!arr && !aba)) {
      const x0 = izq ? 0 : 6, x1 = der ? 16 : 10;
      Pixel.rect(ctx, px + x0, py + 5, x1 - x0, 4, P.contorno);
      Pixel.rect(ctx, px + x0, py + 6, x1 - x0, 2, m);
      Pixel.rect(ctx, px + x0, py + 6, x1 - x0, 1, mc);
      Pixel.rect(ctx, px + x0, py + 10, x1 - x0, 3, P.contorno);
      Pixel.rect(ctx, px + x0, py + 11, x1 - x0, 1, mo);
    }
    // travesaños verticales
    if (arr || aba) {
      const y0 = arr ? 0 : 4, y1 = aba ? 16 : 12;
      Pixel.rect(ctx, px + 6, py + y0, 4, y1 - y0, P.contorno);
      Pixel.rect(ctx, px + 7, py + y0, 2, y1 - y0, m);
      Pixel.rect(ctx, px + 7, py + y0, 1, y1 - y0, mc);
    }
    // poste
    Pixel.rect(ctx, px + 5, py + 2, 6, 12, P.contorno);
    Pixel.rect(ctx, px + 6, py + 3, 4, 10, m);
    Pixel.rect(ctx, px + 6, py + 3, 1, 10, mc);
    Pixel.rect(ctx, px + 9, py + 3, 1, 10, mo);
    if (CONFIG.ESCARCHA) { Pixel.rect(ctx, px + 6, py + 2, 4, 2, P.nieve); }
    if (dentro) { /* reservado para futuros detalles */ }
  },

  /* -------------------- INTERIOR -------------------- */
  pared(ctx, px, py, x, y, mapa) {
    const W = (cx, cy) => mapa.tile(cx, cy) === 'W' || mapa.tile(cx, cy) === undefined;
    const abajo1 = W(x, y + 1), abajo2 = W(x, y + 2);
    if (abajo1 && abajo2) {
      // parte alta / techo oscuro
      Pixel.rect(ctx, px, py, 16, 16, P.techo);
      // filo donde el techo da al suelo
      if (!W(x - 1, y) || !W(x + 1, y) || !W(x, y - 1)) {
        if (!W(x + 1, y)) Pixel.rect(ctx, px + 13, py, 3, 16, Util.tono(P.techo, 0.15));
        if (!W(x - 1, y)) Pixel.rect(ctx, px, py, 3, 16, Util.tono(P.techo, 0.15));
        if (!W(x, y - 1)) Pixel.rect(ctx, px, py, 16, 3, Util.tono(P.techo, 0.15));
      }
      if (y === 0 || W(x, y - 1)) Pixel.rect(ctx, px, py + 14, 16, 2, Util.tono(P.techo, 0.1));
      return;
    }
    if (abajo1 && !abajo2) {
      // cara alta: piedra con viga de madera
      Pixel.rect(ctx, px, py, 16, 16, P.pared);
      for (let fila = 0; fila < 3; fila++) {
        const desp = (fila % 2) ? 4 : 0;
        Pixel.rect(ctx, px, py + 4 + fila * 4, 16, 1, P.paredOscura);
        for (let c = 0; c < 3; c++) Pixel.rect(ctx, px + desp + c * 8, py + 4 + fila * 4, 1, 4, P.paredOscura);
      }
      Pixel.rect(ctx, px, py, 16, 4, P.maderaOscura);
      Pixel.rect(ctx, px, py + 1, 16, 1, P.madera);
      return;
    }
    // cara baja: zócalo de madera
    Pixel.rect(ctx, px, py, 16, 16, P.pared);
    Pixel.rect(ctx, px, py, 16, 1, P.paredOscura);
    Pixel.rect(ctx, px, py + 4, 16, 12, P.madera);
    for (let i = 0; i < 16; i += 4) Pixel.rect(ctx, px + i, py + 4, 1, 12, P.maderaOscura);
    Pixel.rect(ctx, px, py + 4, 16, 1, P.maderaClara);
    Pixel.rect(ctx, px, py + 14, 16, 2, P.maderaOscura);
  },

  suelo(ctx, px, py, x, y) {
    Pixel.rect(ctx, px, py, 16, 16, P.suelo);
    for (let tabla = 0; tabla < 4; tabla++) {
      const ty = py + tabla * 4;
      Pixel.rect(ctx, px, ty + 3, 16, 1, P.sueloOscuro);
      Pixel.rect(ctx, px, ty, 16, 1, Util.mezclar(P.suelo, P.sueloClaro, 0.5));
      const corte = Math.floor(Util.hash(x, y * 4 + tabla, 700) * 16);
      Pixel.rect(ctx, px + corte, ty, 1, 3, P.sueloOscuro);
      if (Util.hash(x, y * 4 + tabla, 701) > 0.75) Pixel.rect(ctx, px + ((corte + 7) % 14), ty + 1, 2, 1, P.sueloOscuro);
    }
  },

  alfombra(ctx, px, py, x, y, mapa) {
    Pixel.rect(ctx, px, py, 16, 16, P.alfombra);
    const es = (dx, dy) => mapa.tile(x + dx, y + dy) === '=';
    if (!es(0, -1)) { Pixel.rect(ctx, px, py, 16, 1, P.contorno); Pixel.rect(ctx, px, py + 1, 16, 2, P.alfombraBorde); }
    if (!es(0, 1)) { Pixel.rect(ctx, px, py + 13, 16, 2, P.alfombraBorde); Pixel.rect(ctx, px, py + 15, 16, 1, P.contorno); }
    if (!es(-1, 0)) { Pixel.rect(ctx, px, py, 1, 16, P.contorno); Pixel.rect(ctx, px + 1, py, 2, 16, P.alfombraBorde); }
    if (!es(1, 0)) { Pixel.rect(ctx, px + 13, py, 2, 16, P.alfombraBorde); Pixel.rect(ctx, px + 15, py, 1, 16, P.contorno); }
    // rombos decorativos
    if ((x + y) % 2 === 0) {
      Pixel.rect(ctx, px + 7, py + 6, 2, 4, Util.tono(P.alfombra, 0.2));
      Pixel.rect(ctx, px + 6, py + 7, 4, 2, Util.tono(P.alfombra, 0.2));
    }
  },

  salida(ctx, px, py, x, y, mapa) {
    this.suelo(ctx, px, py, x, y);
    // felpudo y luz del exterior
    Pixel.rect(ctx, px, py + 2, 16, 12, '#6b4a2f');
    Pixel.rect(ctx, px, py + 3, 16, 10, '#8a6a42');
    for (let i = 0; i < 16; i += 2) Pixel.rect(ctx, px + i, py + 4, 1, 8, '#6b4a2f');
    ctx.fillStyle = 'rgba(255,230,170,0.25)';
    ctx.fillRect(px, py, 16, 16);
  }
  ,

  /* -------------------- TORRE (usa mapa.tema) -------------------- */
  muro(ctx, px, py, x, y, mapa) {
    const t = mapa.tema;
    const M = (cx, cy) => mapa.tile(cx, cy) === 'M';
    const abajo1 = M(x, y + 1), abajo2 = M(x, y + 2);
    if (abajo1 && abajo2) {
      Pixel.rect(ctx, px, py, 16, 16, t.techo);
      if (!M(x + 1, y)) Pixel.rect(ctx, px + 13, py, 3, 16, Util.tono(t.techo, 0.12));
      if (!M(x - 1, y)) Pixel.rect(ctx, px, py, 3, 16, Util.tono(t.techo, 0.12));
      if (!M(x, y - 1)) Pixel.rect(ctx, px, py, 16, 3, Util.tono(t.techo, 0.12));
      return;
    }
    // cara del muro: ladrillos grandes con musgo
    Pixel.rect(ctx, px, py, 16, 16, t.muro);
    for (let fila = 0; fila < 4; fila++) {
      const desp = ((y * 4 + fila) % 2) ? 4 : 0;
      Pixel.rect(ctx, px, py + fila * 4 + 3, 16, 1, t.muroOscuro);
      for (let c = 0; c < 3; c++) Pixel.rect(ctx, px + desp + c * 8, py + fila * 4, 1, 3, t.muroOscuro);
      if (Util.hash(x, y * 4 + fila, 800) > 0.82) Pixel.rect(ctx, px + Math.floor(Util.hash(x, fila, 801) * 12), py + fila * 4, 3, 1, t.musgo);
    }
    if (abajo1) Pixel.rect(ctx, px, py, 16, 2, Util.tono(t.muro, 0.15));
    else { Pixel.rect(ctx, px, py + 14, 16, 2, Util.tono(t.muroOscuro, -0.3)); }
  },

  baldosa(ctx, px, py, x, y, mapa) {
    const t = mapa.tema;
    Pixel.rect(ctx, px, py, 16, 16, t.suelo);
    Pixel.rect(ctx, px, py + 15, 16, 1, t.sueloOscuro);
    Pixel.rect(ctx, px + 15, py, 1, 16, t.sueloOscuro);
    Pixel.rect(ctx, px, py, 15, 1, t.sueloClaro);
    const h = Util.hash(x, y, 810);
    if (h > 0.7) { Pixel.rect(ctx, px + 4, py + 6, 5, 1, t.sueloOscuro); Pixel.rect(ctx, px + 8, py + 7, 3, 1, t.sueloOscuro); }
    if (h < 0.12) Pixel.rect(ctx, px + 3 + Math.floor(Util.hash(y, x, 811) * 9), py + 3 + Math.floor(Util.hash(x, y, 812) * 9), 2, 2, t.musgo);
    if (h > 0.45 && h < 0.5) { Pixel.rect(ctx, px + 9, py + 10, 3, 1, '#d9d0b8'); Pixel.rect(ctx, px + 10, py + 9, 1, 3, '#d9d0b8'); }
  },

  abismo(ctx, px, py, x, y, mapa) {
    Pixel.rect(ctx, px, py, 16, 16, '#050408');
    if (mapa.tile(x, y - 1) !== 'h') { Pixel.rect(ctx, px, py, 16, 4, mapa.tema.sueloOscuro); Pixel.rect(ctx, px, py + 4, 16, 2, '#14111c'); }
    for (let i = 0; i < 2; i++) if (Util.hash(x, y, 820 + i) > 0.6) Pixel.rect(ctx, px + Math.floor(Util.hash(x, y, 830 + i) * 15), py + 6 + Math.floor(Util.hash(y, x, 840 + i) * 9), 1, 1, '#3a2d5c');
  }
};
