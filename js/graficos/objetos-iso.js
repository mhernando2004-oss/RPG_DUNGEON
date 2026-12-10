/* =====================================================================
   OBJETOS CON DIBUJO ISOMÉTRICO PROPIO
   ---------------------------------------------------------------------
   Los objetos pequeños (barriles, farolas, carteles...) se ven bien de
   pie. Los grandes se dibujan en volumen:
     - edificio: casa con fachada sur y este, tejado a dos aguas,
       chimenea, ventanas, puerta, cartel y nieve
     - torre: el cilindro de la Torre de los Cien Pisos
     - imagen con 'fachada': el sprite es la cara sur de un volumen
   construir(o, mapa) → { lienzo, dx, dy (respecto a Iso.p(o.px, o.py)),
                         luces, emisores, tope, animar, caja, alto }
   ===================================================================== */

// Decoraciones que van pegadas a la cara de un muro
TIPOS_OBJETO.entradaTorre.isoDecal = { fila: 0 };
TIPOS_OBJETO.escalera.isoDecal = { fila: -1 };

const OBJETOS_ISO = {
  /* ================================ CASAS ================================ */
  edificio: {
    construir(o) {
      const e = estiloEdificio(o.estilo);
      const T = 16, W = o.w * T, D = o.h * T;
      const x0 = o.px, y0 = o.py, x1 = x0 + W, y1 = y0 + D;
      const Hw = o.estilo === 'gremio' ? 40 : o.estilo === 'banco' ? 36 : 32;
      const Hr = Math.round(D * 0.42) + 8;
      const ov = 4;
      const yM = (y0 + y1) / 2;
      // Lienzo: límites en pantalla
      const izq = (x0 - y1) - 10, der = (x1 - y0) + 10;
      const arriba = (x0 + y0) / 2 - (Hw + Hr) - 36, abajo = (x1 + y1) / 2 + 8;
      const ancla = Iso.p(x0, y0);
      const { canvas, ctx } = Util.crearCanvas(Math.ceil(der - izq), Math.ceil(abajo - arriba));
      ctx.imageSmoothingEnabled = false;
      const OX = -izq, OY = -arriba;
      const p3 = (x, y, z) => ({ x: (x - y) + OX, y: (x + y) / 2 - z + OY });
      const poly = (pts, color) => {
        ctx.fillStyle = color; ctx.beginPath();
        pts.forEach((p, i) => i ? ctx.lineTo(Math.round(p.x), Math.round(p.y)) : ctx.moveTo(Math.round(p.x), Math.round(p.y)));
        ctx.closePath(); ctx.fill();
      };
      // Sombra en el suelo (hacia el sureste)
      poly([p3(x0 + 6, y1, 0), p3(x1 + 10, y1, 0), p3(x1 + 10, y0 + 6, 0), p3(x1, y0, 0), p3(x0, y1, 0)], 'rgba(14,12,30,0.28)');

      const puertaX = ((o.puerta ? o.puerta.x : o.puertaDecorativa) - o.x) * T;
      const anchoPuerta = (o.puerta ? o.puerta.w : (o.anchoPuerta || 1)) * T;
      const fachadaS = this.fachada(o, e, W, Hw, { puertaX, anchoPuerta, cartel: o.cartel, principal: true });
      const fachadaE = this.fachada(o, e, D, Hw, { principal: false });
      const tejado = this.texturaTejado(o, e, W + ov * 2, Math.round(Math.hypot((y1 + ov - yM), (y1 + ov - yM) / 2 + Hr + 2)) + 2);

      // 1) Faldón norte (por detrás)
      poly([p3(x0 - ov, yM, Hw + Hr), p3(x1 + ov, yM, Hw + Hr), p3(x1 + ov, y0 - ov, Hw - 2), p3(x0 - ov, y0 - ov, Hw - 2)], Util.tono(e.tejado, -0.35));
      // 2) Fachada este (más oscura)
      const se = p3(x1, y1, Hw);
      ctx.setTransform(1, -0.5, 0, 1, Math.round(se.x), Math.round(se.y));
      ctx.drawImage(fachadaE, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      poly([p3(x1, y1, Hw), p3(x1, y0, Hw), p3(x1, y0, 0), p3(x1, y1, 0)], 'rgba(14,10,28,0.32)');
      // 3) Hastial este (triángulo bajo el tejado)
      poly([p3(x1, y1, Hw), p3(x1, y0, Hw), p3(x1, yM, Hw + Hr)], Util.tono(e.color, -0.38));
      for (let i = 1; i < 4; i++) {
        const t = i / 4, a = p3(x1, y1 + (yM - y1) * t, Hw + Hr * t), b = p3(x1, y0 + (yM - y0) * t, Hw + Hr * t);
        ctx.fillStyle = Util.tono(e.color, -0.48); Iso.lineaPixel(ctx, a, b);
      }
      const vh = p3(x1, yM, Hw + Hr * 0.4);
      Pixel.caja(ctx, Math.round(vh.x) - 4, Math.round(vh.y) - 4, 8, 7, P.maderaOscura);
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(Math.round(vh.x) - 2, Math.round(vh.y) - 2, 4, 3);
      // 4) Fachada sur (la principal, con la puerta)
      const so = p3(x0, y1, Hw);
      ctx.setTransform(1, 0.5, 0, 1, Math.round(so.x), Math.round(so.y));
      ctx.drawImage(fachadaS, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // Arista de la esquina
      ctx.fillStyle = Util.tono(e.color, 0.2);
      for (let z = 0; z < Hw; z++) { const p = p3(x1, y1, z); ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
      // 5) Faldón sur con tejas
      const a0 = p3(x0 - ov, y1 + ov, Hw - 2), cumbre = p3(x0 - ov, yM, Hw + Hr);
      const L = tejado.height - 2;
      ctx.setTransform(1, 0.5, (cumbre.x - a0.x) / L, (cumbre.y - a0.y) / L, Math.round(a0.x), Math.round(a0.y));
      ctx.drawImage(tejado, 0, 0, tejado.width, L + 1, 0, 0, tejado.width, L + 1);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // canto del tejado en el lado este y la cumbrera
      ctx.fillStyle = P.contorno;
      Iso.lineaPixel(ctx, p3(x1 + ov, y1 + ov, Hw - 2), p3(x1 + ov, yM, Hw + Hr));
      Iso.lineaPixel(ctx, p3(x1 + ov, yM, Hw + Hr), p3(x1 + ov, y0 - ov, Hw - 2));
      ctx.fillStyle = CONFIG.ESCARCHA ? P.nieve : Util.tono(e.tejado, 0.25);
      Iso.lineaPixel(ctx, p3(x0 - ov, yM, Hw + Hr + 1), p3(x1 + ov, yM, Hw + Hr + 1));
      ctx.fillStyle = Util.tono(e.tejado, -0.4);
      Iso.lineaPixel(ctx, p3(x0 - ov, y1 + ov, Hw - 3), p3(x1 + ov, y1 + ov, Hw - 3));
      // 6) Chimenea
      let humo = null;
      if (e.chimenea) {
        const cx = x1 - 30, cy = yM + 6, zb = Hw + Hr * 0.7, zt = Hw + Hr + 14;
        this.cajaIso(ctx, p3, cx, cy, 10, 10, zb, zt, P.piedra);
        humo = { x: cx + 5, y: cy + 5, z: zt + 2 };
      }
      // 7) Emblema del gremio sobre la cumbrera
      if (o.estilo === 'gremio') {
        const m = p3(x0 + W / 2, yM, Hw + Hr + 2);
        Pixel.caja(ctx, Math.round(m.x) - 8, Math.round(m.y) - 18, 16, 18, '#2a3456');
        ctx.fillStyle = P.dorado; ctx.fillRect(Math.round(m.x) - 7, Math.round(m.y) - 17, 14, 1);
        for (let i = 0; i < 10; i++) { ctx.fillStyle = '#e4e6ee'; ctx.fillRect(Math.round(m.x) - 5 + i, Math.round(m.y) - 15 + i, 1, 1); ctx.fillRect(Math.round(m.x) + 4 - i, Math.round(m.y) - 15 + i, 1, 1); }
      }

      // Luces (ventanas de noche, la puerta abierta) y humo, en coordenadas del mundo
      const luces = [];
      for (const v of this.ventanas(o, W)) luces.push({ ...Iso.v(x0 + v + 5, y1 + 2, Hw * 0.55), radio: 22, intensidad: 0.75, soloNoche: true });
      if (o.puerta) luces.push({ ...Iso.v(x0 + puertaX + anchoPuerta / 2, y1 + 4, 8), radio: 36, intensidad: 0.9, soloNoche: true });
      const emisores = humo ? [{ tipo: 'humo', ...Iso.v(humo.x, humo.y, humo.z), cada: 0.35 }] : [];
      const t = p3(x0 + puertaX + anchoPuerta / 2, y1, 30);
      return {
        lienzo: canvas, dx: izq - ancla.x, dy: arriba - ancla.y, luces, emisores, alto: Hw + Hr,
        tope: { x: t.x - OX - ancla.x, y: t.y - OY - ancla.y }
      };
    },

    /** Posiciones (u) de las ventanas en la fachada sur */
    ventanas(o, W) {
      const e = estiloEdificio(o.estilo);
      if (e.ventanas >= 4 && W >= 96) return [10, 30, W - 41, W - 21];
      return [10, W - 21];
    },

    /** Caja isométrica sencilla (chimeneas) */
    cajaIso(ctx, p3, x, y, w, d, z0, z1, color) {
      const poly = (pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(Math.round(p.x), Math.round(p.y)) : ctx.moveTo(Math.round(p.x), Math.round(p.y))); ctx.closePath(); ctx.fill(); };
      poly([p3(x, y + d, z0), p3(x + w, y + d, z0), p3(x + w, y + d, z1), p3(x, y + d, z1)], color);
      poly([p3(x + w, y + d, z0), p3(x + w, y, z0), p3(x + w, y, z1), p3(x + w, y + d, z1)], Util.tono(color, -0.3));
      poly([p3(x, y, z1), p3(x + w, y, z1), p3(x + w, y + d, z1), p3(x, y + d, z1)], CONFIG.ESCARCHA ? P.nieve : Util.tono(color, 0.2));
      ctx.fillStyle = P.contorno;
      Iso.lineaPixel(ctx, p3(x, y + d, z1), p3(x + w, y + d, z1));
      ctx.fillStyle = '#1b1416';
      const c = p3(x + w / 2, y + d / 2, z1);
      ctx.fillRect(Math.round(c.x) - 2, Math.round(c.y) - 1, 4, 2);
    },

    /** Textura de una fachada (vista de frente): pared, zócalo, ventanas, puerta, cartel... */
    fachada(o, e, W, H, op) {
      const { canvas, ctx } = Util.crearCanvas(W, H);
      const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
      const pared = Util.tono(e.color, -0.18);
      r(0, 0, W, H, e.color);
      if (e.pared === 'tablas') {
        for (let i = 0; i < W; i += 5) { r(i, 0, 1, H, pared); if (Ruido.h(o.x, i, 1) > 0.6) r(i + 2, 4 + Ruido.h(o.y, i, 2) * (H - 12), 1, 2, pared); }
        r(0, 0, W, 1, Util.tono(e.color, 0.15));
      } else if (e.pared === 'piedra') {
        for (let fila = 0; fila * 6 < H; fila++) {
          r(0, fila * 6 + 5, W, 1, pared);
          for (let c = (fila % 2) * 6; c < W; c += 12) r(c, fila * 6, 1, 5, pared);
          for (let c = (fila % 2) * 6 + 2; c < W; c += 12) if (Ruido.h(c, fila, 3) > 0.7) r(c, fila * 6 + 1, 6, 1, Util.tono(e.color, 0.12));
        }
      } else {
        // yeso con entramado de madera
        for (let i = 0; i < 9; i++) r(4 + Ruido.h(o.x, i, 3) * (W - 10), 4 + Ruido.h(o.y, i, 4) * (H - 12), 2, 1, pared);
        r(0, 0, W, 3, P.maderaOscura);
        if (e.vigas) {
          for (let i = 0; i < W; i += 24) { r(i, 0, 2, H - 4, P.maderaOscura); }
          r(0, Math.round(H * 0.45), W, 2, P.maderaOscura);
        }
      }
      // zócalo de piedra
      r(0, H - 6, W, 6, P.piedra);
      for (let i = 2; i < W; i += 7) r(i, H - 6, 1, 6, P.piedraOscura);
      r(0, H - 6, W, 1, P.piedraClara);
      r(0, H - 1, W, 1, P.contorno);
      // Ventanas
      const ventanas = op.principal ? this.ventanas(o, W) : (W >= 64 ? [W / 2 - 22, W / 2 + 10] : [W / 2 - 5]);
      for (const vx of ventanas) {
        const vy = Math.round(H * 0.28);
        if (e.redonda) {
          Pixel.elipse(ctx, vx + 5, vy + 5, 6, 6, P.contorno);
          Pixel.elipse(ctx, vx + 5, vy + 5, 5, 5, P.maderaOscura);
          Pixel.elipse(ctx, vx + 5, vy + 5, 4, 4, e.cristal);
          r(vx + 3, vy + 2, 2, 2, '#e8fff0');
        } else {
          Pixel.caja(ctx, vx, vy, 11, 12, P.maderaOscura);
          r(vx + 2, vy + 2, 7, 8, e.cristal || '#9fd0ea');
          r(vx + 5, vy + 2, 1, 8, P.maderaOscura);
          r(vx + 2, vy + 5, 7, 1, P.maderaOscura);
          r(vx + 2, vy + 2, 2, 1, '#e6f6ff');
          r(vx - 1, vy + 12, 13, 2, P.madera);
          if (CONFIG.ESCARCHA) r(vx, vy + 11, 11, 1, P.nieve);
        }
      }
      if (!op.principal) return canvas;
      // Puerta
      const px = op.puertaX, pw = op.anchoPuerta, alto = 20, py = H - 5 - alto;
      Pixel.caja(ctx, px + 1, py - 2, pw - 2, alto + 3, P.maderaOscura);
      if (o.puerta) {
        r(px + 3, py, pw - 6, alto + 1, '#3a2416');
        r(px + 5, py + 3, pw - 10, alto - 2, '#b8783a');
        r(px + 7, py + 6, pw - 14, alto - 5, '#f0b860');
        r(px + 3, py, 3, alto + 1, P.madera); r(px + pw - 6, py, 3, alto + 1, P.madera);
      } else {
        r(px + 3, py, pw - 6, alto + 1, P.madera);
        for (let i = px + 5; i < px + pw - 4; i += 3) r(i, py, 1, alto + 1, P.maderaOscura);
        r(px + pw - 7, py + 10, 2, 2, P.dorado);
      }
      r(px, H - 3, pw, 3, P.piedraClara);
      // Columnas (banco)
      if (e.columnas) for (const cx of [px - 7, px + pw + 2]) {
        Pixel.caja(ctx, cx, 6, 5, H - 11, '#e9e6dd');
        r(cx + 1, 7, 1, H - 13, '#ffffff');
        r(cx - 1, 5, 7, 2, '#cfcabd');
      }
      // Toldo (tienda)
      if (e.toldo) {
        const tx = px - 6, tw = pw + 12, ty = py - 7;
        r(tx - 1, ty - 1, tw + 2, 6, P.contorno);
        for (let i = 0; i < tw; i += 4) { r(tx + i, ty, 2, 5, '#c94b3b'); r(tx + i + 2, ty, 2, 5, '#f3ead6'); }
      }
      // Estandartes (gremio)
      if (o.estilo === 'gremio') for (const bx of [px - 10, px + pw + 3]) {
        Pixel.caja(ctx, bx, 5, 7, 20, '#a33a3a');
        r(bx + 1, 5, 5, 1, P.dorado);
        r(bx + 3, 11, 1, 5, P.dorado); r(bx + 2, 12, 3, 1, P.dorado);
      }
      // Cartel sobre la puerta
      if (op.cartel) {
        const tw = Pixel.anchoTexto(op.cartel) + 8;
        const cx = Math.round(Util.limitar(px + pw / 2 - tw / 2, 1, W - tw - 1)), cy = Math.max(1, py - (e.toldo ? 18 : 13));
        Pixel.caja(ctx, cx, cy, tw, 10, '#3a2618');
        r(cx + 1, cy + 1, tw - 2, 1, '#5c3e26');
        Pixel.texto(ctx, op.cartel, cx + 4, cy + 3, e.cartel);
        if (CONFIG.ESCARCHA) r(cx + 1, cy - 1, tw - 2, 1, P.nieve);
      }
      return canvas;
    },

    /** Tejas del faldón sur (u = a lo largo de la casa, v = de alero a cumbrera) */
    texturaTejado(o, e, W, L) {
      const { canvas, ctx } = Util.crearCanvas(W, L + 2);
      const osc = Util.tono(e.tejado, -0.25), cla = Util.tono(e.tejado, 0.16);
      ctx.fillStyle = e.tejado; ctx.fillRect(0, 0, W, L + 2);
      for (let fila = 0, v = 2; v < L; v += 4, fila++) {
        ctx.fillStyle = osc; ctx.fillRect(0, v, W, 1);
        for (let u = (fila % 2) * 3; u < W; u += 6) { ctx.fillStyle = osc; ctx.fillRect(u, v - 3, 1, 3); ctx.fillStyle = cla; ctx.fillRect(u + 1, v - 3, 2, 1); }
      }
      ctx.fillStyle = P.contorno; ctx.fillRect(0, 0, W, 1);
      if (CONFIG.ESCARCHA) {
        // nieve: capa gruesa arriba (cumbrera) y goterones en el alero
        for (let u = 0; u < W; u++) {
          const a = Math.round(L * 0.35 + Ruido.h(o.x * 7 + u, o.y, 9) * 5 + Math.sin(u * 0.4) * 2);
          ctx.fillStyle = P.nieve; ctx.fillRect(u, L - a, 1, a + 2);
          ctx.fillStyle = P.nieveSombra; ctx.fillRect(u, L - a, 1, 1);
          const b = 1 + Math.round(Ruido.h(u, o.x, 10) * 2) + (u % 9 === 0 ? 2 : 0);
          ctx.fillStyle = P.nieve; ctx.fillRect(u, 1, 1, b);
        }
      }
      return canvas;
    }
  },

  /* ============================ LA TORRE ============================ */
  torre: {
    construir(o) {
      const cx = o.px + o.w * 8, cy = o.py + o.h * 8;
      const R = 42, ALTO = 230;
      const rx = Math.round(R * 1.41), ry = Math.round(R * 0.71);
      const W = rx * 2 + 24, H = ALTO + ry * 2 + 30;
      const { canvas, ctx } = Util.crearCanvas(W, H);
      const mx = W / 2, base = H - ry - 6;
      // Cuerpo: columna a columna, con luz desde la izquierda
      for (let i = -rx; i <= rx; i++) {
        const t = i / rx, ang = Math.asin(Util.limitar(t, -1, 1));
        const luz = Math.cos(ang + 0.6);
        const col = luz > 0.8 ? '#6a6780' : luz > 0.5 ? '#5a576e' : luz > 0.15 ? '#4a4759' : '#36344a';
        const yb = base + Math.round(ry * Math.sqrt(Math.max(0, 1 - t * t)));
        ctx.fillStyle = col; ctx.fillRect(mx + i, yb - ALTO, 1, ALTO);
        // juntas de los bloques (siguen la curva del cilindro)
        for (let f = 0; f * 9 < ALTO; f++) {
          const y = yb - f * 9;
          ctx.fillStyle = 'rgba(15,12,25,0.4)'; ctx.fillRect(mx + i, y, 1, 1);
          const off = (f % 2) * 7;
          if (((Math.round((ang + 1.6) * 24) + off) % 14) === 0) { ctx.fillRect(mx + i, y - 8, 1, 8); }
        }
      }
      ctx.fillStyle = P.contorno; ctx.fillRect(mx - rx - 1, base - ALTO, 1, ALTO + ry); ctx.fillRect(mx + rx + 1, base - ALTO, 1, ALTO + ry);
      // Cornisas
      for (const h of [60, 140, ALTO - 4]) {
        for (let i = -rx - 4; i <= rx + 4; i++) {
          const t = i / (rx + 4), y = base - h + Math.round((ry + 2) * Math.sqrt(Math.max(0, 1 - t * t)));
          ctx.fillStyle = P.contorno; ctx.fillRect(mx + i, y - 1, 1, 6);
          ctx.fillStyle = t < 0.2 ? '#8c89a3' : '#6a6780'; ctx.fillRect(mx + i, y, 1, 4);
          if (CONFIG.ESCARCHA) { ctx.fillStyle = P.nieve; ctx.fillRect(mx + i, y - 1, 1, 2); }
        }
      }
      // Almenas
      const topY = base - ALTO;
      Pixel.elipse(ctx, mx, topY, rx + 3, ry + 2, '#2c2a38');
      Pixel.elipse(ctx, mx, topY, rx, ry, '#1c1a26');
      for (let a = 0; a < 12; a++) {
        const ang = Math.PI * (a / 12) + 0.1;
        const x = mx + Math.cos(ang) * rx, y = topY + Math.sin(ang) * ry;
        Pixel.caja(ctx, Math.round(x) - 3, Math.round(y) - 7, 7, 8, '#5a576e');
      }
      // Ventanas con brillo violeta y estandartes
      const ventanas = [[-0.45, 92], [0.3, 92], [-0.1, 170], [0.5, 175], [-0.6, 190]];
      for (const [t, h] of ventanas) {
        const x = Math.round(mx + t * rx), y = Math.round(base - h + ry * Math.sqrt(1 - t * t));
        Pixel.caja(ctx, x - 4, y - 7, 8, 15, P.contorno);
        ctx.fillStyle = '#120f22'; ctx.fillRect(x - 3, y - 5, 6, 12);
        ctx.fillStyle = '#7d5cff'; ctx.fillRect(x - 1, y - 1, 2, 5);
      }
      for (const t of [-0.75, 0.72]) {
        const x = Math.round(mx + t * rx), y = Math.round(base - 120 + ry * Math.sqrt(1 - t * t));
        Pixel.caja(ctx, x - 4, y, 8, 34, '#6b2a3a');
        ctx.fillStyle = P.dorado; ctx.fillRect(x - 1, y + 10, 2, 10); ctx.fillRect(x - 3, y + 1, 6, 1);
      }
      const ancla = Iso.p(o.px, o.py), c = Iso.p(cx, cy);
      return {
        lienzo: canvas, dx: Math.round(c.x - mx - ancla.x), dy: Math.round(c.y - base - ancla.y), alto: 200, fade: false,
        luces: ventanas.map(([t, h]) => ({ ...Iso.v(cx + t * R, cy + R * 0.5, h), radio: 18, intensidad: 0.6, color: '#8f6bff' }))
      };
    }
  },

  /* ===================== Sprites del atlas como fachada ===================== */
  imagen: {
    construir(o) {
      if (!o.fachada || !Atlas.existe(o.sprite)) return null;
      const s = Atlas.lienzo(o.sprite);
      const x0 = o.px, y0 = o.py, x1 = x0 + o.w * 16, y1 = y0 + o.h * 16;
      const H = s.height, Hs = Math.round(H * 0.62);       // alto de los muros laterales
      const izq = (x0 - y1) - 4, der = (x1 - y0) + 4, arriba = (x0 + y1) / 2 - H - 8, abajo = (x1 + y1) / 2 + 4;
      const { canvas, ctx } = Util.crearCanvas(Math.ceil(der - izq), Math.ceil(abajo - arriba));
      ctx.imageSmoothingEnabled = false;
      const OX = -izq, OY = -arriba;
      const p3 = (x, y, z) => ({ x: (x - y) + OX, y: (x + y) / 2 - z + OY });
      // Lateral este (piedra lisa) y tejado plano detrás
      const se = p3(x1, y1, Hs);
      ctx.fillStyle = '#4a4c60';
      ctx.beginPath(); const a = p3(x1, y1, 0), b = p3(x1, y0, 0), c = p3(x1, y0, Hs);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(se.x, se.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a3c4e';
      for (let z = 6; z < Hs; z += 8) Iso.lineaPixel(ctx, p3(x1, y1, z), p3(x1, y0, z));
      const t0 = p3(x0 + 8, y0, Hs), t1 = p3(x1, y0, Hs), t2 = p3(x1, y1, Hs), t3 = p3(x0 + 8, y1, Hs);
      ctx.fillStyle = '#2c2e3c'; ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y); ctx.closePath(); ctx.fill();
      // Fachada: el sprite inclinado sobre la cara sur, centrado
      const so = p3(x0 + (o.w * 16 - s.width) / 2, y1, H);
      ctx.setTransform(1, 0.5, 0, 1, Math.round(so.x), Math.round(so.y));
      ctx.drawImage(s, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const ancla = Iso.p(o.px, o.py);
      const tp = p3(x0 + o.w * 8, y1, 70);
      return { lienzo: canvas, dx: izq - ancla.x, dy: arriba - ancla.y, alto: H, tope: { x: tp.x - OX - ancla.x, y: tp.y - OY - ancla.y } };
    }
  }
};

/* ------------------------- Triportal (estilo Lost Ark) ------------------------- */
TIPOS_OBJETO.triportal = {
  margen: [30, 8, 4],
  dibujar() {},
  colision: () => [],
  luces: (o, x, y) => [{ x: x + 8 - 10, y: y + 8 - 10, radio: 46, color: '#6fb2ff', intensidad: 0.9 }]
};
OBJETOS_ISO.triportal = {
  construir(o) {
    return {
      lienzo: null, dx: -16, dy: -40, alto: 30, fade: false,
      caja: { minX: o.px + 4, minY: o.py + 4, maxX: o.px + 12, maxY: o.py + 12 },
      tope: { x: 0, y: -34 },
      animar(ctx, ax, ay, t, ob) {
        const activo = Triportales.activo(ob.tp);
        const cx = Math.round(ax), cy = Math.round(ay + 8);
        // círculo rúnico en el suelo
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 16);
        g.addColorStop(0, activo ? 'rgba(90,169,255,0.45)' : 'rgba(120,130,150,0.2)'); g.addColorStop(1, 'rgba(90,169,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = activo ? 'rgba(150,205,255,0.9)' : 'rgba(150,160,180,0.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(cx + 0.5, cy + 0.5, 12, 6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = activo ? '#dff0ff' : '#9aa3b4';
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + t * (activo ? 0.8 : 0); ctx.fillRect(Math.round(cx + Math.cos(a) * 12), Math.round(cy + Math.sin(a) * 6), 1, 1); }
        // pedestal de piedra
        ctx.fillStyle = '#1a1c24'; ctx.fillRect(cx - 5, cy - 4, 10, 5);
        ctx.fillStyle = '#5a6070'; ctx.fillRect(cx - 4, cy - 4, 8, 2);
        ctx.fillStyle = '#3a3f4b'; ctx.fillRect(cx - 4, cy - 2, 8, 2);
        // cristal flotante
        const fy = cy - 20 + Math.round(Math.sin(t * 2.2) * 2);
        const sombra = 3 - Math.sin(t * 2.2);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(cx - Math.round(sombra), cy - 5, Math.round(sombra) * 2, 1);
        ctx.fillStyle = '#0a1830';
        ctx.beginPath(); ctx.moveTo(cx, fy - 10); ctx.lineTo(cx + 6, fy); ctx.lineTo(cx, fy + 10); ctx.lineTo(cx - 6, fy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = activo ? '#3f8ef0' : '#6a7386';
        ctx.beginPath(); ctx.moveTo(cx, fy - 9); ctx.lineTo(cx + 5, fy); ctx.lineTo(cx, fy + 9); ctx.lineTo(cx - 5, fy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = activo ? '#bfe2ff' : '#aab2c2';
        ctx.beginPath(); ctx.moveTo(cx, fy - 9); ctx.lineTo(cx - 5, fy); ctx.lineTo(cx, fy + 1); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, fy - 5, 1, 3);
        if (activo && Math.floor(t * 2) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 3, fy - 8, 1, 1); }
      }
    };
  }
};
