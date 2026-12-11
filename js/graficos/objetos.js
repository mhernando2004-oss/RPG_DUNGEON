/* =====================================================================
   OBJETOS DEL MUNDO
   ---------------------------------------------------------------------
   Cada tipo de objeto (edificio, fuente, árbol...) define:
     margen:    [arriba, lados, abajo] píxeles que sobresale del hueco
     dibujar:   parte estática (se guarda en caché)
     animar:    parte que cambia cada fotograma (fuego, agua...)
     colision:  rectángulos sólidos (por defecto, todo el hueco)
     luces:     focos de luz para la noche
     emisores:  partículas (humo, chispas...)
   x, y de las funciones son píxeles del borde superior izquierdo del
   hueco del objeto (o.x * 16, o.y * 16).
   ===================================================================== */
const r = (ctx, x, y, w, h, c) => Pixel.rect(ctx, x, y, w, h, c);
const caja = (ctx, x, y, w, h, c) => Pixel.caja(ctx, x, y, w, h, c);

/** Llama animada: base en (cx, base), tam ≈ alto en píxeles */
function dibujarLlama(ctx, cx, base, tam, t, semilla = 0) {
  const alto = Math.round(tam * (1 + 0.18 * Math.sin(t * 13 + semilla)) + Math.sin(t * 7.3 + semilla * 2));
  const capas = [[P.fuegoOscuro, 1], [P.fuego, 0.7], [P.fuegoClaro, 0.38]];
  for (const [color, escala] of capas) {
    const h = Math.max(2, Math.round(alto * escala));
    for (let i = 0; i < h; i++) {
      const prog = i / h;
      const ancho = Math.max(1, Math.round((tam * 0.42 * escala + 1) * Math.pow(1 - prog, 0.75)));
      const vaiven = Math.round(Math.sin(t * 9 + i * 0.6 + semilla) * prog * 1.4);
      r(ctx, cx - ancho + vaiven, base - i - 1, ancho * 2, 1, color);
    }
  }
}

/** Estilos de los edificios del Claro (se evalúan tras cargar la paleta) */
function estiloEdificio(nombre) {
  const estilos = {
    gremio:     { tejado: P.teja, pared: 'tablas', color: P.maderaClara, chimenea: true, cartel: P.dorado, ventanas: 4 },
    tienda:     { tejado: P.teja, pared: 'yeso', color: '#e6dcc4', cartel: P.flor1, ventanas: 2, toldo: true },
    alquimista: { tejado: '#6a4a9a', pared: 'tablas', color: P.madera, cartel: '#9fe3b0', ventanas: 2, cristal: '#8fe0a0', redonda: true },
    banco:      { tejado: '#4f5d7a', pared: 'piedra', color: P.piedraClara, cartel: P.dorado, ventanas: 2, columnas: true },
    posada:     { tejado: P.tejaOscura, pared: 'yeso', color: '#eadfc8', chimenea: true, cartel: P.flor1, ventanas: 4, vigas: true }
  };
  return estilos[nombre] || estilos.tienda;
}

const TIPOS_OBJETO = {
  /* =================== EXTERIOR =================== */
  arbol: {
    margen: [34, 10, 4],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 9, 3);
      // tronco
      r(ctx, x + 5, y - 4, 6, 19, P.contorno);
      r(ctx, x + 6, y - 4, 4, 18, P.maderaOscura);
      r(ctx, x + 6, y - 4, 2, 18, P.madera);
      r(ctx, x + 4, y + 12, 8, 3, P.contorno); r(ctx, x + 5, y + 12, 6, 2, P.maderaOscura);
      const radio = 11 + (o.variante || 0);
      RenderTiles.dibujarCopa(ctx, x + 8, y - 12, radio, (o.variante || 0) * 0.3);
    },
    colision: (o, x, y) => [{ x: x + 4, y: y + 8, w: 8, h: 7 }],
    orden: (o, x, y) => y + 14
  },

  arbusto: {
    margen: [6, 4, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 7, 2);
      Pixel.elipse(ctx, x + 8, y + 9, 8, 6, P.contorno);
      Pixel.elipse(ctx, x + 8, y + 9, 7, 5, P.hierbaOscura);
      Pixel.elipse(ctx, x + 6, y + 7, 4, 3, P.hierba);
      Pixel.elipse(ctx, x + 11, y + 8, 3, 2, P.hierbaClara);
      if (o.variante === 1) { r(ctx, x + 4, y + 9, 2, 2, '#d0443a'); r(ctx, x + 10, y + 11, 2, 2, '#d0443a'); r(ctx, x + 8, y + 6, 2, 2, '#d0443a'); }
      if (CONFIG.ESCARCHA) { r(ctx, x + 4, y + 3, 7, 2, P.nieve); r(ctx, x + 6, y + 2, 4, 1, P.nieve); r(ctx, x + 4, y + 5, 3, 1, P.nieveSombra); }
    },
    colision: (o, x, y) => [{ x: x + 2, y: y + 8, w: 12, h: 7 }]
  },

  edificio: {
    margen: [26, 6, 4],
    dibujar(ctx, o, x, y) {
      const e = estiloEdificio(o.estilo);
      const W = o.w * 16, H = o.h * 16;
      const mitad = Math.round(H * 0.48);
      const paredY = y + mitad;
      const paredH = y + H - paredY;
      const techoY = y - 10;

      // sombra en el suelo
      ctx.fillStyle = 'rgba(16,20,40,0.25)';
      ctx.fillRect(x + 4, y + H - 2, W, 4);

      /* ---- Paredes ---- */
      caja(ctx, x + 1, paredY - 2, W - 2, paredH + 2, e.color);
      const pared = Util.tono(e.color, -0.18);
      if (e.pared === 'tablas') {
        for (let i = x + 4; i < x + W - 2; i += 5) r(ctx, i, paredY, 1, paredH - 4, pared);
        r(ctx, x + 2, paredY, W - 4, 1, Util.tono(e.color, 0.15));
      } else if (e.pared === 'piedra') {
        for (let fila = 0; fila * 6 < paredH - 4; fila++) {
          r(ctx, x + 2, paredY + fila * 6 + 5, W - 4, 1, pared);
          for (let c = (fila % 2) * 6; c < W - 4; c += 12) r(ctx, x + 2 + c, paredY + fila * 6, 1, 5, pared);
        }
      } else { // yeso con vigas de madera
        r(ctx, x + 2, paredY, W - 4, 2, P.maderaOscura);
        if (e.vigas) {
          for (let i = x + 2; i < x + W - 4; i += 32) r(ctx, i, paredY, 2, paredH - 3, P.maderaOscura);
        }
        for (let i = 0; i < 6; i++) r(ctx, x + 6 + Math.floor(Util.hash(o.x, i, 3) * (W - 14)), paredY + 6 + Math.floor(Util.hash(o.y, i, 4) * (paredH - 14)), 2, 1, pared);
      }
      // zócalo de piedra
      r(ctx, x + 1, y + H - 5, W - 2, 4, P.piedra);
      for (let i = x + 3; i < x + W - 2; i += 7) r(ctx, i, y + H - 5, 1, 4, P.piedraOscura);
      r(ctx, x + 1, y + H - 5, W - 2, 1, P.piedraClara);
      r(ctx, x, y + H - 1, W, 1, P.contorno);

      /* ---- Puerta ---- */
      const anchoPuerta = (o.puerta ? o.puerta.w : (o.anchoPuerta || 1)) * 16;
      const puertaX = x + ((o.puerta ? o.puerta.x : o.puertaDecorativa) - o.x) * 16;
      const puertaAlto = 17;
      const py = y + H - 4 - puertaAlto;
      caja(ctx, puertaX + 1, py - 2, anchoPuerta - 2, puertaAlto + 3, P.maderaOscura);
      if (o.puerta) {
        // puerta abierta con luz cálida del interior
        r(ctx, puertaX + 3, py, anchoPuerta - 6, puertaAlto + 1, '#3a2416');
        r(ctx, puertaX + 5, py + 3, anchoPuerta - 10, puertaAlto - 2, '#b8783a');
        r(ctx, puertaX + 7, py + 6, anchoPuerta - 14, puertaAlto - 5, '#f0b860');
        r(ctx, puertaX + 3, py, 3, puertaAlto + 1, P.madera);
        r(ctx, puertaX + anchoPuerta - 6, py, 3, puertaAlto + 1, P.madera);
      } else {
        r(ctx, puertaX + 3, py, anchoPuerta - 6, puertaAlto + 1, P.madera);
        for (let i = puertaX + 5; i < puertaX + anchoPuerta - 4; i += 3) r(ctx, i, py, 1, puertaAlto + 1, P.maderaOscura);
        r(ctx, puertaX + anchoPuerta - 7, py + 9, 2, 2, P.dorado);
      }
      // escalón
      r(ctx, puertaX, y + H - 2, anchoPuerta, 3, P.piedraClara);
      r(ctx, puertaX, y + H + 1, anchoPuerta, 1, P.contorno);

      /* ---- Columnas (banco) ---- */
      if (e.columnas) {
        for (const cx of [puertaX - 6, puertaX + anchoPuerta + 1]) {
          caja(ctx, cx, paredY + 2, 5, paredH - 6, '#e9e6dd');
          r(ctx, cx + 1, paredY + 3, 1, paredH - 8, '#ffffff');
          r(ctx, cx - 1, paredY + 1, 7, 2, '#cfcabd');
        }
      }

      /* ---- Ventanas ---- */
      for (const v of this.ventanas(o)) {
        const vx = x + v.x, vy = paredY + 5;
        if (e.redonda) {
          Pixel.elipse(ctx, vx + 5, vy + 5, 6, 6, P.contorno);
          Pixel.elipse(ctx, vx + 5, vy + 5, 5, 5, P.maderaOscura);
          Pixel.elipse(ctx, vx + 5, vy + 5, 4, 4, e.cristal);
          r(ctx, vx + 3, vy + 2, 2, 2, '#e8fff0');
        } else {
          caja(ctx, vx, vy, 11, 10, P.maderaOscura);
          r(ctx, vx + 2, vy + 2, 7, 6, e.cristal || '#9fd0ea');
          r(ctx, vx + 5, vy + 2, 1, 6, P.maderaOscura);
          r(ctx, vx + 2, vy + 4, 7, 1, P.maderaOscura);
          r(ctx, vx + 2, vy + 2, 2, 1, '#e6f6ff');
          r(ctx, vx - 1, vy + 10, 13, 2, P.madera); // alféizar
          if (CONFIG.ESCARCHA) r(ctx, vx, vy + 9, 11, 1, P.nieve);
        }
      }

      /* ---- Toldo (tienda) ---- */
      if (e.toldo) {
        const tx = puertaX - 6, tw = anchoPuerta + 12, ty = py - 6;
        r(ctx, tx - 1, ty - 1, tw + 2, 6, P.contorno);
        for (let i = 0; i < tw; i += 4) r(ctx, tx + i, ty, 2, 4, '#c94b3b');
        for (let i = 2; i < tw; i += 4) r(ctx, tx + i, ty, 2, 4, '#f3ead6');
        for (let i = 0; i < tw; i += 4) r(ctx, tx + i, ty + 4, 2, 1, '#c94b3b');
      }

      /* ---- Tejado ---- */
      const techoAlto = paredY - techoY + 2;
      caja(ctx, x - 3, techoY, W + 6, techoAlto, e.tejado);
      const oscuro = Util.tono(e.tejado, -0.25), claro = Util.tono(e.tejado, 0.18);
      for (let fila = 0, yy = techoY + 4; yy < paredY - 1; yy += 4, fila++) {
        r(ctx, x - 2, yy, W + 4, 1, oscuro);
        for (let xx = x - 2 + (fila % 2) * 3; xx < x + W + 2; xx += 6) r(ctx, xx, yy - 3, 1, 3, oscuro);
      }
      r(ctx, x - 2, techoY + 1, W + 4, 1, claro);
      r(ctx, x - 3, paredY - 1, W + 6, 3, P.contorno);
      r(ctx, x - 2, paredY - 1, W + 4, 1, oscuro);
      // esquinas redondeadas
      r(ctx, x - 3, techoY, 2, 2, 'rgba(0,0,0,0)');
      ctx.clearRect(x - 3, techoY, 1, 1); ctx.clearRect(x + W + 2, techoY, 1, 1);

      /* ---- Chimenea ---- */
      if (e.chimenea) {
        const cx = x + W - 22, cy = techoY - 10;
        caja(ctx, cx, cy, 10, 16, P.piedra);
        r(ctx, cx + 1, cy + 4, 8, 1, P.piedraOscura); r(ctx, cx + 1, cy + 9, 8, 1, P.piedraOscura);
        caja(ctx, cx - 1, cy - 2, 12, 4, P.piedraOscura);
        if (CONFIG.ESCARCHA) r(ctx, cx, cy - 3, 10, 2, P.nieve);
      }

      /* ---- Nieve en el tejado ---- */
      if (CONFIG.ESCARCHA) {
        for (let i = 0; i < W + 4; i++) {
          const alto = 3 + Math.round(Util.hash(o.x * 31 + i, o.y, 9) * 3) + (i % 9 === 0 ? 3 : 0);
          r(ctx, x - 2 + i, techoY + 1, 1, alto, P.nieve);
          r(ctx, x - 2 + i, techoY + 1 + alto, 1, 1, P.nieveSombra);
        }
        r(ctx, x - 3, techoY - 1, W + 6, 2, P.nieve);
        r(ctx, x - 3, techoY - 2, W + 6, 1, P.contorno);
      }

      /* ---- Emblema del gremio en el tejado ---- */
      if (o.estilo === 'gremio') {
        const ex = x + W / 2 - 8, ey = techoY + 10;
        caja(ctx, ex, ey, 16, 16, '#2a3456');
        r(ctx, ex + 1, ey + 1, 14, 1, P.dorado);
        for (let i = 0; i < 10; i++) { r(ctx, ex + 3 + i, ey + 3 + i, 1, 1, '#e4e6ee'); r(ctx, ex + 12 - i, ey + 3 + i, 1, 1, '#e4e6ee'); }
        r(ctx, ex + 3, ey + 10, 3, 1, P.dorado); r(ctx, ex + 10, ey + 10, 3, 1, P.dorado);
        // estandartes junto a la puerta
        for (const bx of [puertaX - 9, puertaX + anchoPuerta + 3]) {
          caja(ctx, bx, paredY + 3, 7, 18, '#a33a3a');
          r(ctx, bx + 1, paredY + 3, 5, 1, P.dorado);
          r(ctx, bx + 3, paredY + 9, 1, 4, P.dorado); r(ctx, bx + 2, paredY + 10, 3, 1, P.dorado);
          r(ctx, bx + 1, paredY + 19, 2, 2, '#a33a3a'); r(ctx, bx + 4, paredY + 19, 2, 2, '#a33a3a');
        }
      }

      /* ---- Cartel ---- */
      if (o.cartel) {
        const tw = Pixel.anchoTexto(o.cartel) + 8;
        const cx = Math.round(x + W / 2 - tw / 2);
        const cy = paredY + (o.estilo === 'gremio' ? 26 : 4);
        caja(ctx, cx, cy, tw, 10, '#3a2618');
        r(ctx, cx + 1, cy + 1, tw - 2, 1, '#5c3e26');
        Pixel.texto(ctx, o.cartel, cx + 4, cy + 3, e.cartel);
        if (CONFIG.ESCARCHA) r(ctx, cx + 1, cy - 1, tw - 2, 1, P.nieve);
      }
    },
    /** Posiciones de ventanas evitando el cartel y la puerta */
    ventanas(o) {
      const W = o.w * 16, e = estiloEdificio(o.estilo);
      if (e.ventanas >= 4) return [{ x: 8 }, { x: 26 }, { x: W - 37 }, { x: W - 19 }];
      return [{ x: 8 }, { x: W - 19 }];
    },
    colision(o, x, y) {
      const W = o.w * 16, H = o.h * 16;
      if (!o.puerta) return [{ x: x, y: y, w: W, h: H }];
      const px = x + (o.puerta.x - o.x) * 16, pw = o.puerta.w * 16;
      return [
        { x: x, y: y, w: W, h: H - 16 },
        { x: x, y: y + H - 16, w: px - x, h: 16 },
        { x: px + pw, y: y + H - 16, w: x + W - (px + pw), h: 16 }
      ];
    },
    luces(o, x, y) {
      const H = o.h * 16, paredY = y + Math.round(H * 0.48);
      const lista = this.ventanas(o).map(v => ({ x: x + v.x + 5, y: paredY + 10, radio: 22, intensidad: 0.75, soloNoche: true }));
      if (o.puerta) lista.push({ x: x + (o.puerta.x - o.x) * 16 + o.puerta.w * 8, y: y + H - 6, radio: 34, intensidad: 0.9, soloNoche: true });
      return lista;
    },
    emisores(o, x, y) {
      const e = estiloEdificio(o.estilo);
      if (!e.chimenea) return [];
      return [{ tipo: 'humo', x: x + o.w * 16 - 17, y: y - 24, cada: 0.35 }];
    }
  },

  torre: {
    margen: [0, 0, 0],
    dibujar(ctx, o, x, y) {
      const W = o.w * 16, H = o.h * 16;
      const ancho = 112, x0 = x + (W - ancho) / 2;
      // cuerpo cilíndrico: sombreado por columnas
      for (let i = 0; i < ancho; i++) {
        const t = i / ancho;
        const luz = Math.cos((t - 0.35) * Math.PI) ; // más clara a la izquierda
        const color = luz > 0.75 ? '#5d5a6e' : luz > 0.35 ? '#4b4859' : luz > 0 ? '#3b3848' : '#2c2a38';
        r(ctx, x0 + i, y, 1, H, color);
      }
      // bloques
      for (let fila = 0; fila * 8 < H; fila++) {
        r(ctx, x0, y + fila * 8 + 7, ancho, 1, 'rgba(15,12,25,0.45)');
        for (let c = (fila % 2) * 7; c < ancho; c += 14) r(ctx, x0 + c, y + fila * 8, 1, 7, 'rgba(15,12,25,0.35)');
      }
      // contorno
      r(ctx, x0 - 1, y, 1, H, P.contorno); r(ctx, x0 + ancho, y, 1, H, P.contorno);
      // cornisas
      for (const cy of [y + 22, y + 82].filter(c => c + 6 <= y + H)) {
        r(ctx, x0 - 4, cy, ancho + 8, 6, P.contorno);
        r(ctx, x0 - 3, cy + 1, ancho + 6, 4, '#6a6780');
        r(ctx, x0 - 3, cy + 1, ancho + 6, 1, '#8c89a3');
        if (CONFIG.ESCARCHA) r(ctx, x0 - 3, cy, ancho + 6, 2, P.nieve);
      }
      // ventanas con brillo mágico
      for (const [vx, vy] of [[24, 40], [70, 40], [46, 100], [24, 112], [80, 108]].filter(([, v]) => v + 14 <= H)) {
        r(ctx, x0 + vx - 1, y + vy - 1, 8, 15, P.contorno);
        r(ctx, x0 + vx, y + vy + 2, 6, 12, '#120f22');
        r(ctx, x0 + vx + 1, y + vy, 4, 2, '#120f22');
        r(ctx, x0 + vx + 2, y + vy + 6, 2, 5, '#7d5cff');
      }
      // estandartes de la torre
      for (const bx of [x0 + 6, x0 + ancho - 14]) {
        caja(ctx, bx, y + 28, 8, 30, '#6b2a3a');
        r(ctx, bx + 3, y + 38, 2, 8, P.dorado);
      }
    },
    colision: () => [],
    luces(o, x, y) {
      const x0 = x + (o.w * 16 - 112) / 2;
      return [[24, 40], [70, 40], [46, 100], [24, 112], [80, 108]].filter(([, v]) => v + 14 <= o.h * 16).map(([vx, vy]) =>
        ({ x: x0 + vx + 3, y: y + vy + 7, radio: 16, intensidad: 0.6, color: '#8f6bff' }));
    }
  },

  entradaTorre: {
    margen: [10, 6, 2],
    dibujar(ctx, o, x, y) {
      const cx = x + 32;
      // marco de piedra del arco
      Pixel.elipse(ctx, cx, y + 16, 26, 18, P.contorno);
      r(ctx, x + 6, y + 16, 52, 32, P.contorno);
      Pixel.elipse(ctx, cx, y + 16, 25, 17, '#4a4858');
      r(ctx, x + 7, y + 16, 50, 31, '#4a4858');
      // dovelas
      for (let a = 0; a <= 8; a++) {
        const ang = Math.PI + (a / 8) * Math.PI;
        r(ctx, cx + Math.cos(ang) * 21 - 1, y + 16 + Math.sin(ang) * 14 - 1, 3, 3, '#6a6780');
      }
      // hueco oscuro
      Pixel.elipse(ctx, cx, y + 20, 17, 12, '#0d0b18');
      r(ctx, x + 15, y + 20, 34, 27, '#0d0b18');
      // texto PISO 1
      Pixel.texto(ctx, 'PISO', cx - 7, y + 14, '#d6d3e6');
      Pixel.texto(ctx, '1', cx - 1, y + 21, P.dorado);
      // escalones
      r(ctx, x + 12, y + 44, 40, 4, '#6a6780'); r(ctx, x + 12, y + 44, 40, 1, '#8c89a3');
      r(ctx, x + 9, y + 47, 46, 1, P.contorno);
      // soportes de antorcha
      for (const tx of [x + 3, x + 56]) {
        caja(ctx, tx, y + 18, 5, 10, '#2c2a38');
        r(ctx, tx + 1, y + 16, 3, 3, P.maderaOscura);
      }
      if (CONFIG.ESCARCHA) { r(ctx, x + 12, y - 2, 40, 2, P.nieve); r(ctx, x + 8, y + 1, 6, 2, P.nieve); r(ctx, x + 50, y + 1, 6, 2, P.nieve); }
    },
    animar(ctx, o, x, y, t) {
      dibujarLlama(ctx, x + 5, y + 17, 7, t, 1);
      dibujarLlama(ctx, x + 58, y + 17, 7, t, 4);
      // remolino de luz violeta en el interior del arco (la puerta está abierta)
      for (let i = 0; i < 6; i++) {
        const f = (t * 0.5 + i / 6) % 1;
        ctx.fillStyle = `rgba(185,163,255,${0.6 * (1 - f)})`;
        ctx.fillRect(Math.round(x + 18 + ((i * 11) % 28)), Math.round(y + 44 - f * 22), 1, 2);
      }
    },
    colision: (o, x, y) => [{ x: x, y: y, w: 64, h: 48 }],
    luces: (o, x, y) => [
      { x: x + 5, y: y + 12, radio: 42, intensidad: 1, parpadeo: true },
      { x: x + 58, y: y + 12, radio: 42, intensidad: 1, parpadeo: true },
      { x: x + 32, y: y + 34, radio: 30, intensidad: 0.7, color: '#8f6bff' }
    ],
    emisores: (o, x, y) => [
      { tipo: 'chispa', x: x + 5, y: y + 8, cada: 0.25 },
      { tipo: 'chispa', x: x + 58, y: y + 8, cada: 0.25 }
    ]
  },

  forja: {
    margen: [30, 6, 4],
    dibujar(ctx, o, x, y) {
      // plataforma de piedra
      Pixel.elipse(ctx, x + 40, y + 28, 42, 22, P.contorno);
      Pixel.elipse(ctx, x + 40, y + 27, 41, 21, P.piedra);
      for (let i = 0; i < 14; i++) {
        const bx = x + 8 + Math.floor(Util.hash(i, 1, 70) * 62), by = y + 12 + Math.floor(Util.hash(i, 2, 71) * 28);
        r(ctx, bx, by, 6, 1, P.piedraOscura); r(ctx, bx, by - 4, 1, 4, P.piedraOscura);
      }
      // horno
      const hx = x + 26, hy = y - 18;
      caja(ctx, hx, hy + 10, 30, 34, P.piedraClara);
      for (let f = 0; f < 5; f++) r(ctx, hx + 1, hy + 16 + f * 6, 28, 1, P.piedra);
      caja(ctx, hx + 9, hy - 12, 12, 24, P.piedra);                       // chimenea
      caja(ctx, hx + 7, hy - 15, 16, 5, P.piedraOscura);
      if (CONFIG.ESCARCHA) { r(ctx, hx + 8, hy - 16, 14, 2, P.nieve); r(ctx, hx + 1, hy + 9, 28, 2, P.nieve); }
      // boca del horno
      Pixel.elipse(ctx, hx + 15, hy + 30, 9, 7, P.contorno);
      r(ctx, hx + 6, hy + 30, 18, 12, P.contorno);
      Pixel.elipse(ctx, hx + 15, hy + 30, 8, 6, '#2a0f08');
      r(ctx, hx + 7, hy + 30, 16, 11, '#2a0f08');
      // yunque
      const yx = x + 60, yy = y + 22;
      caja(ctx, yx + 2, yy + 6, 10, 8, P.maderaOscura);
      caja(ctx, yx - 2, yy, 18, 6, '#4b4d5c');
      r(ctx, yx - 1, yy + 1, 16, 1, '#8a8ca0');
      r(ctx, yx - 5, yy + 1, 4, 3, '#4b4d5c');
      // martillo
      r(ctx, yx + 6, yy - 6, 1, 7, P.madera); caja(ctx, yx + 3, yy - 8, 7, 4, '#6b6e80');
      // barril de agua
      caja(ctx, x + 6, y + 18, 13, 16, P.madera);
      r(ctx, x + 7, y + 22, 11, 1, '#6b6e80'); r(ctx, x + 7, y + 29, 11, 1, '#6b6e80');
      Pixel.elipse(ctx, x + 12, y + 19, 5, 2, P.agua);
      // cartel de nivel (como "LEVEL 15" de la imagen)
      const tw = Pixel.anchoTexto('FORJA') + 8;
      caja(ctx, x + 40 - tw / 2, y + 44, tw, 9, '#161b2e');
      Pixel.texto(ctx, 'FORJA', x + 44 - tw / 2, y + 46, '#f4f1e8');
    },
    animar(ctx, o, x, y, t) {
      const hx = x + 26, hy = y - 18;
      dibujarLlama(ctx, hx + 15, hy + 41, 9, t, 2);
      dibujarLlama(ctx, hx + 11, hy + 41, 5, t * 1.3, 5);
      dibujarLlama(ctx, hx + 19, hy + 41, 6, t * 1.1, 8);
    },
    colision: (o, x, y) => [{ x: x + 4, y: y + 2, w: 74, h: 38 }],
    luces: (o, x, y) => [{ x: x + 41, y: y + 16, radio: 52, intensidad: 1, parpadeo: true }],
    emisores: (o, x, y) => [
      { tipo: 'humo', x: x + 41, y: y - 34, cada: 0.3 },
      { tipo: 'chispa', x: x + 41, y: y + 14, cada: 0.2 }
    ]
  },

  fuente: {
    margen: [8, 4, 4],
    dibujar(ctx, o, x, y) {
      const cx = x + 32, cy = y + 38;
      Pixel.sombra(ctx, cx, cy + 20, 30, 4);
      Pixel.elipse(ctx, cx, cy + 3, 31, 21, P.contorno);
      Pixel.elipse(ctx, cx, cy + 2, 30, 20, P.piedra);
      Pixel.elipse(ctx, cx, cy, 30, 19, P.piedraClara);
      Pixel.elipse(ctx, cx, cy, 25, 15, P.contorno);
      Pixel.elipse(ctx, cx, cy + 1, 24, 14, P.aguaOscura);
      Pixel.elipse(ctx, cx, cy + 1, 23, 13, P.agua);
      // monedas en el fondo
      for (const [mx, my] of [[-10, 6], [8, 9], [14, 2], [-4, -6]]) r(ctx, cx + mx, cy + my, 2, 1, P.dorado);
      if (CONFIG.ESCARCHA) {
        Pixel.elipse(ctx, cx, cy - 15, 18, 3, P.nieve);
      }
      // pedestal
      caja(ctx, cx - 4, cy - 26, 8, 28, P.piedraClara);
      r(ctx, cx - 3, cy - 25, 2, 26, '#c7c9d4');
      Pixel.elipse(ctx, cx, cy - 26, 11, 4, P.contorno);
      Pixel.elipse(ctx, cx, cy - 26, 10, 3, P.piedraClara);
      Pixel.elipse(ctx, cx, cy - 26, 7, 2, P.agua);
      caja(ctx, cx - 2, cy - 33, 4, 7, P.piedraClara);
    },
    animar(ctx, o, x, y, t) {
      const cx = x + 32, cy = y + 38;
      // ondas en el agua
      for (let i = 0; i < 3; i++) {
        const fase = ((t * 0.6 + i / 3) % 1);
        const rx = Math.round(8 + fase * 14), ry = Math.round(4 + fase * 8);
        ctx.fillStyle = `rgba(220,240,255,${0.5 * (1 - fase)})`;
        for (let a = 0; a < 24; a++) {
          const ang = (a / 24) * Math.PI * 2;
          ctx.fillRect(Math.round(cx + Math.cos(ang) * rx), Math.round(cy + 1 + Math.sin(ang) * ry), 1, 1);
        }
      }
      // chorros de agua
      ctx.fillStyle = P.aguaClara;
      for (let i = 0; i < 6; i++) {
        const lado = i % 2 ? 1 : -1;
        const fase = ((t * 1.4 + i * 0.17) % 1);
        const px = cx + lado * (2 + fase * 10);
        const py = cy - 33 + (-6 * fase + 30 * fase * fase);
        ctx.fillRect(Math.round(px), Math.round(py), 1, 2);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 1, cy - 36 + Math.round(Math.sin(t * 8)), 2, 3);
    },
    colision: (o, x, y) => [{ x: x + 3, y: y + 22, w: 58, h: 38 }, { x: x + 10, y: y + 16, w: 44, h: 6 }]
  },

  buzon: {
    margen: [14, 6, 2],
    dibujar(ctx, o, x, y) {
      Pixel.elipse(ctx, x + 8, y + 12, 9, 4, P.contorno);
      Pixel.elipse(ctx, x + 8, y + 12, 8, 3, P.piedra);
      r(ctx, x + 6, y - 2, 4, 15, P.contorno); r(ctx, x + 7, y - 2, 2, 14, P.madera);
      caja(ctx, x + 1, y - 12, 14, 11, P.azulBuzon);
      r(ctx, x + 2, y - 11, 12, 2, Util.tono(P.azulBuzon, 0.25));
      r(ctx, x + 2, y - 3, 12, 1, Util.tono(P.azulBuzon, -0.3));
      r(ctx, x + 4, y - 7, 7, 1, P.contorno);
      if (CONFIG.ESCARCHA) r(ctx, x + 2, y - 13, 12, 2, P.nieve);
    },
    animar(ctx, o, x, y, t) {
      // La bandera roja se levanta cuando hay cartas sin leer
      if (Juego.datos && Correo.noLeidas() > 0) {
        r(ctx, x + 14, y - 16, 2, 10, P.contorno); r(ctx, x + 15, y - 15, 1, 8, '#7a5230');
        r(ctx, x + 15, y - 16, 5, 4, P.contorno); r(ctx, x + 16, y - 15, 3, 2, '#d0443a');
        destello(ctx, x + 3, y - 14, t, 0.5);
      } else {
        r(ctx, x + 14, y - 9, 2, 6, P.contorno); r(ctx, x + 15, y - 8, 1, 4, '#d0443a');
      }
    },
    colision: (o, x, y) => [{ x: x + 2, y: y + 6, w: 12, h: 9 }]
  },

  caldero: {
    margen: [6, 4, 2],
    dibujar(ctx, o, x, y) {
      r(ctx, x + 2, y + 12, 12, 3, P.maderaOscura);
      Pixel.elipse(ctx, x + 8, y + 9, 8, 6, P.contorno);
      Pixel.elipse(ctx, x + 8, y + 9, 7, 5, '#2c2a38');
      r(ctx, x + 3, y + 7, 2, 4, '#4b4859');
      Pixel.elipse(ctx, x + 8, y + 5, 7, 2, P.contorno);
      Pixel.elipse(ctx, x + 8, y + 5, 6, 1, '#6fe08a');
    },
    animar(ctx, o, x, y, t) {
      for (let i = 0; i < 3; i++) {
        const f = (t * 1.5 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(160,255,180,${1 - f})`;
        ctx.fillRect(x + 5 + i * 3, Math.round(y + 4 - f * 6), 2, 2);
      }
      dibujarLlama(ctx, x + 8, y + 15, 3, t, 3);
    },
    colision: (o, x, y) => [{ x: x + 1, y: y + 5, w: 14, h: 10 }],
    luces: (o, x, y) => [{ x: x + 8, y: y + 6, radio: 20, intensidad: 0.7, color: '#7dffa0' }]
  },

  muneco: {
    margen: [12, 6, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 6, 2);
      r(ctx, x + 6, y - 2, 4, 16, P.contorno); r(ctx, x + 7, y - 2, 2, 15, P.madera);
      r(ctx, x - 1, y + 1, 18, 4, P.contorno); r(ctx, x, y + 2, 16, 2, P.madera);
      caja(ctx, x + 3, y - 1, 10, 11, '#d6b65e');
      r(ctx, x + 4, y + 2, 8, 1, '#a88a3a'); r(ctx, x + 4, y + 6, 8, 1, '#a88a3a');
      Pixel.elipse(ctx, x + 8, y + 4, 3, 3, '#c0392b'); Pixel.elipse(ctx, x + 8, y + 4, 1, 1, '#f4f1e8');
      caja(ctx, x + 4, y - 10, 8, 9, '#c9a96a');
      r(ctx, x + 5, y - 7, 2, 1, P.contorno); r(ctx, x + 9, y - 7, 2, 1, P.contorno);
      r(ctx, x + 6, y - 4, 4, 1, '#8a6a42');
    },
    colision: (o, x, y) => [{ x: x + 3, y: y + 6, w: 10, h: 9 }]
  },

  hoguera: {
    margen: [16, 6, 2],
    dibujar(ctx, o, x, y) {
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        caja(ctx, x + 8 + Math.cos(ang) * 7 - 2, y + 9 + Math.sin(ang) * 4 - 2, 5, 4, P.piedra);
      }
      r(ctx, x + 2, y + 8, 12, 3, P.contorno); r(ctx, x + 3, y + 9, 10, 1, P.madera);
      r(ctx, x + 6, y + 6, 4, 6, P.contorno); r(ctx, x + 7, y + 7, 2, 4, P.maderaOscura);
    },
    animar(ctx, o, x, y, t) {
      dibujarLlama(ctx, x + 8, y + 10, 11, t, 0);
      dibujarLlama(ctx, x + 5, y + 10, 6, t * 1.2, 2);
      dibujarLlama(ctx, x + 11, y + 10, 7, t * 0.9, 6);
    },
    colision: (o, x, y) => [{ x: x + 1, y: y + 4, w: 14, h: 10 }],
    luces: (o, x, y) => [{ x: x + 8, y: y + 4, radio: 60, intensidad: 1, parpadeo: true }],
    emisores: (o, x, y) => [{ tipo: 'chispa', x: x + 8, y: y - 2, cada: 0.12 }, { tipo: 'humo', x: x + 8, y: y - 12, cada: 0.6 }]
  },

  // Hoguera fría de la Cumbre de la Torre: ceniza y unas brasas que laten (se enciende al usarla)
  hogueraFria: {
    margen: [16, 6, 2],
    dibujar(ctx, o, x, y) {
      TIPOS_OBJETO.hoguera.dibujar(ctx, o, x, y);
      r(ctx, x + 4, y + 8, 8, 2, '#5a5560'); r(ctx, x + 5, y + 7, 6, 1, '#77707c');
    },
    animar(ctx, o, x, y, t) {
      for (let i = 0; i < 4; i++) {
        const a = Math.max(0, 0.35 + Math.sin(t * 2 + i * 1.7) * 0.4);
        ctx.fillStyle = `rgba(255,${110 + i * 20},50,${a})`;
        ctx.fillRect(x + 4 + i * 2.5, y + 8 + (i % 2), 1, 1);
      }
    },
    colision: (o, x, y) => [{ x: x + 1, y: y + 4, w: 14, h: 10 }],
    luces: (o, x, y) => [{ x: x + 8, y: y + 8, radio: 20, intensidad: 0.45, color: '#ff7a3a', parpadeo: true }],
    emisores: (o, x, y) => [{ tipo: 'humo', x: x + 8, y: y + 2, cada: 1.3 }]
  },

  tronco: {
    margen: [4, 4, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 13, 8, 2);
      caja(ctx, x, y + 5, 16, 8, P.madera);
      r(ctx, x + 1, y + 6, 14, 1, P.maderaClara);
      r(ctx, x + 1, y + 11, 14, 1, P.maderaOscura);
      Pixel.elipse(ctx, x + 14, y + 9, 3, 3, P.contorno);
      Pixel.elipse(ctx, x + 14, y + 9, 2, 2, '#d8b07a');
      if (CONFIG.ESCARCHA) r(ctx, x + 2, y + 4, 10, 2, P.nieve);
    },
    colision: (o, x, y) => [{ x: x, y: y + 6, w: 16, h: 7 }]
  },

  cartel: {
    margen: [10, 6, 2],
    dibujar(ctx, o, x, y) {
      r(ctx, x + 6, y - 6, 4, 20, P.contorno); r(ctx, x + 7, y - 6, 2, 19, P.madera);
      caja(ctx, x - 1, y - 9, 16, 6, P.maderaClara); r(ctx, x + 15, y - 8, 2, 4, P.maderaClara); r(ctx, x + 17, y - 7, 1, 2, P.contorno);
      caja(ctx, x + 2, y - 1, 15, 6, P.maderaClara); r(ctx, x, y, 2, 4, P.maderaClara); r(ctx, x - 1, y + 1, 1, 2, P.contorno);
      r(ctx, x + 1, y - 7, 11, 1, P.maderaOscura); r(ctx, x + 4, y + 1, 11, 1, P.maderaOscura);
      if (CONFIG.ESCARCHA) r(ctx, x, y - 10, 14, 1, P.nieve);
    },
    colision: (o, x, y) => [{ x: x + 5, y: y + 9, w: 6, h: 6 }]
  },

  munecoNieve: {
    margen: [14, 6, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 8, 2);
      Pixel.elipse(ctx, x + 8, y + 8, 7, 6, P.contorno); Pixel.elipse(ctx, x + 8, y + 8, 6, 5, P.nieve);
      Pixel.elipse(ctx, x + 8, y + 10, 5, 3, P.nieveSombra);
      Pixel.elipse(ctx, x + 8, y - 1, 5, 4, P.contorno); Pixel.elipse(ctx, x + 8, y - 1, 4, 3, P.nieve);
      r(ctx, x + 6, y - 2, 1, 1, P.contorno); r(ctx, x + 9, y - 2, 1, 1, P.contorno);
      r(ctx, x + 8, y, 3, 1, P.fuego);
      caja(ctx, x + 4, y - 9, 8, 5, '#6b6e80');
      r(ctx, x - 2, y + 3, 4, 1, P.maderaOscura); r(ctx, x + 14, y + 3, 4, 1, P.maderaOscura);
      r(ctx, x + 7, y + 6, 2, 1, P.contorno); r(ctx, x + 7, y + 9, 2, 1, P.contorno);
      // cartelito "S"
      caja(ctx, x + 12, y + 6, 6, 7, P.maderaClara); Pixel.texto(ctx, 'S', x + 13, y + 7, '#a33a3a');
    },
    colision: (o, x, y) => [{ x: x + 2, y: y + 4, w: 12, h: 10 }]
  },

  armero: {
    margen: [12, 4, 2],
    dibujar(ctx, o, x, y) {
      caja(ctx, x, y + 2, 16, 3, P.madera); caja(ctx, x, y + 10, 16, 3, P.madera);
      r(ctx, x + 1, y - 2, 2, 16, P.maderaOscura); r(ctx, x + 13, y - 2, 2, 16, P.maderaOscura);
      r(ctx, x + 5, y - 8, 1, 20, '#b9bcc8'); r(ctx, x + 4, y + 4, 3, 1, P.dorado);
      r(ctx, x + 9, y - 10, 1, 22, P.madera); r(ctx, x + 8, y - 12, 3, 3, '#b9bcc8');
      if (CONFIG.ESCARCHA) r(ctx, x, y + 1, 16, 1, P.nieve);
    },
    colision: (o, x, y) => [{ x: x, y: y + 4, w: 16, h: 10 }]
  },

  farola: {
    margen: [26, 6, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 4, 1);
      r(ctx, x + 5, y + 10, 6, 5, P.contorno); r(ctx, x + 6, y + 11, 4, 3, '#3b3d4c');
      r(ctx, x + 6, y - 14, 4, 26, P.contorno); r(ctx, x + 7, y - 14, 2, 25, '#3b3d4c');
      caja(ctx, x + 3, y - 24, 10, 11, '#3b3d4c');
      r(ctx, x + 5, y - 22, 6, 7, '#ffe6a6');
      r(ctx, x + 2, y - 26, 12, 3, P.contorno); r(ctx, x + 3, y - 25, 10, 1, '#5a5c6e');
      if (CONFIG.ESCARCHA) r(ctx, x + 3, y - 27, 10, 1, P.nieve);
    },
    colision: (o, x, y) => [{ x: x + 5, y: y + 9, w: 6, h: 6 }],
    luces: (o, x, y) => [{ x: x + 8, y: y - 18, radio: 46, intensidad: 0.9, soloNoche: true }]
  },

  barril: {
    margen: [6, 4, 2],
    dibujar(ctx, o, x, y, t, exterior) {
      Pixel.sombra(ctx, x + 8, y + 14, 7, 2);
      caja(ctx, x + 2, y - 2, 12, 16, P.madera);
      r(ctx, x + 3, y - 1, 3, 14, P.maderaClara);
      r(ctx, x + 2, y + 2, 12, 1, '#55576a'); r(ctx, x + 2, y + 9, 12, 1, '#55576a');
      Pixel.elipse(ctx, x + 8, y - 1, 5, 1, P.maderaOscura);
      if (exterior && CONFIG.ESCARCHA) r(ctx, x + 3, y - 3, 10, 2, P.nieve);
    },
    colision: (o, x, y) => [{ x: x + 2, y: y + 4, w: 12, h: 10 }]
  },

  cajas: {
    margen: [10, 4, 2],
    dibujar(ctx, o, x, y, t, exterior) {
      Pixel.sombra(ctx, x + 8, y + 14, 8, 2);
      for (const [cx, cy, s] of [[x + 1, y + 2, 14], [x + 4, y - 8, 10]]) {
        caja(ctx, cx, cy, s, s - 2, P.maderaClara);
        r(ctx, cx + 1, cy + 1, s - 2, 1, Util.tono(P.maderaClara, 0.2));
        for (let i = 0; i < s - 3; i++) r(ctx, cx + 1 + i, cy + 1 + Math.floor(i * (s - 4) / (s - 3)), 1, 1, P.madera);
      }
      if (exterior && CONFIG.ESCARCHA) r(ctx, x + 5, y - 9, 8, 2, P.nieve);
    },
    colision: (o, x, y) => [{ x: x + 1, y: y + 4, w: 14, h: 10 }]
  },

  /* =================== INTERIOR (GREMIO) =================== */
  tablon: {
    margen: [2, 2, 2],
    dibujar(ctx, o, x, y) {
      caja(ctx, x + 2, y + 3, 60, 26, P.maderaOscura);
      r(ctx, x + 4, y + 5, 56, 22, '#b88b58');
      for (let i = 0; i < 20; i++) r(ctx, x + 5 + Math.floor(Util.hash(i, 0, 11) * 54), y + 6 + Math.floor(Util.hash(i, 1, 11) * 20), 1, 1, '#a07448');
      const papeles = [[7, 8, 12, 14], [22, 7, 11, 11], [36, 9, 12, 13], [50, 7, 8, 16], [24, 20, 9, 6]];
      for (const [px, py, pw, ph] of papeles) {
        r(ctx, x + px, y + py, pw, ph, '#f1e6c8');
        for (let l = 3; l < ph - 2; l += 3) r(ctx, x + px + 2, y + py + l, pw - 4, 1, '#b8a88a');
        r(ctx, x + px + Math.floor(pw / 2), y + py, 2, 2, '#c0392b');
      }
      caja(ctx, x + 18, y - 2, 28, 8, '#161b2e');
      Pixel.texto(ctx, 'MISION', x + 21, y, P.dorado);
    },
    animar(ctx, o, x, y, t) { destello(ctx, x + 56, y + 4, t, 0); }
  },

  placa: {
    margen: [2, 2, 2],
    dibujar(ctx, o, x, y) {
      caja(ctx, x + 4, y + 3, 40, 24, P.dorado);
      r(ctx, x + 6, y + 5, 36, 20, P.maderaOscura);
      r(ctx, x + 5, y + 4, 38, 1, '#ffe39a');
      Pixel.texto(ctx, 'RECORD', x + 13, y + 7, '#f4f1e8');
      Pixel.texto(ctx, 'PISO 2', x + 13, y + 15, P.dorado);
    },
    animar(ctx, o, x, y, t) { destello(ctx, x + 42, y + 3, t, 1.3); }
  },

  ventana: {
    margen: [2, 2, 2],
    dibujar(ctx, o, x, y) {
      caja(ctx, x + 1, y + 5, 14, 18, P.maderaOscura);
      r(ctx, x + 3, y + 7, 10, 14, '#9fd0ea');
      r(ctx, x + 7, y + 7, 2, 14, P.maderaOscura); r(ctx, x + 3, y + 13, 10, 2, P.maderaOscura);
      r(ctx, x + 3, y + 7, 3, 2, '#e6f6ff');
      r(ctx, x, y + 22, 16, 3, P.madera);
    },
    animar(ctx, o, x, y, t) {
      // haz de luz que entra por la ventana (solo de día)
      const dia = Efectos.luzDelDia();
      if (dia < 0.05) return;
      ctx.fillStyle = `rgba(255,240,200,${0.1 * dia})`;
      for (let i = 0; i < 30; i++) ctx.fillRect(x + 3 + Math.floor(i * 0.4), y + 25 + i, 10, 1);
    }
  },

  estandarte: {
    margen: [2, 2, 4],
    dibujar(ctx, o, x, y) {
      r(ctx, x + 1, y + 3, 14, 2, P.maderaOscura);
      caja(ctx, x + 3, y + 4, 10, 24, '#a33a3a');
      r(ctx, x + 4, y + 5, 8, 1, P.dorado);
      r(ctx, x + 7, y + 11, 2, 8, P.dorado); r(ctx, x + 5, y + 13, 6, 2, P.dorado);
      r(ctx, x + 4, y + 26, 3, 3, '#a33a3a'); r(ctx, x + 9, y + 26, 3, 3, '#a33a3a');
    }
  },

  escudoGremio: {
    margen: [4, 4, 4],
    dibujar(ctx, o, x, y) {
      const cx = x + 16;
      r(ctx, cx - 11, y + 1, 22, 20, P.contorno);
      Pixel.elipse(ctx, cx, y + 21, 11, 8, P.contorno);
      r(ctx, cx - 10, y + 2, 20, 19, '#2a3456');
      Pixel.elipse(ctx, cx, y + 21, 10, 7, '#2a3456');
      r(ctx, cx - 10, y + 2, 20, 2, P.dorado);
      for (let i = 0; i < 16; i++) { r(ctx, cx - 8 + i, y + 6 + i, 2, 1, '#e4e6ee'); r(ctx, cx + 7 - i, y + 6 + i, 2, 1, '#e4e6ee'); }
      r(ctx, cx - 9, y + 17, 5, 2, P.dorado); r(ctx, cx + 4, y + 17, 5, 2, P.dorado);
    }
  },

  chimenea: {
    margen: [2, 4, 2],
    dibujar(ctx, o, x, y) {
      caja(ctx, x, y + 2, 48, 46, P.piedra);
      for (let f = 0; f < 7; f++) {
        r(ctx, x + 1, y + 8 + f * 6, 46, 1, P.piedraOscura);
        for (let c = (f % 2) * 5; c < 46; c += 10) r(ctx, x + 1 + c, y + 3 + f * 6, 1, 5, P.piedraOscura);
      }
      caja(ctx, x - 2, y + 14, 52, 5, P.maderaOscura); // repisa
      r(ctx, x - 1, y + 15, 50, 1, P.madera);
      // velas y jarrón en la repisa
      r(ctx, x + 6, y + 9, 2, 5, '#f1e6c8'); r(ctx, x + 40, y + 9, 2, 5, '#f1e6c8');
      caja(ctx, x + 20, y + 7, 8, 7, '#3e6fb0');
      // boca del fuego
      r(ctx, x + 9, y + 22, 30, 24, P.contorno);
      r(ctx, x + 10, y + 23, 28, 22, '#1a0d08');
      r(ctx, x + 12, y + 41, 24, 3, P.maderaOscura);
    },
    animar(ctx, o, x, y, t) {
      dibujarLlama(ctx, x + 24, y + 42, 13, t, 0);
      dibujarLlama(ctx, x + 17, y + 42, 7, t * 1.1, 3);
      dibujarLlama(ctx, x + 31, y + 42, 8, t * 0.9, 7);
      dibujarLlama(ctx, x + 7, y + 9, 2, t, 1);
      dibujarLlama(ctx, x + 41, y + 9, 2, t, 5);
    },
    colision: (o, x, y) => [{ x: x, y: y + 32, w: 48, h: 16 }],
    luces: (o, x, y) => [{ x: x + 24, y: y + 36, radio: 70, intensidad: 1, parpadeo: true }],
    emisores: (o, x, y) => [{ tipo: 'chispa', x: x + 24, y: y + 30, cada: 0.25 }]
  },

  mostrador: {
    margen: [8, 4, 4],
    dibujar(ctx, o, x, y) {
      const W = o.w * 16;
      // laterales que suben hacia la pared
      for (const lx of [x, x + W - 14]) {
        caja(ctx, lx, y, 14, 24, P.madera);
        r(ctx, lx + 1, y + 1, 12, 2, P.maderaClara);
      }
      // frontal
      caja(ctx, x, y + 16, W, 8, P.maderaClara);
      r(ctx, x + 1, y + 17, W - 2, 1, '#d6a06a');
      caja(ctx, x, y + 23, W, 10, P.madera);
      for (let i = x + 8; i < x + W - 4; i += 16) { r(ctx, i, y + 25, 8, 6, P.maderaOscura); r(ctx, i + 1, y + 26, 6, 4, P.madera); }
      // objetos sobre el mostrador
      caja(ctx, x + 18, y + 13, 12, 6, '#7a2430'); r(ctx, x + 19, y + 14, 10, 1, '#f1e6c8');   // libro de registro
      caja(ctx, x + 36, y + 14, 8, 5, '#f1e6c8'); r(ctx, x + 37, y + 16, 6, 1, '#b8a88a');      // papeles
      r(ctx, x + 47, y + 13, 3, 4, P.contorno); r(ctx, x + 48, y + 11, 1, 3, '#f4f1e8');         // tintero y pluma
      Pixel.elipse(ctx, x + 98, y + 16, 4, 3, P.contorno); Pixel.elipse(ctx, x + 98, y + 15, 3, 2, P.dorado); // campanilla
      r(ctx, x + 98, y + 11, 1, 2, P.dorado);
    },
    colision: (o, x, y) => [{ x: x, y: y, w: o.w * 16, h: 33 }],
    orden: (o, x, y) => y + 32
  },

  mesa: {
    margen: [10, 4, 4],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 16, y + 15, 15, 3);
      r(ctx, x + 6, y + 6, 3, 9, P.maderaOscura); r(ctx, x + 23, y + 6, 3, 9, P.maderaOscura);
      Pixel.elipse(ctx, x + 16, y + 3, 16, 8, P.contorno);
      Pixel.elipse(ctx, x + 16, y + 3, 15, 7, P.madera);
      Pixel.elipse(ctx, x + 16, y + 2, 14, 5, P.maderaClara);
      // jarras
      caja(ctx, x + 6, y - 3, 5, 6, '#d9c9a0'); r(ctx, x + 7, y - 2, 3, 1, '#ffffff');
      caja(ctx, x + 21, y, 5, 6, '#d9c9a0'); r(ctx, x + 22, y + 1, 3, 1, '#ffffff');
      // vela
      r(ctx, x + 15, y - 4, 3, 6, '#f1e6c8');
    },
    animar(ctx, o, x, y, t) { dibujarLlama(ctx, x + 16, y - 4, 3, t, o.x); },
    colision: (o, x, y) => [{ x: x + 1, y: y - 2, w: 30, h: 14 }],
    luces: (o, x, y) => [{ x: x + 16, y: y - 6, radio: 30, intensidad: 0.6, parpadeo: true }]
  },

  taburete: {
    capa: 'suelo',
    margen: [2, 2, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 6, 2);
      r(ctx, x + 4, y + 9, 2, 5, P.maderaOscura); r(ctx, x + 10, y + 9, 2, 5, P.maderaOscura);
      Pixel.elipse(ctx, x + 8, y + 8, 6, 3, P.contorno);
      Pixel.elipse(ctx, x + 8, y + 8, 5, 2, P.madera);
    },
    colision: () => []
  },

  maceta: {
    margen: [12, 4, 2],
    dibujar(ctx, o, x, y) {
      Pixel.sombra(ctx, x + 8, y + 14, 6, 2);
      caja(ctx, x + 3, y + 5, 10, 9, '#b8643a'); r(ctx, x + 2, y + 4, 12, 3, P.contorno); r(ctx, x + 3, y + 5, 10, 1, '#d47c4a');
      Pixel.elipse(ctx, x + 8, y - 1, 7, 6, P.contorno);
      Pixel.elipse(ctx, x + 8, y - 1, 6, 5, P.hierbaOscura);
      Pixel.elipse(ctx, x + 6, y - 3, 3, 2, P.hierbaClara);
    },
    colision: (o, x, y) => [{ x: x + 2, y: y + 4, w: 12, h: 11 }]
  },

  estanteria: {
    margen: [8, 2, 2],
    dibujar(ctx, o, x, y) {
      caja(ctx, x + 1, y - 6, 14, 38, P.maderaOscura);
      const colores = ['#a33a3a', '#3e6fb0', '#4d8a4a', '#c9922e', '#7c4fa3'];
      for (let balda = 0; balda < 4; balda++) {
        const by = y - 4 + balda * 9;
        r(ctx, x + 2, by + 7, 12, 1, P.madera);
        for (let l = 0; l < 4; l++) r(ctx, x + 3 + l * 3, by + 1 + (l % 2), 2, 6 - (l % 2), colores[(balda + l) % colores.length]);
      }
    },
    colision: (o, x, y) => [{ x: x + 1, y: y, w: 14, h: 32 }]
  },

  salida: {
    capa: 'suelo',
    margen: [12, 2, 2],
    dibujar() {},
    animar(ctx, o, x, y, t) {
      // flecha dorada que indica la salida
      const dy = Math.round(Math.sin(t * 4) * 2);
      const cx = x + o.w * 8;
      ctx.fillStyle = P.contorno;
      ctx.fillRect(cx - 4, y - 7 + dy, 8, 3); ctx.fillRect(cx - 3, y - 4 + dy, 6, 2); ctx.fillRect(cx - 2, y - 2 + dy, 4, 2);
      ctx.fillStyle = P.dorado;
      ctx.fillRect(cx - 3, y - 6 + dy, 6, 1); ctx.fillRect(cx - 2, y - 5 + dy, 4, 2); ctx.fillRect(cx - 1, y - 3 + dy, 2, 1);
    },
    colision: () => []
  }
};

/** Destello de 4 puntas que parpadea sobre objetos interesantes (como en la imagen) */
function destello(ctx, x, y, t, fase) {
  const ciclo = (t * 0.8 + fase) % 2;
  if (ciclo > 0.6) return;
  const s = ciclo < 0.3 ? 2 : 1;
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(x - s, y, s * 2 + 1, 1);
  ctx.fillRect(x, y - s, 1, s * 2 + 1);
  ctx.fillStyle = P.dorado;
  ctx.fillRect(x, y, 1, 1);
}

/* =====================================================================
   Gestión de objetos: preparación, caché y dibujo
   ===================================================================== */
const Objetos = {
  /** Calcula posición en píxeles, colisiones, luces, etc. de un objeto */
  preparar(o, mapa) {
    const tipo = TIPOS_OBJETO[o.tipo];
    if (!tipo) { console.warn('Tipo de objeto desconocido:', o.tipo); return; }
    const T = CONFIG.TILE;
    o.px = o.x * T; o.py = o.y * T;
    o.capa = o.capa || tipo.capa || 'normal';
    o.exterior = mapa.exterior;
    if (tipo.alPreparar) tipo.alPreparar(o);
    const defecto = (o.capa === 'normal') ? [{ x: o.px, y: o.py, w: o.w * T, h: o.h * T }] : [];
    o.solidos = tipo.colision ? tipo.colision(o, o.px, o.py) : defecto;
    o.ordenY = tipo.orden ? tipo.orden(o, o.px, o.py) : o.py + o.h * T;
    o.luces = tipo.luces ? tipo.luces.call(tipo, o, o.px, o.py) : [];
    o.emisores = tipo.emisores ? tipo.emisores(o, o.px, o.py) : [];
    o._tipo = tipo;
    o._cache = null;
    // Objetos apagados (p. ej. la hoguera final de la Torre): invisibles y sin luz hasta encenderse
    if (o.apagado) { o._guardado = { solidos: o.solidos, luces: o.luces, emisores: o.emisores }; o.solidos = []; o.luces = []; o.emisores = []; o.oculto = true; }
  },

  /** Enciende un objeto apagado en el mapa actual */
  encender(o, mapa) {
    if (!o.apagado) return;
    o.apagado = false; o.oculto = false;
    const g = o._guardado || { solidos: [], luces: [], emisores: [] };
    o.solidos = g.solidos; o.luces = g.luces; o.emisores = g.emisores;
    mapa.solidos.push(...o.solidos); mapa.luces.push(...o.luces); mapa.emisores.push(...o.emisores);
  },

  /** Rectángulo que ocupa visualmente (para el resaltado dorado) */
  limitesVisuales(o) {
    const [arriba, lados] = o.margen || o._tipo.margen || [8, 4, 4];
    return { x: o.px - Math.min(lados, 4), y: o.py - Math.min(arriba, 16), w: o.w * 16 + Math.min(lados, 4) * 2, h: o.h * 16 + Math.min(arriba, 16) };
  },

  dibujar(ctx, o, t) {
    const tipo = o._tipo;
    if (!tipo) return;
    const [arriba, lados, abajo] = o.margen || tipo.margen || [8, 4, 4];
    if (!o._cache) {
      const ancho = o.w * 16 + lados * 2, alto = o.h * 16 + arriba + abajo;
      const { canvas, ctx: c } = Util.crearCanvas(ancho, alto);
      tipo.dibujar.call(tipo, c, o, lados, arriba, 0, o.exterior);
      o._cache = canvas;
    }
    ctx.drawImage(o._cache, Math.round(o.px - lados), Math.round(o.py - arriba));
    if (tipo.animar) tipo.animar.call(tipo, ctx, o, o.px, o.py, t);
  }
};
