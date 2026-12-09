/* =====================================================================
   SPRITES DE PERSONAJE
   ---------------------------------------------------------------------
   Dibuja al jugador y a los NPCs a partir de su apariencia (colores,
   peinado), su clase y sus accesorios. Todo es procedural: no hay
   imágenes. Cada sprite mide 20×24 px y se guarda en caché.

   El cuerpo se define con "piezas" [x, y, ancho, alto, color] en un
   sistema local de 16×20 (la cabeza ocupa las filas 1-9). Primero se
   pinta el contorno de todas las piezas y después los rellenos, así el
   personaje queda con un borde exterior limpio de 1 px.
   ===================================================================== */
const Sprites = {
  ANCHO: 20,
  ALTO: 24,
  DESPLAZAMIENTO_X: 2,  // margen para contornos y accesorios
  DESPLAZAMIENTO_Y: 4,  // margen superior para sombreros, moños y pinchos
  cache: new Map(),

  /**
   * Devuelve un canvas de 20×24 con el personaje.
   * @param {object} ap  apariencia {piel, pelo, peinado, ojos, ropa}
   * @param {object} op  {dir, fotograma, clase, accesorios, sentado}
   */
  obtener(ap, op) {
    const clave = [ap.piel, ap.pelo, ap.peinado, ap.ojos, ap.ropa, ap.pantalon, op.dir, op.fotograma | 0,
      op.clase || '', (op.accesorios || []).join('+'), op.sentado ? 1 : 0,
      op.equipo ? [op.equipo.arma, op.equipo.armadura, op.equipo.material].join(',') : ''].join('|');
    let sprite = this.cache.get(clave);
    if (!sprite) {
      const { canvas, ctx } = Util.crearCanvas(this.ANCHO, this.ALTO);
      if (op.dir === 'derecha') {
        // La vista derecha es la izquierda reflejada
        ctx.translate(this.ANCHO, 0);
        ctx.scale(-1, 1);
        this.dibujar(ctx, ap, { ...op, dir: 'izquierda' });
      } else {
        this.dibujar(ctx, ap, op);
      }
      sprite = canvas;
      this.cache.set(clave, sprite);
    }
    return sprite;
  },

  /** Paleta de tonos derivada de la apariencia */
  colores(ap) {
    return {
      piel: ap.piel, pielS: Util.tono(ap.piel, -0.18), rubor: Util.mezclar(ap.piel, '#e8707a', 0.35),
      pelo: ap.pelo, peloS: Util.tono(ap.pelo, -0.3), peloL: Util.tono(ap.pelo, 0.22),
      ropa: ap.ropa, ropaS: Util.tono(ap.ropa, -0.28), ropaL: Util.tono(ap.ropa, 0.18),
      pant: ap.pantalon || APARIENCIA.pantalon, pantS: Util.tono(ap.pantalon || APARIENCIA.pantalon, -0.25),
      botas: '#4a2f22', ojos: ap.ojos, ojosS: Util.tono(ap.ojos, -0.45),
      metal: '#b9bcc8', metalS: '#7d8194', cuero: '#6b4a2f', oro: '#f2c14e'
    };
  },

  /** Aspecto del equipo del jugador: color del arma y de la armadura */
  equipoDe(j) {
    const arma = j.equipo && j.equipo.arma ? Items.base(j.equipo.arma) : null;
    const arm = j.equipo && j.equipo.armadura ? Items.base(j.equipo.armadura) : null;
    return {
      arma: arma ? arma.apariencia : null,
      armadura: arm && arm.apariencia ? arm.apariencia : null,
      material: arm ? arm.material : null
    };
  },

  dibujar(ctx, ap, op) {
    const c = this.colores(ap);
    // El equipo cambia el aspecto: la armadura tiñe el torso y el arma su hoja/orbe
    const eq = op.equipo || {};
    if (eq.armadura) { c.ropa = eq.armadura; c.ropaS = Util.tono(eq.armadura, -0.3); c.ropaL = Util.tono(eq.armadura, 0.2); }
    if (eq.arma) c.arma = eq.arma;
    c.material = eq.material;
    const dir = op.dir || 'abajo';
    const f = op.fotograma | 0;
    const piezas = [];   // piezas con contorno
    const detalles = []; // detalles sin contorno (ojos, boca...)
    const bob = (f === 1 || f === 3) ? -1 : 0; // el cuerpo sube 1px al dar el paso
    const sentado = !!op.sentado;
    const clase = op.clase || '';
    const acc = op.accesorios || [];
    const conTunica = clase === 'mago';

    const P_ = (x, y, w, h, color) => piezas.push([x, y, w, h, color]);
    const D_ = (x, y, w, h, color) => detalles.push([x, y, w, h, color]);

    /* ---------- Piernas ---------- */
    if (!sentado) {
      this.piernas(dir, f, c, P_, conTunica);
    }

    /* ---------- Cuerpo y cabeza ---------- */
    const b = bob;
    if (dir === 'abajo' || dir === 'arriba') {
      P_(4, 10 + b, 8, 5 - b, c.ropa);                        // torso
      const brazoIzq = (f === 1) ? 1 : 0, brazoDer = (f === 3) ? 1 : 0;
      P_(2, 11 + b + brazoIzq, 2, 3, c.ropaS);                // brazos
      P_(12, 11 + b + brazoDer, 2, 3, c.ropaS);
      P_(2, 14 + b + brazoIzq, 2, 1, c.piel);                 // manos
      P_(12, 14 + b + brazoDer, 2, 1, c.piel);
      P_(3, 3 + b, 10, 6, c.piel);                            // cabeza
      P_(4, 9 + b, 8, 1, c.piel);                             // barbilla
    } else { // izquierda
      P_(5, 10 + b, 6, 5 - b, c.ropa);
      P_(3, 3 + b, 10, 6, c.piel);
      P_(4, 9 + b, 7, 1, c.piel);
    }

    /* ---------- Túnica del mago (cubre las piernas) ---------- */
    if (conTunica) {
      if (dir === 'izquierda') P_(4, 10 + b, 8, sentado ? 5 : 8 - b, c.ropa);
      else P_(3, 10 + b, 10, sentado ? 5 : 8 - b, c.ropa);
    }

    /* ---------- Brazo lateral (va delante del torso) ---------- */
    if (dir === 'izquierda') {
      const dx = f === 1 ? -1 : f === 3 ? 1 : 0;
      P_(7 + dx, 11 + b, 2, 3, c.ropaS);
      P_(7 + dx, 14 + b, 2, 1, c.piel);
    }

    /* ---------- Accesorio de clase ---------- */
    this.accesorioClase(clase, dir, b, c, P_, D_, sentado);

    /* ---------- Pelo ---------- */
    const ocultaPelo = acc.includes('casco') || acc.includes('capucha');
    if (!ocultaPelo) this.pelo(ap.peinado, dir, b, c, P_, D_);

    /* ---------- Accesorios de NPC ---------- */
    for (const a of acc) this.accesorio(a, dir, b, c, P_, D_);

    /* ---------- Cara ---------- */
    if (dir === 'abajo') {
      if (!acc.includes('barba')) D_(7, 8 + b, 2, 1, c.pielS);   // boca
      D_(4, 8 + b, 1, 1, c.rubor); D_(11, 8 + b, 1, 1, c.rubor);    // rubor
      D_(5, 6 + b, 1, 1, c.ojosS); D_(5, 7 + b, 1, 1, c.ojos);      // ojos
      D_(10, 6 + b, 1, 1, c.ojosS); D_(10, 7 + b, 1, 1, c.ojos);
    } else if (dir === 'izquierda') {
      D_(4, 6 + b, 1, 1, c.ojosS); D_(4, 7 + b, 1, 1, c.ojos);
      D_(3, 8 + b, 1, 1, c.rubor);
      if (!ocultaPelo) D_(9, 6 + b, 1, 2, c.pielS);                 // oreja
    }
    // Cinturón (no en la túnica)
    if (!conTunica && dir !== 'izquierda') {
      D_(4, 14 + b, 8, 1, '#4a2f22');
      if (dir === 'abajo') D_(7, 14 + b, 2, 1, c.oro);
    } else if (!conTunica) {
      D_(5, 14 + b, 6, 1, '#4a2f22');
    }

    /* ---------- Detalles de la armadura ---------- */
    if (c.material === 'placas' && dir !== 'izquierda') {
      D_(5, 11 + bob, 6, 1, Util.tono(c.ropa, 0.35)); D_(7, 11 + bob, 2, 3, Util.tono(c.ropa, 0.2));
      P_(1, 10 + bob, 3, 2, c.ropaL); P_(12, 10 + bob, 3, 2, c.ropaL);
    } else if (c.material === 'cuero' && dir === 'abajo') {
      D_(5, 10 + bob, 1, 4, '#4a2f22'); D_(10, 10 + bob, 1, 4, '#4a2f22');
    }

    /* ---------- Pintado: contornos, rellenos y detalles ---------- */
    const dy = this.DESPLAZAMIENTO_Y + (sentado ? 3 : 0);
    const dx = this.DESPLAZAMIENTO_X;
    ctx.fillStyle = P.contorno;
    for (const [x, y, w, h] of piezas) ctx.fillRect(x + dx - 1, y + dy - 1, w + 2, h + 2);
    for (const [x, y, w, h, color] of piezas) { ctx.fillStyle = color; ctx.fillRect(x + dx, y + dy, w, h); }
    for (const [x, y, w, h, color] of detalles) { ctx.fillStyle = color; ctx.fillRect(x + dx, y + dy, w, h); }
  },

  /** Piernas con 4 fotogramas de caminar */
  piernas(dir, f, c, P_, conTunica) {
    if (conTunica) {
      // Con túnica solo asoman las botas
      if (dir === 'izquierda') {
        if (f === 1) { P_(4, 18, 3, 1, c.botas); P_(8, 17, 3, 1, c.botas); }
        else if (f === 3) { P_(6, 17, 3, 1, c.botas); P_(8, 18, 3, 1, c.botas); }
        else P_(5, 18, 5, 1, c.botas);
      } else {
        P_(5, f === 1 ? 17 : 18, 2, 1, c.botas);
        P_(9, f === 3 ? 17 : 18, 2, 1, c.botas);
      }
      return;
    }
    if (dir === 'izquierda') {
      if (f === 1) {
        P_(9, 15, 2, 2, c.pantS); P_(9, 17, 3, 1, c.botas);   // pierna trasera levantada
        P_(4, 15, 2, 3, c.pant); P_(3, 18, 3, 1, c.botas);    // pierna delantera
      } else if (f === 3) {
        P_(8, 15, 2, 3, c.pantS); P_(7, 18, 3, 1, c.botas);
        P_(6, 15, 2, 2, c.pant); P_(5, 17, 3, 1, c.botas);
      } else {
        P_(6, 15, 3, 3, c.pant); P_(5, 18, 4, 1, c.botas);
      }
      return;
    }
    // De frente o de espaldas
    const izqArriba = f === 1, derArriba = f === 3;
    P_(5, 15, 2, izqArriba ? 2 : 3, c.pant); P_(5, izqArriba ? 17 : 18, 2, 1, c.botas);
    P_(9, 15, 2, derArriba ? 2 : 3, c.pant); P_(9, derArriba ? 17 : 18, 2, 1, c.botas);
  },

  /** Detalle visual de cada clase */
  accesorioClase(clase, dir, b, c, P_, D_, sentado) {
    if (c.arma) { c.metal = c.arma; c.metalS = Util.tono(c.arma, -0.3); }
    if (clase === 'guerrero') {
      if (dir === 'abajo') {
        P_(13, 5 + b, 1, 4, c.cuero); P_(12, 8 + b, 3, 1, c.oro);     // empuñadura tras el hombro
        P_(1, 10 + b, 3, 2, c.metal); P_(12, 10 + b, 3, 2, c.metal);  // hombreras
        D_(1, 11 + b, 3, 1, c.metalS); D_(12, 11 + b, 3, 1, c.metalS);
      } else if (dir === 'arriba') {
        for (let i = 0; i < 8; i++) P_(4 + i, 16 - i + b, 1, 1, c.metal); // hoja en la espalda
        P_(11, 7 + b, 2, 2, c.cuero); P_(10, 9 + b, 3, 1, c.oro);
        P_(1, 10 + b, 3, 2, c.metal); P_(12, 10 + b, 3, 2, c.metal);
      } else {
        P_(11, 4 + b, 1, 11, c.metal); P_(10, 9 + b, 3, 1, c.oro);    // espada a la espalda
        P_(6, 10 + b, 4, 2, c.metal); D_(6, 11 + b, 4, 1, c.metalS);
      }
    } else if (clase === 'mago') {
      const orbe = c.arma || '#6fd3ef';
      if (dir === 'abajo') {
        P_(14, 7 + b, 1, sentado ? 8 : 12, c.cuero); P_(13, 5 + b, 3, 3, '#7a4fa8'); D_(14, 6 + b, 1, 1, orbe);
        D_(7, 10 + b, 2, 1, orbe); D_(3, 17 + b, 10, 1, c.ropaL);
      } else if (dir === 'arriba') {
        P_(1, 7 + b, 1, sentado ? 8 : 12, c.cuero); P_(0, 5 + b, 3, 3, '#7a4fa8');
        D_(3, 17 + b, 10, 1, c.ropaL);
      } else {
        P_(3, 6 + b, 1, sentado ? 9 : 13, c.cuero); P_(2, 4 + b, 3, 3, '#7a4fa8'); D_(3, 5 + b, 1, 1, orbe);
        D_(4, 17 + b, 8, 1, c.ropaL);
      }
    } else if (clase === 'arquero') {
      this.accesorioArquero(dir, b, c, P_, D_);
    } else if (clase === 'picaro') {
      const bufanda = '#7a2430', bufandaL = '#a8384a';
      if (dir === 'abajo') {
        P_(3, 9 + b, 10, 2, bufanda); P_(10, 11 + b, 2, 3, bufanda); D_(3, 9 + b, 10, 1, bufandaL);
        P_(13, 13 + b, 1, 3, c.metal);
      } else if (dir === 'arriba') {
        P_(3, 9 + b, 10, 2, bufanda); P_(7, 11 + b, 2, 4, bufanda); P_(8, 15 + b, 2, 1, bufanda);
      } else {
        P_(4, 9 + b, 8, 2, bufanda); P_(11, 10 + b, 3, 2, bufanda); P_(13, 11 + b, 2, 1, bufanda);
        D_(4, 9 + b, 8, 1, bufandaL);
        P_(5, 13 + b, 1, 3, c.metal);
      }
    }
  },

  /** Arquero: capa verde sobre los hombros, carcaj a la espalda y arco */
  accesorioArquero(dir, b, c, P_, D_) {
    const capa = '#3f6e30', capaL = '#5a8f40', carcaj = '#6b4423', arco = c.arma || '#c08a52', cuerda = '#e8e2cc';
    if (dir === 'abajo') {
      P_(3, 9 + b, 10, 2, capa); D_(3, 9 + b, 10, 1, capaL);
      P_(14, 5 + b, 1, 10, arco); D_(13, 6 + b, 1, 8, cuerda);
      P_(2, 6 + b, 1, 2, '#f4f1e8');                              // plumas del carcaj asomando
    } else if (dir === 'arriba') {
      P_(9, 6 + b, 3, 8, carcaj); D_(9, 6 + b, 1, 8, Util.tono(carcaj, 0.25));
      P_(9, 4 + b, 1, 2, '#f4f1e8'); P_(11, 4 + b, 1, 2, '#e0484f');
      P_(3, 9 + b, 10, 2, capa); P_(5, 11 + b, 6, 3, capa); D_(5, 13 + b, 6, 1, capaL);
      for (let i = 0; i < 9; i++) P_(2 + i, 15 - i + b, 1, 1, arco);
    } else {
      P_(9, 5 + b, 3, 8, carcaj); P_(9, 3 + b, 1, 2, '#f4f1e8'); P_(11, 3 + b, 1, 2, '#e0484f');
      P_(4, 9 + b, 8, 2, capa); D_(4, 9 + b, 8, 1, capaL);
      P_(2, 5 + b, 1, 11, arco); D_(3, 6 + b, 1, 9, cuerda);
    }
  },

  /** Peinados (id de datos/apariencia.js) */
  pelo(peinado, dir, b, c, P_, D_) {
    const h = c.pelo, H = c.peloS, L = c.peloL;
    const y = b;
    if (dir === 'abajo') {
      if (peinado === 'rapado') {
        P_(3, 2 + y, 10, 2, h); P_(4, 1 + y, 8, 1, h); D_(5, 2 + y, 3, 1, L);
        return;
      }
      // Base común: casquete y flequillo
      P_(3, 1 + y, 10, 4, h); P_(5, 0 + y, 6, 1, h);
      if (peinado === 'melena') { P_(3, 5 + y, 3, 1, h); P_(7, 5 + y, 2, 1, h); P_(10, 5 + y, 3, 1, h); }
      else if (peinado === 'puntas') { P_(3, 5 + y, 1, 2, h); P_(5, 5 + y, 1, 1, h); P_(7, 5 + y, 2, 1, h); P_(10, 5 + y, 1, 1, h); P_(12, 5 + y, 1, 2, h); }
      else { P_(3, 5 + y, 2, 1, h); P_(6, 5 + y, 2, 1, h); P_(9, 5 + y, 1, 1, h); P_(11, 5 + y, 2, 1, h); P_(3, 6 + y, 1, 1, h); P_(12, 6 + y, 1, 1, h); }
      D_(5, 1 + y, 3, 1, L); D_(4, 2 + y, 1, 1, L);
      D_(3, 4 + y, 10, 1, H);
      if (peinado === 'largo') { P_(2, 4 + y, 2, 9, h); P_(12, 4 + y, 2, 9, h); D_(2, 11 + y, 2, 2, H); D_(12, 11 + y, 2, 2, H); }
      if (peinado === 'melena') { P_(2, 4 + y, 2, 6, h); P_(12, 4 + y, 2, 6, h); D_(2, 9 + y, 2, 1, H); D_(12, 9 + y, 2, 1, H); }
      if (peinado === 'coleta') { P_(13, 3 + y, 2, 7, h); D_(13, 3 + y, 2, 1, c.ropa); D_(13, 8 + y, 2, 2, H); }
      if (peinado === 'mono') { P_(6, -2 + y, 4, 3, h); D_(6, 0 + y, 4, 1, c.ropaL); D_(7, -2 + y, 2, 1, L); }
      if (peinado === 'puntas') { P_(3, 0 + y, 2, 1, h); P_(6, -1 + y, 2, 1, h); P_(9, -1 + y, 2, 1, h); P_(12, 0 + y, 2, 2, h); P_(1, 2 + y, 2, 2, h); P_(13, 2 + y, 2, 2, h); }
    } else if (dir === 'arriba') {
      if (peinado === 'rapado') { P_(3, 2 + y, 10, 5, h); P_(4, 1 + y, 8, 1, h); D_(3, 6 + y, 10, 1, H); return; }
      P_(3, 1 + y, 10, 7, h); P_(5, 0 + y, 6, 1, h);
      D_(5, 1 + y, 4, 1, L); D_(3, 7 + y, 10, 1, H);
      if (peinado === 'largo') { P_(2, 4 + y, 12, 10, h); D_(2, 12 + y, 12, 2, H); D_(7, 4 + y, 1, 9, H); }
      if (peinado === 'melena') { P_(2, 4 + y, 12, 6, h); D_(2, 9 + y, 12, 1, H); }
      if (peinado === 'coleta') { P_(7, 7 + y, 2, 7, h); D_(7, 7 + y, 2, 1, c.ropa); D_(7, 12 + y, 2, 2, H); }
      if (peinado === 'mono') { P_(6, -2 + y, 4, 3, h); D_(6, 0 + y, 4, 1, c.ropaL); }
      if (peinado === 'puntas') { P_(3, 0 + y, 2, 1, h); P_(6, -1 + y, 2, 1, h); P_(9, -1 + y, 2, 1, h); P_(12, 0 + y, 2, 2, h); P_(1, 2 + y, 2, 3, h); P_(13, 2 + y, 2, 3, h); P_(4, 8 + y, 2, 1, h); P_(10, 8 + y, 2, 1, h); }
      if (peinado === 'corto') { P_(4, 8 + y, 8, 1, h); }
    } else { // izquierda
      if (peinado === 'rapado') { P_(4, 2 + y, 9, 2, h); P_(9, 4 + y, 4, 3, h); D_(5, 2 + y, 3, 1, L); return; }
      P_(3, 1 + y, 10, 4, h); P_(5, 0 + y, 6, 1, h); P_(9, 4 + y, 4, 5, h);
      P_(3, 5 + y, 2, 1, h);
      D_(5, 1 + y, 3, 1, L); D_(3, 4 + y, 6, 1, H);
      if (peinado === 'largo') { P_(9, 8 + y, 5, 6, h); D_(9, 12 + y, 5, 2, H); }
      if (peinado === 'melena') { P_(9, 8 + y, 5, 2, h); P_(5, 5 + y, 2, 1, h); D_(9, 9 + y, 5, 1, H); }
      if (peinado === 'coleta') { P_(12, 3 + y, 3, 2, h); P_(13, 5 + y, 2, 5, h); D_(12, 3 + y, 1, 2, c.ropa); D_(13, 8 + y, 2, 2, H); }
      if (peinado === 'mono') { P_(10, -2 + y, 4, 3, h); D_(10, 0 + y, 4, 1, c.ropaL); }
      if (peinado === 'puntas') { P_(4, 0 + y, 2, 1, h); P_(7, -1 + y, 2, 1, h); P_(10, -1 + y, 2, 2, h); P_(13, 1 + y, 2, 2, h); P_(13, 4 + y, 1, 3, h); P_(2, 4 + y, 2, 2, h); }
    }
  },

  /** Accesorios de NPCs */
  accesorio(nombre, dir, b, c, P_, D_) {
    const y = b;
    switch (nombre) {
      case 'gafas':
        if (dir === 'abajo') { D_(4, 6 + y, 3, 2, '#cfe6f5'); D_(9, 6 + y, 3, 2, '#cfe6f5'); D_(4, 5 + y, 3, 1, P.contorno); D_(9, 5 + y, 3, 1, P.contorno); D_(7, 6 + y, 2, 1, P.contorno); }
        else if (dir === 'izquierda') { D_(3, 6 + y, 3, 2, '#cfe6f5'); D_(3, 5 + y, 3, 1, P.contorno); D_(6, 6 + y, 3, 1, P.contorno); }
        break;
      case 'barba':
        if (dir === 'abajo') { P_(3, 6 + y, 1, 3, c.pelo); P_(12, 6 + y, 1, 3, c.pelo); P_(4, 8 + y, 8, 2, c.pelo); P_(5, 10 + y, 6, 1, c.pelo); D_(7, 8 + y, 2, 1, c.peloS); }
        else if (dir === 'izquierda') { P_(3, 7 + y, 6, 3, c.pelo); P_(8, 6 + y, 1, 3, c.pelo); D_(3, 8 + y, 1, 1, c.peloS); }
        break;
      case 'gorro': {
        const g = '#b8432f';
        if (dir === 'abajo') { P_(3, 2 + y, 10, 2, g); D_(3, 3 + y, 10, 1, Util.tono(g, -0.25)); }
        else if (dir === 'arriba') { P_(3, 2 + y, 10, 3, g); P_(10, 5 + y, 2, 3, g); }
        else { P_(3, 2 + y, 10, 2, g); P_(12, 4 + y, 2, 3, g); }
        break;
      }
      case 'delantal': {
        const d = '#6b4a2f';
        if (dir === 'abajo') { P_(5, 11 + y, 6, 6, d); D_(5, 11 + y, 6, 1, Util.tono(d, 0.2)); }
        else if (dir === 'izquierda') { P_(4, 11 + y, 3, 6, d); }
        else { D_(5, 11 + y, 1, 3, d); D_(10, 11 + y, 1, 3, d); }
        break;
      }
      case 'sombrero': {
        const s = '#3a2a55', banda = c.oro;
        if (dir === 'izquierda') { P_(0, 2 + y, 15, 2, s); P_(4, -1 + y, 8, 3, s); P_(6, -3 + y, 5, 2, s); P_(10, -4 + y, 3, 1, s); D_(4, 1 + y, 8, 1, banda); }
        else { P_(0, 2 + y, 16, 2, s); P_(4, -1 + y, 8, 3, s); P_(5, -3 + y, 6, 2, s); P_(7, -4 + y, 4, 1, s); P_(10, -5 + y, 2, 1, s); D_(4, 1 + y, 8, 1, banda); }
        break;
      }
      case 'casco':
        if (dir === 'abajo') { P_(2, 1 + y, 12, 5, c.metal); P_(7, -1 + y, 2, 2, '#c0392b'); D_(7, 5 + y, 2, 2, c.metalS); D_(2, 5 + y, 12, 1, c.metalS); D_(4, 2 + y, 2, 1, '#e4e6ee'); }
        else if (dir === 'arriba') { P_(2, 1 + y, 12, 8, c.metal); P_(7, -1 + y, 2, 2, '#c0392b'); D_(2, 8 + y, 12, 1, c.metalS); }
        else { P_(3, 1 + y, 10, 5, c.metal); P_(9, 5 + y, 4, 3, c.metal); P_(7, -1 + y, 2, 2, '#c0392b'); D_(3, 5 + y, 6, 1, c.metalS); }
        break;
      case 'capucha': {
        const k = Util.tono(c.ropa, -0.15);
        if (dir === 'abajo') { P_(2, 0 + y, 12, 5, k); P_(2, 5 + y, 2, 5, k); P_(12, 5 + y, 2, 5, k); D_(4, 4 + y, 8, 1, Util.tono(k, -0.3)); }
        else if (dir === 'arriba') { P_(2, 0 + y, 12, 11, k); D_(7, 2 + y, 1, 8, Util.tono(k, -0.3)); }
        else { P_(3, 0 + y, 10, 5, k); P_(8, 4 + y, 5, 7, k); }
        break;
      }
    }
  },

  /** Dibuja un retrato (busto ampliado) en un canvas, usado en diálogos, HUD y licencia */
  retrato(canvas, ap, op = {}) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sprite = this.obtener(ap, { dir: 'abajo', fotograma: 0, clase: op.clase, accesorios: op.accesorios });
    const escala = Math.floor(canvas.width / 20);
    const margen = Math.floor((canvas.width - 20 * escala) / 2);
    ctx.drawImage(sprite, 0, 0, 20, 20, margen, margen + escala * 2, 20 * escala, 20 * escala);
  }
};
