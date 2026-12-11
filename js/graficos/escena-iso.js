/* =====================================================================
   ESCENA ISOMÉTRICA
   ---------------------------------------------------------------------
   Convierte un mapa de tiles en una escena isométrica:
     1. SUELO: se pinta píxel a píxel UNA vez (texturas procedurales
        muestreadas en el mundo → rombos limpios, bordes orgánicos,
        oclusión ambiental junto a los muros).
     2. ESTÁTICOS: muros/rocas con volumen (cara sur y este con textura
        y decoraciones colgadas), árboles, vallas, objetos y edificios.
     3. Cada fotograma: suelo + objetos y personajes ordenados por
        profundidad (orden topológico de cajas en el mundo), con los
        muros que tapan al jugador semitransparentes.
   ===================================================================== */
const EscenaIso = {
  MARGEN: 112,
  ALTOS: { M: 30, W: 34, '#': 50 },
  BAJOS: { M: 6, W: 8, '#': 50 },
  esBloque(c) { return c === 'M' || c === 'W' || c === '#'; },

  /* ============================== CONSTRUCCIÓN ============================== */
  construir(mapa) {
    const t0 = performance.now();
    const esc = { estaticos: [], sueloAnim: [], agua: [] };
    mapa.escena = esc;
    this.clasificarBloques(mapa);
    this.pintarSuelo(mapa, esc);
    this.prepararObjetos(mapa, esc);
    this.crearBloques(mapa, esc);
    this.crearArboles(mapa, esc);
    this.crearVallas(mapa, esc);
    // Luces y emisores recalculados (los objetos ya están en su sitio isométrico)
    mapa.luces = mapa.objetos.flatMap(o => o.luces || []);
    mapa.emisores = mapa.objetos.flatMap(o => o.emisores || []);
    if (CONFIG.DEPURAR_ISO) console.log('Escena', mapa.id, Math.round(performance.now() - t0) + ' ms', esc.estaticos.length + ' estáticos');
    return esc;
  },

  /** Altura de cada bloque (muro, pared, roca): alto si mira al jugador, bajo si es un muro delantero */
  clasificarBloques(mapa) {
    const A = mapa.ancho, H = mapa.alto;
    const alturas = new Int16Array(A * H);
    const bloque = (x, y) => {
      x = Math.floor(x); y = Math.floor(y);   // los objetos pueden estar en medias casillas (p. ej. la hoguera final)
      if (x < 0 || y < 0 || x >= A || y >= H) return this.esBloque(mapa.relleno);
      return this.esBloque(mapa.filas[y][x]);
    };
    mapa.esBloqueIso = bloque;
    for (let y = 0; y < H; y++) for (let x = 0; x < A; x++) {
      const c = mapa.filas[y][x];
      if (!this.esBloque(c)) continue;
      if (c === '#') { alturas[y * A + x] = this.ALTOS['#']; continue; }
      const S = !bloque(x, y + 1), E = !bloque(x + 1, y), N = !bloque(x, y - 1), O = !bloque(x - 1, y);
      const diag = !bloque(x + 1, y + 1) || !bloque(x - 1, y - 1) || !bloque(x + 1, y - 1) || !bloque(x - 1, y + 1);
      if (S || E) alturas[y * A + x] = this.ALTOS[c];
      else if (N || O || diag) alturas[y * A + x] = this.BAJOS[c];
    }
    mapa.alturaBloque = (x, y) => (x < 0 || y < 0 || x >= A || y >= H) ? 0 : alturas[y * A + x];
  },

  /* ------------------------------- SUELO ------------------------------- */
  pintarSuelo(mapa, esc) {
    const M = this.MARGEN, T = 16;
    const anchoPx = mapa.ancho * T, altoPx = mapa.alto * T;
    const ox = -altoPx - M, oy = -M - 24;
    const W = anchoPx + altoPx + M * 2, Hh = (anchoPx + altoPx) / 2 + M * 2 + 24;
    const { canvas, ctx } = Util.crearCanvas(W, Hh);
    esc.suelo = canvas; esc.ox = ox; esc.oy = oy;
    const img = ctx.createImageData(W, Hh), px = img.data;
    const C = this.colores(mapa);
    const ext = mapa.exterior;
    const A = mapa.ancho, Al = mapa.alto, filas = mapa.filas;
    const tile = (x, y) => (x < 0 || y < 0 || x >= A || y >= Al) ? null : filas[y][x];
    const PLANOS_EXT = '.,:sr~';
    const alturaB = mapa.alturaBloque;
    const R = Ruido;
    for (let gy = 0; gy < Hh; gy++) {
      const iy = oy + gy + 0.5;
      for (let gx = 0; gx < W; gx++) {
        const ix = ox + gx + 0.5;
        const wx = iy + ix * 0.5, wy = iy - ix * 0.5;
        const tx = Math.floor(wx / T), ty = Math.floor(wy / T);
        let c = tile(tx, ty);
        let col;
        if (c === null) {
          if (ext) {
            const n = R.v(wx / 22, wy / 22, 3) * 0.7 + R.h(Math.floor(wx), Math.floor(wy), 5) * 0.3;
            col = n < 0.45 ? C.bosqueOsc2 : n < 0.8 ? C.bosqueOsc : C.bosque;
          } else col = C.vacio;
        } else {
          // Bordes orgánicos entre tipos de suelo planos (exteriores)
          if (ext && PLANOS_EXT.includes(c)) {
            const jx = (R.v(wx / 6, wy / 6, 11) - 0.5) * 6, jy = (R.v(wx / 6, wy / 6, 23) - 0.5) * 6;
            const c2 = tile(Math.floor((wx + jx) / T), Math.floor((wy + jy) / T));
            if (c2 !== null && PLANOS_EXT.includes(c2)) c = c2;
          }
          const u = wx - tx * T, v = wy - ty * T;
          col = this.muestra(c, wx, wy, tx, ty, u, v, mapa, C, tile);
          // Oclusión ambiental junto a la base de los muros (norte y oeste)
          if (!this.esBloque(c) && c !== 'T' && c !== 'h') {
            let ao = 0;
            if (alturaB(tx, ty - 1) > 10 && v < 6) ao = Math.max(ao, (6 - v) / 6);
            if (alturaB(tx - 1, ty) > 10 && u < 6) ao = Math.max(ao, (6 - u) / 6 * 0.8);
            if (tile(tx, ty - 1) === 'T' && v < 4) ao = Math.max(ao, (4 - v) / 4 * 0.45);
            if (ao > 0) col = RGB.mezcla(col, C.ao, ao * 0.42);
          }
        }
        const i = (gy * W + gx) * 4;
        px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    this.detallesSuelo(mapa, esc, ctx, C);
  },

  colores(mapa) {
    const t = mapa.tema;
    const c = (hex) => RGB.de(hex);
    return {
      hierba: c(P.hierba), hierbaOsc: c(P.hierbaOscura), hierbaCla: c(P.hierbaClara),
      tierra: c(P.tierra), tierraOsc: c(P.tierraOscura), tierraCla: c(P.tierraClara),
      piedra: c(P.piedra), piedraOsc: c(P.piedraOscura), piedraCla: c(P.piedraClara),
      agua: c(P.agua), aguaOsc: c(P.aguaOscura), aguaCla: c(P.aguaClara),
      bosque: c(P.bosque), bosqueOsc: c(P.bosqueOscuro), bosqueOsc2: RGB.escala(c(P.bosqueOscuro), 0.72),
      suelo: c(P.suelo), sueloOsc: c(P.sueloOscuro), sueloCla: c(P.sueloClaro),
      alfombra: c(P.alfombra), alfombraBorde: c(P.alfombraBorde), contorno: c(P.contorno),
      nieve: c(P.nieve), nieveSombra: c(P.nieveSombra), techo: c(P.techo),
      ao: [14, 10, 24], vacio: [8, 7, 12],
      tSuelo: t ? c(t.suelo) : null, tSueloOsc: t ? c(t.sueloOscuro) : null, tSueloCla: t ? c(t.sueloClaro) : null,
      tMusgo: t ? c(t.musgo) : null, tTecho: t ? c(t.techo) : null
    };
  },

  /** Color de un píxel del suelo según el tile y la posición en el mundo */
  muestra(c, wx, wy, tx, ty, u, v, mapa, C, tile) {
    const R = Ruido, fx = Math.floor(wx), fy = Math.floor(wy);
    switch (c) {
      case '.': case ',': case 'F': {
        const n = R.f(wx / 26, wy / 26, 1) * 0.75 + R.h(fx, fy, 2) * 0.32;
        return n < 0.4 ? C.hierbaOsc : n < 0.86 ? C.hierba : C.hierbaCla;
      }
      case ':': {
        const n = R.v(wx / 9, wy / 9, 4) * 0.6 + R.h(fx, fy, 6) * 0.45;
        return n < 0.36 ? C.tierraOsc : n < 0.9 ? C.tierra : C.tierraCla;
      }
      case 'r': {
        const n = R.v(wx / 7, wy / 7, 8) * 0.5 + R.h(fx, fy, 9) * 0.5;
        return RGB.mezcla(C.tierra, C.tierraOsc, n < 0.5 ? 0.45 : 0.25);
      }
      case 's': {
        const fila = Math.floor(wy / 8), desp = (fila % 2) * 4;
        const lx = (wx + desp) % 8, ly = wy % 8;
        const piedra = Math.floor((wx + desp) / 8) * 7 + fila * 13;
        if (lx < 1 || ly < 1) return RGB.escala(C.piedraCla, 0.74);
        const tono = R.h(piedra, 1, 12);
        let col = tono < 0.3 ? RGB.mezcla(C.piedraCla, C.piedra, 0.35) : tono < 0.8 ? C.piedraCla : RGB.mezcla(C.piedraCla, [255, 255, 255], 0.12);
        if (lx < 2 && ly >= 1) col = RGB.mezcla(col, [255, 255, 255], 0.1);
        return col;
      }
      case '~': {
        // Profundidad: más claro cerca de la orilla
        let d = 9;
        if (tile(tx, ty - 1) !== '~') d = Math.min(d, v);
        if (tile(tx, ty + 1) !== '~') d = Math.min(d, 16 - v);
        if (tile(tx - 1, ty) !== '~') d = Math.min(d, u);
        if (tile(tx + 1, ty) !== '~') d = Math.min(d, 16 - u);
        if (d < 1.5) return C.aguaCla;
        const onda = R.v(wx / 5 + wy / 11, wy / 3, 30);
        if (d < 4) return RGB.mezcla(C.agua, C.aguaCla, 0.35);
        return onda > 0.72 ? RGB.mezcla(C.agua, C.aguaCla, 0.4) : onda < 0.25 ? C.aguaOsc : C.agua;
      }
      case 'T': {
        const n = R.v(wx / 12, wy / 12, 40) * 0.6 + R.h(fx, fy, 41) * 0.4;
        return n < 0.5 ? C.bosqueOsc2 : C.bosqueOsc;
      }
      case '#': return C.piedraOsc;
      case '_': {
        const tabla = Math.floor(wy / 5), ly = wy - tabla * 5;
        const largo = 22 + Math.floor(R.h(tabla, 3, 50) * 14), desp = Math.floor(R.h(tabla, 4, 51) * largo);
        const lx = (wx + desp) % largo;
        if (ly < 1) return C.sueloOsc;
        if (lx < 1) return RGB.escala(C.sueloOsc, 0.95);
        const tono = R.h(tabla, Math.floor((wx + desp) / largo), 52);
        let col = tono < 0.33 ? RGB.mezcla(C.suelo, C.sueloOsc, 0.3) : tono > 0.8 ? RGB.mezcla(C.suelo, C.sueloCla, 0.4) : C.suelo;
        if (ly < 2) col = RGB.mezcla(col, C.sueloCla, 0.35);
        if (R.h(fx, fy * 3, 53) > 0.93) col = RGB.escala(col, 0.9);
        return col;
      }
      case '=': {
        const es = (dx, dy) => tile(tx + dx, ty + dy) === '=';
        const bN = !es(0, -1) ? v : 99, bS = !es(0, 1) ? 16 - v : 99, bO = !es(-1, 0) ? u : 99, bE = !es(1, 0) ? 16 - u : 99;
        const b = Math.min(bN, bS, bO, bE);
        if (b < 1) return C.contorno;
        if (b < 3) return C.alfombraBorde;
        if (b < 4) return RGB.escala(C.alfombra, 0.75);
        const rombo = Math.abs((wx % 16) - 8) + Math.abs((wy % 16) - 8);
        if (rombo < 3) return RGB.mezcla(C.alfombra, C.alfombraBorde, 0.55);
        if (rombo === 5 || rombo === 5.5) return RGB.escala(C.alfombra, 0.82);
        return R.h(fx, fy, 60) > 0.9 ? RGB.escala(C.alfombra, 0.92) : C.alfombra;
      }
      case 'D': {
        const col = (Math.floor(wx / 2) % 2) ? [138, 106, 66] : [112, 82, 50];
        return v < 2 || v > 14 ? [90, 64, 40] : RGB.mezcla(col, [255, 230, 170], 0.15);
      }
      case 'b': {
        const t = mapa.tema;
        if (u < 1 || v < 1) return C.tSueloOsc;
        const losa = R.h(tx, ty, 70);
        let col = losa < 0.3 ? RGB.mezcla(C.tSuelo, C.tSueloOsc, 0.35) : losa > 0.85 ? RGB.mezcla(C.tSuelo, C.tSueloCla, 0.35) : C.tSuelo;
        if (u < 2 || v < 2) col = RGB.mezcla(col, C.tSueloCla, 0.4);
        // subdivisión en 4 baldosas pequeñas en algunas losas
        if (losa > 0.55 && losa < 0.75 && (Math.abs(u - 8) < 0.6 || Math.abs(v - 8) < 0.6)) col = C.tSueloOsc;
        const n = R.h(fx, fy, 71);
        if (n > 0.94) col = RGB.escala(col, 0.86);
        if (t && R.v(wx / 9, wy / 9, 72) > 0.78 && n > 0.55) col = RGB.mezcla(col, C.tMusgo, 0.45);
        return col;
      }
      case 'h': {
        let d = 9;
        if (tile(tx, ty - 1) !== 'h') d = Math.min(d, v);
        if (tile(tx - 1, ty) !== 'h') d = Math.min(d, u);
        if (d < 2) return C.tSueloOsc || [40, 34, 50];
        if (d < 5) return [20, 17, 28];
        return R.h(fx, fy, 80) > 0.985 ? [58, 45, 92] : [5, 4, 8];
      }
      case 'W': case 'M': return C.vacio;
      default: return C.hierba;
    }
  },

  /** Detalles en el espacio de pantalla: matas, flores, piedrecitas, grietas, reflejos */
  detallesSuelo(mapa, esc, ctx, C) {
    const ox = esc.ox, oy = esc.oy, R = Ruido;
    const punto = (wx, wy) => ({ x: Math.round(wx - wy - ox), y: Math.round((wx + wy) / 2 - oy) });
    const f = (rgb) => RGB.css(rgb);
    const fl = [P.flor1, P.flor2, P.flor3, '#9fc2ff'];
    for (let ty = 0; ty < mapa.alto; ty++) for (let tx = 0; tx < mapa.ancho; tx++) {
      const c = mapa.filas[ty][tx];
      const h = (i) => R.h(tx, ty, i);
      if (c === '.' || c === ',' || c === 'F') {
        const n = 3 + Math.floor(h(1) * 4);
        for (let i = 0; i < n; i++) {
          const p = punto(tx * 16 + 2 + h(10 + i) * 12, ty * 16 + 2 + h(20 + i) * 12);
          ctx.fillStyle = f(C.hierbaOsc); ctx.fillRect(p.x, p.y - 1, 1, 2); ctx.fillRect(p.x + 2, p.y, 1, 1);
          ctx.fillStyle = f(C.hierbaCla); ctx.fillRect(p.x + 1, p.y - 2, 1, 2);
        }
        if (c === ',') {
          const nf = 1 + Math.floor(h(2) * 3);
          for (let i = 0; i < nf; i++) {
            const p = punto(tx * 16 + 3 + h(30 + i) * 10, ty * 16 + 3 + h(40 + i) * 10);
            const col = fl[Math.floor(h(50 + i) * fl.length)];
            ctx.fillStyle = f(C.hierbaOsc); ctx.fillRect(p.x, p.y, 1, 2);
            ctx.fillStyle = col; ctx.fillRect(p.x - 1, p.y - 1, 3, 1); ctx.fillRect(p.x, p.y - 2, 1, 3);
            ctx.fillStyle = '#fff6d8'; ctx.fillRect(p.x, p.y - 1, 1, 1);
          }
        }
      } else if (c === ':' || c === 'r') {
        for (let i = 0; i < 3; i++) if (h(60 + i) > 0.35) {
          const p = punto(tx * 16 + 2 + h(70 + i) * 12, ty * 16 + 2 + h(80 + i) * 12);
          ctx.fillStyle = f(C.tierraOsc); ctx.fillRect(p.x, p.y + 1, 2, 1);
          ctx.fillStyle = f(C.tierraCla); ctx.fillRect(p.x, p.y, 2, 1);
        }
      } else if (c === '~') {
        esc.agua.push({ tx, ty });
        if (h(90) > 0.4) { const p = punto(tx * 16 + 4 + h(91) * 8, ty * 16 + 4 + h(92) * 8); ctx.fillStyle = f(C.aguaCla); ctx.fillRect(p.x - 2, p.y, 4, 1); }
      } else if (c === 'b' && mapa.tema) {
        const t = mapa.tema;
        if (h(100) > 0.72) {
          // grieta
          let p = punto(tx * 16 + 3 + h(101) * 8, ty * 16 + 3 + h(102) * 8);
          ctx.fillStyle = f(C.tSueloOsc);
          for (let i = 0; i < 4; i++) { ctx.fillRect(p.x, p.y, 1, 1); p = { x: p.x + (h(103 + i) > 0.5 ? 1 : -1), y: p.y + (h(110 + i) > 0.4 ? 1 : 0) }; }
        }
        if (h(120) < 0.07) { const p = punto(tx * 16 + 8, ty * 16 + 8); ctx.fillStyle = '#d9d0b8'; ctx.fillRect(p.x - 2, p.y, 5, 1); ctx.fillRect(p.x, p.y - 1, 1, 3); }
        if (h(121) < 0.1) { const p = punto(tx * 16 + 4 + h(122) * 8, ty * 16 + 4 + h(123) * 8); ctx.fillStyle = t.musgo; ctx.fillRect(p.x, p.y, 3, 1); ctx.fillRect(p.x + 1, p.y - 1, 1, 1); }
      } else if (c === '_') {
        if (h(130) > 0.8) { const p = punto(tx * 16 + 3 + h(131) * 10, ty * 16 + 3 + h(132) * 10); ctx.fillStyle = f(C.sueloOsc); ctx.fillRect(p.x, p.y, 2, 1); }
      }
    }
  },

  /* ------------------------------ BLOQUES ------------------------------ */
  /** Texturas de las caras: una "fachada" por fila (caras sur) y por columna (caras este) */
  crearBloques(mapa, esc) {
    const A = mapa.ancho, Al = mapa.alto, T = 16;
    const alto = mapa.alturaBloque;
    const bloque = mapa.esBloqueIso;
    const fachadasSur = {}, fachadasEste = {};
    // Fachadas sur (con decoraciones colgadas)
    for (let y = 0; y < Al; y++) {
      let H = 0;
      for (let x = 0; x < A; x++) if (alto(x, y) > 10 && (!bloque(x, y + 1) || alto(x, y + 1) < alto(x, y))) H = Math.max(H, alto(x, y));
      if (!H) continue;
      const { canvas, ctx } = Util.crearCanvas(A * T, H);
      for (let x = 0; x < A; x++) if (this.esBloque(mapa.filas[y][x])) this.pintarCara(ctx, mapa.filas[y][x], x * T, H, x, y, mapa, 'sur');
      fachadasSur[y] = { canvas, ctx, H };
    }
    // Decoraciones de pared (ventanas, estandartes, antorchas, chimeneas, arcos...)
    for (const d of esc.decals || []) {
      const f = fachadasSur[d.fila];
      if (!f) { d.sinFachada = true; continue; }
      const o = d.o, tipo = o._tipo;
      const [arriba, lados] = o.margen || tipo.margen || [8, 4, 4];
      if (!o._cache) { const c = document.createElement('canvas'); Objetos.dibujar(c.getContext('2d'), o, 0); }
      const yBase = d.yBase;
      f.ctx.drawImage(o._cache, Math.round(o.px - lados), Math.round(o.py - arriba - (yBase - f.H)));
    }
    // Fachadas este (sin decoraciones). Coordenada s = (alto del mapa − y) para leerlas de izquierda a derecha
    for (let x = 0; x < A; x++) {
      let H = 0;
      for (let y = 0; y < Al; y++) if (alto(x, y) > 10 && (!bloque(x + 1, y) || alto(x + 1, y) < alto(x, y))) H = Math.max(H, alto(x, y));
      if (!H) continue;
      const { canvas, ctx } = Util.crearCanvas(Al * T, H);
      for (let y = 0; y < Al; y++) if (this.esBloque(mapa.filas[y][x])) this.pintarCara(ctx, mapa.filas[y][x], (Al - 1 - y) * T, H, x, y, mapa, 'este');
      fachadasEste[x] = { canvas, ctx, H };
    }
    // Un estático por bloque visible
    const cTop = (c) => c === 'M' ? (mapa.tema ? mapa.tema.techo : '#120f18') : c === 'W' ? P.techo : (CONFIG.ESCARCHA ? P.nieve : P.hierbaOscura);
    for (let y = 0; y < Al; y++) for (let x = 0; x < A; x++) {
      const c = mapa.filas[y][x];
      if (!this.esBloque(c)) continue;
      const H = alto(x, y);
      if (!H) continue;
      const caraS = !bloque(x, y + 1) || alto(x, y + 1) < H;
      const caraE = !bloque(x + 1, y) || alto(x + 1, y) < H;
      const { canvas, ctx } = Util.crearCanvas(32, 16 + H);
      ctx.imageSmoothingEnabled = false;
      // Cara sur (izquierda en pantalla)
      if (caraS) {
        const f = fachadasSur[y];
        ctx.setTransform(1, 0.5, 0, 1, 0, 8);
        if (f && H > 10) ctx.drawImage(f.canvas, x * T, f.H - H, T, H, 0, 0, T, H);
        else this.caraBaja(ctx, c, H, mapa);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      // Cara este (derecha en pantalla), algo más oscura
      if (caraE) {
        const f = fachadasEste[x];
        ctx.setTransform(1, -0.5, 0, 1, 16, 16);
        if (f && H > 10) ctx.drawImage(f.canvas, (Al - 1 - y) * T, f.H - H, T, H, 0, 0, T, H);
        else this.caraBaja(ctx, c, H, mapa);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = 'rgba(12,8,24,0.3)';
        ctx.beginPath(); ctx.moveTo(16, 16); ctx.lineTo(32, 8); ctx.lineTo(32, 8 + H); ctx.lineTo(16, 16 + H); ctx.closePath(); ctx.fill();
      }
      // Tapa
      this.tapa(ctx, c, x, y, mapa, cTop(c), H);
      const ix = x * T - y * T, iy = (x * T + y * T) / 2;
      esc.estaticos.push({
        tipo: 'bloque', lienzo: canvas, dx: ix - 16, dy: iy - H,
        minX: x * T, minY: y * T, maxX: x * T + T, maxY: y * T + T,
        sx0: ix - 16, sy0: iy - H, sx1: ix + 16, sy1: iy + 16, alto: H, tapa: H > 10
      });
    }
    esc.fachadasSur = fachadasSur;
  },

  /** Tapa del bloque con un filo claro en los bordes expuestos */
  tapa(ctx, c, x, y, mapa, color, H) {
    const bloque = mapa.esBloqueIso, alto = mapa.alturaBloque;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(32, 8); ctx.lineTo(16, 16); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
    if (c === '#' && CONFIG.ESCARCHA) {
      // nieve con sombras suaves
      for (let i = 0; i < 6; i++) {
        const px = 6 + Math.floor(Ruido.h(x, y, 200 + i) * 20), py = 4 + Math.floor(Ruido.h(x, y, 210 + i) * 8);
        ctx.fillStyle = P.nieveSombra; ctx.fillRect(px, py, 3, 1);
      }
    }
    const claro = c === '#' ? (CONFIG.ESCARCHA ? '#ffffff' : P.hierbaClara) : Util.tono(color, 0.22);
    ctx.fillStyle = claro;
    const expuesto = (dx, dy) => !bloque(x + dx, y + dy) || alto(x + dx, y + dy) < H;
    // bordes: sur (abajo-izquierda) y este (abajo-derecha)
    if (expuesto(0, 1)) for (let i = 0; i < 16; i++) ctx.fillRect(i, 8 + Math.floor(i / 2), 1, 1);
    if (expuesto(1, 0)) for (let i = 0; i < 16; i++) ctx.fillRect(16 + i, 16 - 1 - Math.floor(i / 2), 1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    if (expuesto(0, -1)) for (let i = 0; i < 16; i++) ctx.fillRect(16 + i, Math.floor(i / 2), 1, 1);
    if (expuesto(-1, 0)) for (let i = 0; i < 16; i++) ctx.fillRect(i, 8 - Math.floor(i / 2) - 1, 1, 1);
  },

  /** Caras bajas (muros delanteros recortados) */
  caraBaja(ctx, c, H, mapa) {
    const t = mapa.tema;
    const base = c === 'M' ? (t ? t.muro : '#565b6e') : c === 'W' ? P.pared : P.piedra;
    ctx.fillStyle = base; ctx.fillRect(0, 0, 16, H);
    ctx.fillStyle = Util.tono(base, 0.2); ctx.fillRect(0, 0, 16, 1);
    ctx.fillStyle = Util.tono(base, -0.3); ctx.fillRect(0, H - 1, 16, 1);
    for (let i = 3; i < 16; i += 6) { ctx.fillStyle = Util.tono(base, -0.18); ctx.fillRect(i, 1, 1, H - 2); }
  },

  /** Textura de una cara de 16 × H (vista de frente) */
  pintarCara(ctx, c, x0, H, tx, ty, mapa, lado) {
    const R = Ruido;
    if (c === 'M') {
      const t = mapa.tema;
      const muro = t ? t.muro : '#565b6e', osc = t ? t.muroOscuro : '#3a3e4d', musgo = t ? t.musgo : '#4f7a4a';
      ctx.fillStyle = osc; ctx.fillRect(x0, 0, 16, H);
      for (let fila = 0; fila * 5 < H; fila++) {
        const desp = (fila % 2) ? 4 : 0;
        for (let b = -1; b < 3; b++) {
          const bx = x0 + b * 8 + desp;
          const a = Math.max(bx, x0), z = Math.min(bx + 7, x0 + 16);
          if (z <= a) continue;
          const tono = R.h(tx * 3 + b, ty * 11 + fila, lado === 'sur' ? 300 : 310);
          const col = tono < 0.3 ? Util.tono(muro, -0.1) : tono > 0.82 ? Util.tono(muro, 0.12) : muro;
          ctx.fillStyle = col; ctx.fillRect(a, fila * 5, z - a, 4);
          ctx.fillStyle = Util.tono(col, 0.16); ctx.fillRect(a, fila * 5, z - a, 1);
          if (tono > 0.9) { ctx.fillStyle = musgo; ctx.fillRect(a + 1, fila * 5 + 2, Math.min(3, z - a - 1), 1); }
        }
      }
      ctx.fillStyle = Util.tono(muro, 0.25); ctx.fillRect(x0, 0, 16, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0, H - 2, 16, 2);
      // Musgo que baja desde arriba
      if (R.h(tx, ty, 320) > 0.7) { ctx.fillStyle = musgo; const mx = x0 + Math.floor(R.h(tx, ty, 321) * 12); ctx.fillRect(mx, 1, 2, 2 + Math.floor(R.h(tx, ty, 322) * 6)); }
    } else if (c === 'W') {
      // Interior: viga, piedra encalada y zócalo de madera
      ctx.fillStyle = P.pared; ctx.fillRect(x0, 0, 16, H);
      for (let fila = 0; 4 + fila * 5 < H - 13; fila++) {
        const y = 4 + fila * 5, desp = (fila % 2) ? 4 : 0;
        ctx.fillStyle = P.paredOscura; ctx.fillRect(x0, y + 4, 16, 1);
        for (let b = 0; b < 3; b++) ctx.fillRect(x0 + desp + b * 8, y, 1, 4);
        if (R.h(tx, ty * 7 + fila, 330) > 0.8) { ctx.fillStyle = Util.tono(P.pared, 0.12); ctx.fillRect(x0 + 2 + Math.floor(R.h(tx, fila, 331) * 10), y + 1, 3, 2); }
      }
      ctx.fillStyle = P.maderaOscura; ctx.fillRect(x0, 0, 16, 4);
      ctx.fillStyle = P.madera; ctx.fillRect(x0, 1, 16, 1);
      const z = H - 13;
      ctx.fillStyle = P.madera; ctx.fillRect(x0, z, 16, 13);
      ctx.fillStyle = P.maderaOscura; for (let i = 0; i < 16; i += 4) ctx.fillRect(x0 + i, z, 1, 13);
      ctx.fillStyle = P.maderaClara; ctx.fillRect(x0, z, 16, 1);
      ctx.fillStyle = P.maderaOscura; ctx.fillRect(x0, H - 2, 16, 2);
    } else {
      // Roca del acantilado
      ctx.fillStyle = P.piedraOscura; ctx.fillRect(x0, 0, 16, H);
      let y = 4;
      for (let fila = 0; y < H; fila++) {
        const alto = 6 + Math.floor(R.h(tx, fila, 340) * 4);
        const desp = Math.floor(R.h(ty, fila, 341) * 9);
        for (let b = -1; b < 3; b++) {
          const bx = x0 + b * 9 + desp - 4;
          const a = Math.max(bx, x0), zz = Math.min(bx + 8, x0 + 16);
          if (zz <= a) continue;
          const tono = R.h(tx * 5 + b, fila + ty * 3, 342);
          const col = tono > 0.5 ? P.piedra : Util.mezclar(P.piedra, P.piedraClara, 0.35);
          ctx.fillStyle = col; ctx.fillRect(a, y, zz - a, alto - 1);
          ctx.fillStyle = P.piedraClara; ctx.fillRect(a, y, zz - a, 1);
          ctx.fillStyle = Util.tono(P.piedra, -0.2); ctx.fillRect(a, y + alto - 2, zz - a, 1);
        }
        y += alto;
      }
      // Labio de nieve o hierba
      const capa = CONFIG.ESCARCHA ? P.nieve : P.hierba, sombra = CONFIG.ESCARCHA ? P.nieveSombra : P.hierbaOscura;
      for (let i = 0; i < 16; i++) {
        const a = 3 + Math.floor(R.h(tx * 16 + i, ty, 350) * 4) + (i % 7 === 0 ? 2 : 0);
        ctx.fillStyle = capa; ctx.fillRect(x0 + i, 0, 1, a);
        ctx.fillStyle = sombra; ctx.fillRect(x0 + i, a, 1, 1);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x0, H - 3, 16, 3);
    }
  },

  /* ------------------------------- ÁRBOLES ------------------------------- */
  _arboles: {},
  variantesArbol() {
    // Una tanda con escarcha y otra sin ella (cada zona usa la suya)
    const k = CONFIG.ESCARCHA ? 'nieve' : 'verde';
    if (this._arboles[k]) return this._arboles[k];
    const lista = [];
    for (let v = 0; v < 8; v++) lista.push(v < 5 ? this.pintarArbolRedondo(v) : this.pintarPino(v));
    return (this._arboles[k] = lista);
  },

  pintarArbolRedondo(v) {
    const W = 40, H = 52;
    const { canvas, ctx } = Util.crearCanvas(W, H);
    const cx = 20, base = H - 4;
    const tronco = P.maderaOscura;
    // tronco
    ctx.fillStyle = P.contorno; ctx.fillRect(cx - 3, base - 14, 6, 14);
    ctx.fillStyle = tronco; ctx.fillRect(cx - 2, base - 14, 4, 13);
    ctx.fillStyle = P.madera; ctx.fillRect(cx - 2, base - 14, 1, 13);
    ctx.fillStyle = P.contorno; ctx.fillRect(cx - 4, base - 2, 2, 2); ctx.fillRect(cx + 2, base - 2, 2, 2);
    // copa: varias bolas con luz desde arriba a la izquierda
    const r0 = 11 + (v % 3);
    const bolas = [[0, -24, r0], [-7, -18, r0 - 3], [7, -17, r0 - 3], [-2, -30, r0 - 4]];
    const oscura = Util.tono(P.bosque, -0.18);
    for (const [dx, dy, r] of bolas) Pixel.elipse(ctx, cx + dx, base + dy + 1, r + 1, r, P.contorno);
    for (const [dx, dy, r] of bolas) Pixel.elipse(ctx, cx + dx, base + dy, r, r - 1, oscura);
    for (const [dx, dy, r] of bolas) Pixel.elipse(ctx, cx + dx - 1, base + dy - 1, r - 2, r - 3, P.bosque);
    for (const [dx, dy, r] of bolas) Pixel.elipse(ctx, cx + dx - 3, base + dy - 3, Math.max(2, r - 6), Math.max(2, r - 6), P.bosqueClaro);
    // hojas sueltas
    for (let i = 0; i < 14; i++) {
      const a = Ruido.h(v, i, 400) * Math.PI * 2, d = Ruido.h(v, i, 401) * 12;
      ctx.fillStyle = i % 3 ? oscura : P.bosqueClaro;
      ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(base - 24 + Math.sin(a) * d * 0.8), 1, 1);
    }
    if (CONFIG.ESCARCHA) {
      for (const [dx, dy, r] of bolas.slice(0, 1).concat(bolas.slice(3))) {
        for (let i = -r + 2; i <= r - 2; i++) {
          const a = 2 + Math.round(Math.cos((i / r) * 1.3) * 2) + ((i + v) % 4 === 0 ? 1 : 0);
          const y0 = base + dy - r + 2 + Math.round(i * i / (r * 1.7));
          ctx.fillStyle = P.nieve; ctx.fillRect(cx + dx + i, y0, 1, a);
          ctx.fillStyle = P.nieveSombra; ctx.fillRect(cx + dx + i, y0 + a, 1, 1);
        }
      }
    }
    return { canvas, ax: cx, ay: base };
  },

  pintarPino(v) {
    const W = 34, H = 56;
    const { canvas, ctx } = Util.crearCanvas(W, H);
    const cx = 17, base = H - 4;
    ctx.fillStyle = P.contorno; ctx.fillRect(cx - 2, base - 8, 4, 8);
    ctx.fillStyle = P.maderaOscura; ctx.fillRect(cx - 1, base - 8, 2, 7);
    const pisos = 4;
    for (let p = 0; p < pisos; p++) {
      const ancho = 14 - p * 3, y0 = base - 8 - p * 9, alto = 14;
      for (let i = 0; i < alto; i++) {
        const w = Math.round(ancho * (i / alto)) + 1;
        ctx.fillStyle = P.contorno; ctx.fillRect(cx - w - 1, y0 - alto + i, w * 2 + 2, 1);
      }
      for (let i = 1; i < alto; i++) {
        const w = Math.round(ancho * (i / alto));
        ctx.fillStyle = Util.tono(P.bosque, -0.25); ctx.fillRect(cx - w, y0 - alto + i, w * 2, 1);
        ctx.fillStyle = P.bosque; ctx.fillRect(cx - w, y0 - alto + i, w, 1);
        if (i < 3 || (i % 4 === 0)) { ctx.fillStyle = P.bosqueClaro; ctx.fillRect(cx - w, y0 - alto + i, Math.max(1, w - 2), 1); }
        if (CONFIG.ESCARCHA && i % 5 === 1) { ctx.fillStyle = P.nieve; ctx.fillRect(cx - w + 1, y0 - alto + i, Math.max(1, Math.round(w * 0.9)), 1); }
      }
    }
    if (CONFIG.ESCARCHA) { ctx.fillStyle = P.nieve; ctx.fillRect(cx - 1, base - 8 - (pisos - 1) * 9 - 14, 2, 3); }
    return { canvas, ax: cx, ay: base };
  },

  crearArboles(mapa, esc) {
    if (!mapa.exterior) return;
    const vari = this.variantesArbol();
    // Huecos ocupados por objetos grandes (la Torre, edificios): ahí no hay árboles
    const ocupado = new Set();
    for (const o of mapa.objetos) if (o.capa === 'fondo') for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) ocupado.add(x + ',' + y);
    const M = 3;
    for (let ty = -M; ty < mapa.alto; ty++) for (let tx = -M; tx < mapa.ancho; tx++) {
      const dentro = tx >= 0 && ty >= 0;
      if (dentro && mapa.filas[ty][tx] !== 'T') continue;
      if (!dentro && !(tx < 0 || ty < 0)) continue;
      if (ocupado.has(tx + ',' + ty)) continue;
      const h = Ruido.h(tx, ty, 500);
      const a = vari[Math.floor(h * vari.length)];
      const jx = (Ruido.h(tx, ty, 501) - 0.5) * 6, jy = (Ruido.h(tx, ty, 502) - 0.5) * 6;
      const wx = tx * 16 + 8 + jx, wy = ty * 16 + 8 + jy;
      const p = Iso.p(wx, wy);
      const espejo = Ruido.h(tx, ty, 503) > 0.5;
      esc.estaticos.push({
        tipo: 'arbol', lienzo: a.canvas, dx: Math.round(p.x - a.ax), dy: Math.round(p.y - a.ay), espejo,
        minX: wx - 5, minY: wy - 5, maxX: wx + 5, maxY: wy + 5,
        sx0: p.x - a.ax, sy0: p.y - a.ay, sx1: p.x - a.ax + a.canvas.width, sy1: p.y - a.ay + a.canvas.height, alto: 40
      });
    }
  },

  /* ------------------------------- VALLAS ------------------------------- */
  crearVallas(mapa, esc) {
    for (let ty = 0; ty < mapa.alto; ty++) for (let tx = 0; tx < mapa.ancho; tx++) {
      if (mapa.filas[ty][tx] !== 'F') continue;
      const es = (dx, dy) => mapa.tile(tx + dx, ty + dy) === 'F';
      const { canvas, ctx } = Util.crearCanvas(36, 30);
      const cx = 18, cy = 22;   // centro del tile en el lienzo (a ras de suelo)
      // travesaños hacia los vecinos (mitad del camino)
      const rail = (vx, vy) => {
        for (const alto of [4, 8]) {
          for (let i = 0; i <= 8; i++) {
            const x = Math.round(cx + vx * i), y = Math.round(cy + vy * i - alto);
            ctx.fillStyle = P.contorno; ctx.fillRect(x, y - 1, 1, 3);
            ctx.fillStyle = alto === 8 ? P.maderaClara : P.madera; ctx.fillRect(x, y, 1, 1);
          }
        }
      };
      if (es(1, 0)) rail(1, 0.5);
      if (es(-1, 0)) rail(-1, -0.5);
      if (es(0, 1)) rail(-1, 0.5);
      if (es(0, -1)) rail(1, -0.5);
      // poste
      ctx.fillStyle = P.contorno; ctx.fillRect(cx - 2, cy - 12, 4, 13);
      ctx.fillStyle = P.madera; ctx.fillRect(cx - 1, cy - 11, 2, 11);
      ctx.fillStyle = P.maderaClara; ctx.fillRect(cx - 1, cy - 11, 1, 11);
      if (CONFIG.ESCARCHA) { ctx.fillStyle = P.nieve; ctx.fillRect(cx - 2, cy - 13, 4, 2); }
      const p = Iso.p(tx * 16 + 8, ty * 16 + 8);
      esc.estaticos.push({
        tipo: 'valla', lienzo: canvas, dx: p.x - cx, dy: p.y - cy,
        minX: tx * 16, minY: ty * 16, maxX: tx * 16 + 16, maxY: ty * 16 + 16,
        sx0: p.x - cx, sy0: p.y - cy, sx1: p.x - cx + 36, sy1: p.y - cy + 30, alto: 12
      });
    }
  },

  /* ------------------------------- OBJETOS ------------------------------- */
  /** Convierte un desplazamiento en pantalla respecto a un punto del mundo en otro punto del mundo */
  mundoDesdePantalla(ax, ay, dx, dy) { return { x: ax + dy + dx * 0.5, y: ay + dy - dx * 0.5 }; },

  prepararObjetos(mapa, esc) {
    esc.decals = [];
    for (const o of mapa.objetos) {
      const tipo = o._tipo;
      if (!tipo) continue;
      const isoTipo = typeof OBJETOS_ISO !== 'undefined' ? OBJETOS_ISO[o.tipo] : null;
      // 1) Decoraciones de pared: van pintadas en la fachada del muro
      const decal = o.capa === 'pared' || tipo.isoDecal;
      if (decal) {
        const filaExtra = (tipo.isoDecal && tipo.isoDecal.fila) || 0;
        const fila = o.y + o.h - 1 + filaExtra;
        const yBase = (fila + 1) * 16;
        const d = { o, fila, yBase };
        o._tope = { x: o.px + o.w * 8 - yBase, y: (o.px + o.w * 8 + yBase) / 2 - 30 };
        esc.decals.push(d);
        // luces y emisores: de la vista de frente al mundo (sobre la cara del muro)
        const aMundo = (l) => ({ ...l, x: l.x - yBase + l.y, y: l.y });
        o.luces = (o.luces || []).map(aMundo);
        o.emisores = (o.emisores || []).map(aMundo);
        if (tipo.animar) esc.estaticos.push({
          tipo: 'decal', o, yBase, minX: o.px, maxX: o.px + o.w * 16, minY: yBase, maxY: yBase + 0.01,
          sx0: o.px - yBase - 8, sy0: (o.px + yBase) / 2 - 64, sx1: o.px + o.w * 16 - yBase + 8, sy1: (o.px + o.w * 16 + yBase) / 2 + 8, alto: 0
        });
        continue;
      }
      // 2) Capa de suelo (flechas de salida): se dibujan cada fotograma bajo todo
      if (o.capa === 'suelo') { esc.sueloAnim.push(o); this.reubicarLuces(o, mapa); continue; }
      // 3) Objetos con dibujo isométrico propio (edificios, fuente, forja, torre, mostrador...)
      const r = isoTipo ? isoTipo.construir(o, mapa) : null;
      if (r) {
        o._iso = r;
        const ancla = Iso.p(o.px, o.py);
        if (r.luces) o.luces = r.luces;
        if (r.emisores) o.emisores = r.emisores;
        const caja = r.caja || { minX: o.px, minY: o.py, maxX: o.px + o.w * 16, maxY: o.py + o.h * 16 };
        o._tope = r.tope ? { x: ancla.x + r.tope.x, y: ancla.y + r.tope.y } : null;
        // Límites ajustados a los píxeles visibles (para el orden y para transparentar solo si de verdad tapa)
        const lim = r.lienzo ? this.limitesOpacos(r.lienzo) : { x0: 0, y0: 0, x1: 64, y1: 64 };
        esc.estaticos.push({
          tipo: 'iso', o, lienzo: r.lienzo, dx: ancla.x + r.dx, dy: ancla.y + r.dy,
          ...caja,
          sx0: ancla.x + r.dx + lim.x0, sy0: ancla.y + r.dy + lim.y0, sx1: ancla.x + r.dx + lim.x1, sy1: ancla.y + r.dy + lim.y1,
          alto: r.alto || 30, animar: r.animar, fade: r.fade !== false
        });
        continue;
      }
      // 4) El resto: "carteles" de pie (vista de frente) anclados en el centro de su hueco
      const [arriba, lados, abajo] = o.margen || tipo.margen || [8, 4, 4];
      const ax = o.px + o.w * 8, ay = o.py + o.h * 8;
      const p = Iso.p(ax, ay);
      // Las chimeneas y objetos apoyados en un muro se ordenan por su última fila
      let minY = o.py;
      if (mapa.esBloqueIso && mapa.esBloqueIso(o.x, o.y)) minY = (o.y + o.h - 1) * 16;
      const sx0 = p.x - (lados + o.w * 8), sy0 = p.y - (arriba + o.h * 8);
      o._tope = { x: p.x, y: sy0 + Math.max(0, arriba - 14) };
      esc.estaticos.push({
        tipo: 'cartel', o, ax, ay,
        minX: o.px, minY, maxX: o.px + o.w * 16, maxY: o.py + o.h * 16,
        sx0, sy0, sx1: sx0 + o.w * 16 + lados * 2, sy1: sy0 + o.h * 16 + arriba + abajo,
        alto: arriba + o.h * 16 > 26 ? 30 : 10
      });
      this.reubicarLuces(o, mapa);
    }
  },

  /** Rectángulo con píxeles no transparentes de un lienzo */
  limitesOpacos(c) {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] < 40) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return x1 >= x0 ? { x0, y0, x1: x1 + 1, y1: y1 + 1 } : { x0: 0, y0: 0, x1: 1, y1: 1 };
  },

  /** Luces y emisores de un objeto "cartel": de la vista de frente a su sitio en el mundo isométrico */
  reubicarLuces(o) {
    const ax = o.px + o.w * 8, ay = o.py + o.h * 8;
    const f = (l) => ({ ...l, ...this.mundoDesdePantalla(ax, ay, l.x - ax, l.y - ay) });
    o.luces = (o.luces || []).map(f);
    o.emisores = (o.emisores || []).map(f);
  },

  /* ============================== DIBUJO ============================== */
  /**
   * Dibuja la escena. 'dinamicos' son personajes y monstruos:
   *   { x, y (pies, mundo), sx0..sy1 (pantalla, sin cámara), dibujar(ctx), jugador? }
   */
  dibujar(ctx, mapa, cam, t, dinamicos, capaSuelo) {
    const esc = mapa.escena;
    ctx.imageSmoothingEnabled = false;
    // 1. Suelo
    const sx = Math.max(0, cam.x - esc.ox), sy = Math.max(0, cam.y - esc.oy);
    const sw = Math.min(cam.ancho, esc.suelo.width - sx), sh = Math.min(cam.alto, esc.suelo.height - sy);
    ctx.fillStyle = mapa.exterior ? '#16281f' : '#08070c';
    ctx.fillRect(0, 0, cam.ancho, cam.alto);
    if (sw > 0 && sh > 0) ctx.drawImage(esc.suelo, sx, sy, sw, sh, Math.round(esc.ox + sx - cam.x), Math.round(esc.oy + sy - cam.y), sw, sh);
    this.dibujarAgua(ctx, esc, cam, t);
    // 2. Objetos a ras de suelo (flechas de salida)
    for (const o of esc.sueloAnim) this.dibujarCartel(ctx, o, cam, t);
    if (capaSuelo) capaSuelo();

    // 3. Estáticos visibles + dinámicos, ordenados por profundidad
    const x0 = cam.x - 40, y0 = cam.y - 40, x1 = cam.x + cam.ancho + 40, y1 = cam.y + cam.alto + 90;
    const lista = [];
    for (const s of esc.estaticos) if (s.sx1 > x0 && s.sx0 < x1 && s.sy1 > y0 && s.sy0 < y1) lista.push(s);
    for (const d of dinamicos) lista.push(d);
    const orden = this.ordenar(lista);
    // Lo que tapa al jugador se vuelve semitransparente
    const jug = dinamicos.find(d => d.jugador);
    let pasadoJugador = false;
    for (const it of orden) {
      if (it === jug) { pasadoJugador = true; it.dibujar(ctx); continue; }
      if (it.dibujar) { it.dibujar(ctx); continue; }
      let alpha = 1;
      if (pasadoJugador && jug && it.alto >= 14 && it.fade !== false &&
          it.sx1 > jug.sx0 && it.sx0 < jug.sx1 && it.sy1 > jug.sy0 && it.sy0 < jug.sy1 &&
          !(it.minX >= jug.maxX && it.maxY <= jug.minY) && !(it.maxX <= jug.minX && it.minY >= jug.maxY) &&
          this.tapaAlJugador(it, jug)) alpha = it.tipo === 'arbol' ? 0.45 : 0.38;
      this.dibujarEstatico(ctx, it, cam, t, alpha);
    }
  },

  /** ¿Hay píxeles opacos del estático sobre la cabeza, el pecho o los pies del jugador? */
  tapaAlJugador(it, jug) {
    if (!it.lienzo) return true;
    if (!it.lienzo._alfa) {
      const c = it.lienzo, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const a = new Uint8Array(c.width * c.height);
      for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 60 ? 1 : 0;
      c._alfa = a;
    }
    const c = it.lienzo, cx = (jug.sx0 + jug.sx1) / 2;
    for (const [ox, fy] of [[0, 0.15], [0, 0.45], [-4, 0.75], [4, 0.75], [0, 0.95]]) {
      let x = Math.round(cx + ox - it.dx), y = Math.round(jug.sy0 + (jug.sy1 - jug.sy0) * fy - it.dy);
      if (it.espejo) x = c.width - 1 - x;
      if (x >= 0 && y >= 0 && x < c.width && y < c.height && c._alfa[y * c.width + x]) return true;
    }
    return false;
  },

  dibujarEstatico(ctx, s, cam, t, alpha) {
    if (alpha < 1) ctx.globalAlpha = alpha;
    switch (s.tipo) {
      case 'bloque': case 'valla':
        ctx.drawImage(s.lienzo, Math.round(s.dx - cam.x), Math.round(s.dy - cam.y)); break;
      case 'arbol':
        if (s.espejo) {
          ctx.save(); ctx.translate(Math.round(s.dx - cam.x) + s.lienzo.width, Math.round(s.dy - cam.y)); ctx.scale(-1, 1);
          ctx.drawImage(s.lienzo, 0, 0); ctx.restore();
        } else ctx.drawImage(s.lienzo, Math.round(s.dx - cam.x), Math.round(s.dy - cam.y));
        break;
      case 'cartel':
        if (!s.o.oculto) this.dibujarCartel(ctx, s.o, cam, t); break;
      case 'iso':
        if (s.o.oculto) break;
        if (s.lienzo) ctx.drawImage(s.lienzo, Math.round(s.dx - cam.x), Math.round(s.dy - cam.y));
        if (s.animar) { const a = Iso.pant(s.o.px, s.o.py, cam); s.animar(ctx, a.x, a.y, t, s.o); }
        break;
      case 'decal': {
        if (s.o.oculto) break;
        ctx.save();
        Iso.planoFachadaSur(ctx, cam, s.yBase);
        s.o._tipo.animar.call(s.o._tipo, ctx, s.o, s.o.px, s.o.py, t);
        ctx.restore();
        break;
      }
    }
    if (alpha < 1) ctx.globalAlpha = 1;
  },

  /** Objeto de vista frontal dibujado de pie sobre el centro de su hueco */
  dibujarCartel(ctx, o, cam, t) {
    const ax = o.px + o.w * 8, ay = o.py + o.h * 8;
    const p = Iso.pant(ax, ay, cam);
    ctx.save();
    ctx.translate(p.x - ax, p.y - ay);
    Objetos.dibujar(ctx, o, t);
    ctx.restore();
  },

  /** Destellos que se mueven sobre el agua */
  dibujarAgua(ctx, esc, cam, t) {
    if (!esc.agua.length) return;
    ctx.fillStyle = 'rgba(230,248,255,0.75)';
    for (const a of esc.agua) {
      for (let i = 0; i < 2; i++) {
        const f = (t * 0.35 + Ruido.h(a.tx, a.ty, 600 + i)) % 1;
        if (f > 0.5) continue;
        const wx = a.tx * 16 + 3 + Ruido.h(a.tx, a.ty, 610 + i) * 10, wy = a.ty * 16 + 3 + Ruido.h(a.tx, a.ty, 620 + i) * 10;
        const p = Iso.pant(wx, wy, cam);
        if (p.x < -4 || p.y < -4 || p.x > cam.ancho + 4 || p.y > cam.alto + 4) continue;
        const w = f < 0.25 ? 1 + Math.round(f * 12) : Math.round((0.5 - f) * 12) + 1;
        ctx.fillRect(p.x - (w >> 1), p.y, w, 1);
      }
    }
  },

  /* --------------------------- Orden de dibujo --------------------------- */
  ordenar(items) {
    const n = items.length;
    const suma = (a) => a.minX + a.maxX + a.minY + a.maxY;
    items.sort((a, b) => suma(a) - suma(b));
    const antes = new Array(n);
    for (let i = 0; i < n; i++) antes[i] = [];
    for (let i = 0; i < n; i++) {
      const a = items[i];
      for (let j = i + 1; j < n; j++) {
        const b = items[j];
        if (a.sx1 <= b.sx0 || b.sx1 <= a.sx0 || a.sy1 <= b.sy0 || b.sy1 <= a.sy0) continue;
        if (this.detras(a, b)) antes[j].push(i); else antes[i].push(j);
      }
    }
    const estado = new Uint8Array(n), salida = [];
    const visitar = (i) => {
      if (estado[i]) return;
      estado[i] = 1;
      for (const k of antes[i]) visitar(k);
      estado[i] = 2;
      salida.push(items[i]);
    };
    for (let i = 0; i < n; i++) visitar(i);
    return salida;
  },

  /** ¿a va antes (más lejos de la cámara) que b? */
  detras(a, b) {
    const aDelante = a.minX >= b.maxX || a.minY >= b.maxY;
    const bDelante = b.minX >= a.maxX || b.minY >= a.maxY;
    if (aDelante && !bDelante) return false;
    if (bDelante && !aDelante) return true;
    return (a.minX + a.maxX + a.minY + a.maxY) <= (b.minX + b.maxX + b.minY + b.maxY);
  }
};
