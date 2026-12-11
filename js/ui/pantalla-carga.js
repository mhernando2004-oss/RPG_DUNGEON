/* =====================================================================
   PANTALLA DE CARGA
   Ilustración pixel art «Ceniza y Alba» (dibujada por código, animada),
   título, barra de progreso con "Cargando..." y la versión en la
   esquina. Mientras se ve, se preparan de verdad los recursos del juego
   (fuentes, iconos, sprites y mapas) paso a paso.
   ===================================================================== */
const PantallaCarga = {
  el: null, canvas: null, ctx: null,
  ANCHO: 384, ALTO: 216,           // resolución de la ilustración (se escala sin suavizado)
  progreso: 0, mostrado: 0,
  t: 0, activo: false,
  estrellas: [], brasas: [], pajaros: [],
  fondo: null,                     // capa estática prerenderizada

  CONSEJOS: [
    'Los 20 pisos de la Torre son el TUTORIAL. Al final, una hoguera abre el mapa del mundo.',
    'Si sale una versión nueva mientras juegas, aparecerá un aviso arriba para actualizar sin perder la partida.',
    'En el inventario puedes arrastrar los objetos: a otra casilla, a tu equipo para ponértelos o fuera para tirarlos.',
    'Cuando un monstruo brilla en rojo, va a atacar: esquiva con Shift en el último momento.',
    'Mantén pulsado el botón de ataque para encadenar golpes sin parar.',
    'Las habilidades se aprenden con Kael, el entrenador del Claro.',
    'Los cofres de la Torre no siempre son cofres...',
    'El equipo raro, épico y legendario brilla en el suelo con un haz de luz.',
    'Q bebe una poción de vida y R una de maná, incluso en mitad del combate.',
    'Brann, el herrero, puede forjar equipo con los materiales de los monstruos.',
    'Desde el piso 10 vigila el Caballero sin Rostro. Nadie ha vuelto para contarlo.',
    'Lleva una técnica a nivel 3 y despertará: cada una gana un efecto nuevo.',
    'En el inventario, doble clic equipa o usa un objeto. La flecha verde marca lo que te mejora.',
    'El buzón del Claro recibe cartas sin remite. Léelas: alguien te está guiando.',
    'Garrick no habla del piso 2. Quizá algún día te lo cuente.'
  ],

  mostrar() {
    this.el = document.getElementById('pantalla-carga');
    this.canvas = document.getElementById('carga-lienzo');
    this.canvas.width = this.ANCHO; this.canvas.height = this.ALTO;
    this.ctx = this.canvas.getContext('2d');
    document.getElementById('carga-version').textContent = 'v' + CONFIG.VERSION_JUEGO;
    document.getElementById('carga-consejo').textContent = 'Consejo: ' + Util.elegir(this.CONSEJOS);
    this.pintarNovedades();
    this.crearCielo();
    this.activo = true;
    let ultimo = performance.now();
    const bucle = (ahora) => {
      if (!this.activo) return;
      const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora;
      this.t += dt;
      // La barra avanza suave hacia el progreso real
      this.mostrado += (this.progreso - this.mostrado) * Math.min(1, dt * 8);
      document.getElementById('carga-relleno').style.width = (this.mostrado * 100).toFixed(1) + '%';
      document.getElementById('carga-porcentaje').textContent = Math.round(this.mostrado * 100) + '%';
      this.dibujar(dt);
      requestAnimationFrame(bucle);
    };
    requestAnimationFrame(bucle);
  },

  /**
   * Ejecuta los pasos de carga uno a uno, actualizando la barra.
   * @param {Array<[string, Function]>} pasos [texto, función (puede ser async)]
   */
  async cargar(pasos) {
    const inicio = performance.now();
    for (let i = 0; i < pasos.length; i++) {
      const [texto, fn] = pasos[i];
      document.getElementById('carga-paso').textContent = texto;
      await new Promise(r => requestAnimationFrame(() => r()));   // deja pintar la barra
      await fn();
      this.progreso = (i + 1) / pasos.length;
    }
    // Tiempo mínimo para que la ilustración se llegue a ver
    const resto = 1700 - (performance.now() - inicio);
    if (resto > 0) await Util.esperar(resto);
    this.progreso = 1;
    document.getElementById('carga-paso').textContent = '¡Listo!';
    await Util.esperar(350);
    // Si el juego se ha actualizado desde la última vez, se espera a que el jugador lea las novedades
    if (typeof Actualizaciones !== 'undefined') {
      if (Actualizaciones.recienActualizado()) await this.esperarContinuar();
      Actualizaciones.marcarVista();
    }
  },

  /** «Pulsa cualquier tecla para continuar» (o sigue solo a los 30 s) */
  esperarContinuar() {
    const paso = document.getElementById('carga-paso');
    paso.textContent = Util.esTactil() ? 'Toca la pantalla para continuar' : 'Pulsa cualquier tecla o haz clic para continuar';
    paso.classList.add('continuar');
    return new Promise(ok => {
      const fin = () => {
        window.removeEventListener('keydown', fin, true); window.removeEventListener('pointerdown', fin, true);
        clearTimeout(tope); paso.classList.remove('continuar'); ok();
      };
      const tope = setTimeout(fin, 30000);
      setTimeout(() => { window.addEventListener('keydown', fin, true); window.addEventListener('pointerdown', fin, true); }, 150);
    });
  },

  /** Panel de novedades abajo a la izquierda: lo que ha cambiado desde la última versión jugada */
  pintarNovedades() {
    const caja = document.getElementById('carga-novedades');
    const em = document.querySelector('.carga-version em');
    if (!caja || typeof Actualizaciones === 'undefined') return;
    const nuevo = Actualizaciones.recienActualizado();
    const lista = Actualizaciones.pendientes();
    if (em) em.style.display = nuevo ? '' : 'none';
    if (!lista.length) { caja.classList.add('oculto'); return; }
    const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const cambios = [];
    for (const n of lista) for (const c of n.cambios) cambios.push(c);
    const MAX = 3, vis = cambios.slice(0, MAX), resto = cambios.length - vis.length;
    const vista = Actualizaciones.versionVista();
    const subtitulo = lista.length > 1
      ? (vista ? lista.length + ' versiones nuevas desde la v' + esc(vista) : 'Lo último que ha cambiado')
      : '«' + esc(lista[0].titulo) + '» · ' + esc(lista[0].fecha);
    caja.innerHTML = `
      <div class="cn-cab">${nuevo ? '<em>¡NUEVO!</em>' : ''}<span>${nuevo ? 'Actualizado a la' : 'Novedades de la'} <b>v${esc(CONFIG.VERSION_JUEGO)}</b></span></div>
      <div class="cn-titulo">${subtitulo}</div>
      <ul>${vis.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
      ${resto > 0 ? `<div class="cn-mas">y ${resto} cambio${resto > 1 ? 's' : ''} más</div>` : ''}`;
    caja.classList.toggle('es-nuevo', nuevo);
    caja.classList.remove('oculto');
  },

  async ocultar() {
    this.el.classList.add('saliendo');
    await Util.esperar(650);
    this.el.classList.add('oculto');
    this.activo = false;
  },

  /* ------------------------------ Ilustración ------------------------------
     «Ceniza y Alba»: amanece sobre Valdoria. Desde un acantilado, junto a
     una hoguera, un aventurero mira el sol que sale sobre el mar; al fondo
     las montañas, la lejana Torre y las luces de Villa Aurora. Las capas
     quietas se pintan una vez; el sol, las nubes, el mar, el fuego, las
     brasas, los pájaros y la capa se animan. */
  crearCielo() {
    const rnd = this.semilla(7);
    for (let i = 0; i < 40; i++) this.estrellas.push({ x: rnd() * this.ANCHO, y: rnd() * 46, f: rnd() * 6 });
    this.brasas = [];
    for (let i = 0; i < 70; i++) this.brasas.push(this.nuevaBrasa(true));
    this.pajaros = [];
    for (let i = 0; i < 6; i++) this.pajaros.push({ x: rnd() * this.ANCHO, y: 30 + rnd() * 40, v: 6 + rnd() * 6, f: rnd() * 6, e: rnd() < 0.5 ? 1 : 2 });
    this.fondo = this.prerenderizarFondo();
    this.medio = this.prerenderizarMedio();
    this.frente = this.prerenderizarFrente();
  },

  FUEGO: { x: 122, y: 156 },
  SOL: { x: 262, y: 118 },
  HORIZONTE: 126,

  nuevaBrasa(inicial) {
    const f = this.FUEGO;
    // la mitad salen de la hoguera; el resto es ceniza que flota por toda la escena
    const deHoguera = Math.random() < 0.55;
    return {
      x: deHoguera ? f.x + (Math.random() - 0.5) * 8 : Math.random() * this.ANCHO,
      y: deHoguera ? f.y - 4 - (inicial ? Math.random() * 120 : 0) : (inicial ? Math.random() * this.ALTO : this.ALTO + 4),
      vx: 4 + Math.random() * 10, vy: -(10 + Math.random() * 18), vida: 0, max: 3 + Math.random() * 4,
      f: Math.random() * 6, brasa: deHoguera || Math.random() < 0.3
    };
  },

  /** Cielo del alba, sol con halo, montañas lejanas y la Torre en el horizonte */
  prerenderizarFondo() {
    const W = this.ANCHO, H = this.ALTO, HZ = this.HORIZONTE;
    const { canvas, ctx } = Util.crearCanvas(W, H);
    const bandas = ['#120d2a', '#1a1236', '#241640', '#311a4a', '#43204f', '#582754', '#702f55', '#8a3a52', '#a6484c', '#c05a45', '#d6703f', '#e48a42', '#eea54c', '#f4bd5a', '#f8d071'];
    const alto = HZ / bandas.length;
    bandas.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, Math.floor(i * alto), W, Math.ceil(alto) + 1); });
    for (let i = 1; i < bandas.length; i++) {
      ctx.fillStyle = bandas[i];
      const y = Math.floor(i * alto) - 2;
      for (let x = (i % 2); x < W; x += 2) ctx.fillRect(x, y + (x % 4 === 0 ? 0 : 1), 1, 1);
    }
    // Resplandor del sol en el cielo
    const S = this.SOL;
    for (const [r, a] of [[120, 0.08], [80, 0.1], [52, 0.14], [34, 0.2]]) { ctx.fillStyle = `rgba(255,214,140,${a})`; this.circulo(ctx, S.x, S.y, r); }
    // Sol (medio asomado sobre el mar)
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, HZ); ctx.clip();
    ctx.fillStyle = '#ffd27a'; this.circulo(ctx, S.x, S.y, 17);
    ctx.fillStyle = '#ffeab0'; this.circulo(ctx, S.x, S.y, 14);
    ctx.fillStyle = '#fff8e0'; this.circulo(ctx, S.x - 2, S.y - 2, 9);
    ctx.restore();
    // Montañas lejanas (lado izquierdo) con borde iluminado por el sol
    this.montanasAlba(ctx, 0, 212, 112, 30, '#5a2f5e', '#e0906a', 11);
    this.montanasAlba(ctx, 0, 186, 124, 22, '#432350', '#c8704e', 23);
    // La Torre de los Cien Pisos, diminuta en la lejanía
    const tx = 54, tb = 96;
    for (let y = 0; y < 44; y++) {
      const w = Math.max(3, Math.round(9 - y / 7));
      ctx.fillStyle = '#2e1a3c'; ctx.fillRect(tx - (w >> 1), tb - y, w, 1);
      ctx.fillStyle = '#c8704e'; ctx.fillRect(tx - (w >> 1) + w - 1, tb - y, 1, 1);    // borde iluminado
      if (y % 9 === 4) { ctx.fillStyle = '#24132e'; ctx.fillRect(tx - (w >> 1) - 1, tb - y, w + 2, 1); }   // cornisas
    }
    ctx.fillStyle = '#ffcf7a'; ctx.fillRect(tx, tb - 30, 1, 1); ctx.fillRect(tx, tb - 16, 1, 1);
    ctx.fillStyle = '#2e1a3c'; ctx.fillRect(tx - 2, tb - 46, 5, 2);
    ctx.fillStyle = '#b48cff'; ctx.fillRect(tx, tb - 50, 1, 3); ctx.fillStyle = 'rgba(180,140,255,0.35)'; this.circulo(ctx, tx + 0.5, tb - 49, 3);
    // Mar con degradado hacia la costa (las montañas quedan en la otra orilla)
    const mar = ['#e09a5a', '#c47a52', '#a0604e', '#7a4a4c', '#5a3848', '#432c42', '#33223a'];
    mar.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, HZ + i * 7, W, 7); });
    ctx.fillStyle = '#fff0c0'; ctx.fillRect(0, HZ, W, 1);
    return canvas;
  },

  montanasAlba(ctx, x0, x1, base, altura, color, luz, semilla) {
    const rnd = this.semilla(semilla);
    let y = base - altura * 0.4, dir = -1, prev = y;
    for (let x = x0; x <= x1; x++) {
      y += dir * (0.3 + rnd() * 0.9);
      if (y < base - altura || rnd() < 0.04) dir = 1;
      if (y > base - 3 || rnd() < 0.04) dir = -1;
      // las montañas bajan hacia el mar al final
      const caida = x > x1 - 60 ? Math.pow((x - (x1 - 60)) / 60, 2) * 50 : 0;
      const yy = Math.round(Math.min(this.ALTO, y + caida));
      ctx.fillStyle = color; ctx.fillRect(x, yy, 1, this.ALTO - yy);
      // las laderas que miran al sol (derecha) se iluminan
      if (yy > prev) { ctx.fillStyle = luz; ctx.fillRect(x, yy, 1, 2); }
      else if (yy < base - altura * 0.7) { ctx.fillStyle = '#f2d6c0'; ctx.fillRect(x, yy, 1, 1); }
      prev = yy;
    }
  },

  /** Colinas, la costa y Villa Aurora con sus luces */
  prerenderizarMedio() {
    const W = this.ANCHO, H = this.ALTO;
    const { canvas, ctx } = Util.crearCanvas(W, H);
    // Colinas
    const colina = (base, amp, frec, fase, color, borde) => {
      for (let x = 0; x < W; x++) {
        const y = Math.round(base + Math.sin(x * frec + fase) * amp + Math.sin(x * frec * 2.7 + fase) * amp * 0.3);
        ctx.fillStyle = color; ctx.fillRect(x, y, 1, H - y);
        ctx.fillStyle = borde; ctx.fillRect(x, y, 1, 1);
      }
    };
    colina(148, 4, 0.03, 1.2, '#3a2442', '#b4604c');
    colina(158, 5, 0.022, 3.1, '#2a1a34', '#8a4a44');
    // Villa Aurora sobre la colina (derecha)
    const casa = (x, y, w, h, techo) => {
      ctx.fillStyle = '#1d1226'; ctx.fillRect(x, y - h, w, h);
      ctx.fillStyle = techo; for (let i = 0; i < Math.ceil(w / 2) + 1; i++) ctx.fillRect(x - 1 + i, y - h - i, w + 2 - i * 2, 1);
      ctx.fillStyle = '#ffcf7a'; ctx.fillRect(x + 2, y - h + 3, 1, 2); if (w > 7) ctx.fillRect(x + w - 3, y - h + 3, 1, 2);
    };
    for (const [x, y, w, h] of [[286, 150, 8, 6], [297, 148, 10, 7], [310, 150, 7, 5], [342, 149, 9, 6], [354, 151, 7, 5]]) casa(x, y, w, h, '#3a1e30');
    // templo con cúpula
    ctx.fillStyle = '#1d1226'; ctx.fillRect(320, 138, 16, 12); ctx.fillRect(323, 133, 10, 5);
    ctx.fillStyle = '#2a1830'; this.circulo(ctx, 328, 133, 5);
    ctx.fillStyle = '#e8b070'; ctx.fillRect(327, 125, 2, 4); ctx.fillRect(326, 126, 4, 1);
    ctx.fillStyle = '#ffcf7a'; ctx.fillRect(325, 142, 2, 3); ctx.fillRect(330, 142, 2, 3);
    // árboles sueltos en las colinas
    for (const [x, b] of [[260, 152], [272, 150], [372, 152], [236, 156]]) {
      ctx.fillStyle = '#1a1024'; this.circulo(ctx, x, b - 5, 4); ctx.fillRect(x, b - 2, 1, 3);
      ctx.fillStyle = '#7a3e3c'; ctx.fillRect(x + 2, b - 8, 2, 1);
    }
    return canvas;
  },

  /** Acantilado, hoguera, el aventurero y la hierba del primer plano */
  prerenderizarFrente() {
    const W = this.ANCHO, H = this.ALTO;
    const { canvas, ctx } = Util.crearCanvas(W, H);
    // Acantilado (izquierda) con borde iluminado
    const perfil = (x) => x < 186 ? 152 + Math.round(Math.sin(x * 0.05) * 3 + Math.sin(x * 0.17) * 1.5) : 152 + (x - 186) * 1.6;
    for (let x = 0; x < W; x++) {
      const y = Math.round(perfil(x));
      if (y >= H) continue;
      ctx.fillStyle = '#140c18'; ctx.fillRect(x, y, 1, H - y);
      ctx.fillStyle = x < 186 ? '#5a2e36' : '#3a1e2a'; ctx.fillRect(x, y, 1, 2);
      if (x % 3 === 0 && x < 186) { ctx.fillStyle = '#24162a'; ctx.fillRect(x, y - 1 - (x % 7 === 0 ? 2 : 0), 1, 2 + (x % 7 === 0 ? 2 : 0)); }
    }
    // grietas y piedras
    ctx.fillStyle = '#21142a';
    for (const [x, y, w] of [[20, 170, 18], [60, 180, 26], [140, 176, 20], [100, 190, 14], [170, 166, 10], [40, 200, 30], [120, 204, 22]]) ctx.fillRect(x, y, w, 1);
    // Piedras de la hoguera y troncos
    const F = this.FUEGO;
    ctx.fillStyle = '#0c0810'; ctx.fillRect(F.x - 10, F.y - 2, 21, 5);
    for (let a = 0; a < 7; a++) { const x = F.x - 9 + a * 3; ctx.fillStyle = a % 2 ? '#3a2a34' : '#4a3640'; ctx.fillRect(x, F.y - 2 + (a % 2), 3, 3); }
    ctx.fillStyle = '#2a1608'; ctx.fillRect(F.x - 6, F.y - 4, 12, 2); ctx.fillRect(F.x - 3, F.y - 6, 7, 2);
    // Espada clavada y estandarte
    ctx.fillStyle = '#0c0810'; ctx.fillRect(150, 126, 3, 28);
    ctx.fillStyle = '#c9ccd6'; ctx.fillRect(151, 130, 1, 22);
    ctx.fillStyle = '#e8b050'; ctx.fillRect(147, 132, 9, 2); ctx.fillRect(150, 125, 3, 4);
    // Aventurero de pie mirando al sol (siluesta con borde de luz)
    const ax = 92, ay = 153;
    ctx.fillStyle = '#0e0912';
    ctx.fillRect(ax - 3, ay - 22, 7, 8);   // cabeza
    ctx.fillRect(ax - 4, ay - 15, 9, 10);  // torso
    ctx.fillRect(ax - 3, ay - 5, 3, 6); ctx.fillRect(ax + 1, ay - 5, 3, 6);  // piernas
    ctx.fillRect(ax + 5, ay - 14, 2, 8);  // brazo
    ctx.fillStyle = '#ff9a5a';           // luz del sol en el lado derecho
    ctx.fillRect(ax + 3, ay - 21, 1, 6); ctx.fillRect(ax + 4, ay - 14, 1, 9); ctx.fillRect(ax + 6, ay - 13, 1, 6); ctx.fillRect(ax + 3, ay - 4, 1, 4);
    ctx.fillStyle = '#c9592f'; ctx.fillRect(ax - 3, ay - 23, 6, 3);  // pelo
    ctx.fillStyle = '#ffb07a'; ctx.fillRect(ax + 1, ay - 23, 2, 1);
    // Hierba alta en primer plano
    for (let x = 0; x < 200; x += 2) {
      const h = 3 + ((x * 37) % 7);
      const y = Math.round(perfil(x));
      ctx.fillStyle = '#1e1224'; ctx.fillRect(x, y - h, 1, h);
      if (x % 6 === 0) { ctx.fillStyle = '#7a3e3c'; ctx.fillRect(x, y - h, 1, 1); }
    }
    return canvas;
  },

  dibujar(dt) {
    const ctx = this.ctx, W = this.ANCHO, H = this.ALTO, t = this.t;
    ctx.drawImage(this.fondo, 0, 0);
    // Últimas estrellas del alba
    for (const e of this.estrellas) {
      const a = Math.max(0, 0.25 + Math.sin(t * 2 + e.f) * 0.3) * (1 - e.y / 60);
      ctx.fillStyle = `rgba(255,240,230,${a})`;
      ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
    }
    // Rayos de sol que giran despacio
    const S = this.SOL;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + (i / 8) * Math.PI + Math.sin(t * 0.25 + i) * 0.04;
      const g = ctx.createLinearGradient(S.x, S.y, S.x + Math.cos(a) * 180, S.y + Math.sin(a) * 180);
      g.addColorStop(0, 'rgba(255,220,150,0.16)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(S.x, S.y);
      ctx.lineTo(S.x + Math.cos(a - 0.05) * 180, S.y + Math.sin(a - 0.05) * 180);
      ctx.lineTo(S.x + Math.cos(a + 0.05) * 180, S.y + Math.sin(a + 0.05) * 180);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    this.nubes(ctx, t);
    // Reflejo del sol en el mar
    for (let i = 0; i < 26; i++) {
      const y = this.HORIZONTE + 2 + i * 1.6;
      const ancho = 3 + Math.round((26 - i) * 0.8 * (0.6 + Math.sin(t * 2.4 + i * 1.7) * 0.4));
      ctx.fillStyle = `rgba(255,232,170,${0.75 - i * 0.025})`;
      ctx.fillRect(Math.round(S.x - ancho / 2 + Math.sin(t * 1.3 + i) * 2), Math.round(y), ancho, 1);
    }
    for (let i = 0; i < 14; i++) {
      const x = (i * 53 + t * 6) % (W - 130) + 130, y = this.HORIZONTE + 6 + ((i * 17) % 40);
      if (Math.sin(t * 3 + i) > 0.4) { ctx.fillStyle = 'rgba(255,220,170,0.5)'; ctx.fillRect(Math.round(x), y, 3, 1); }
    }
    // Pájaros
    ctx.fillStyle = '#2a1430';
    for (const p of this.pajaros) {
      p.x += p.v * dt; if (p.x > W + 10) { p.x = -10; p.y = 26 + Math.random() * 44; }
      const ala = Math.sin(t * 8 + p.f) > 0 ? 1 : 0, x = Math.round(p.x), y = Math.round(p.y + Math.sin(t + p.f) * 2);
      ctx.fillRect(x - 2, y - ala, 2, 1); ctx.fillRect(x + 1, y - ala, 2, 1); ctx.fillRect(x, y, 1, 1);
    }
    ctx.drawImage(this.medio, 0, 0);
    // Humo de Villa Aurora
    for (let i = 0; i < 3; i++) {
      const fase = (t * 0.5 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(230,200,190,${0.35 * (1 - fase)})`;
      ctx.fillRect(Math.round(301 + fase * 10), Math.round(138 - fase * 24), 2, 2);
      ctx.fillRect(Math.round(346 + fase * 10), Math.round(140 - fase * 22), 2, 2);
    }
    // Resplandor de la hoguera
    const F = this.FUEGO;
    const pulso = 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 13) * 0.04;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(F.x, F.y - 6, 2, F.x, F.y - 6, 46 * pulso);
    g.addColorStop(0, 'rgba(255,150,60,0.45)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g; ctx.fillRect(F.x - 60, F.y - 60, 120, 90);
    ctx.restore();
    ctx.drawImage(this.frente, 0, 0);
    // Capa del aventurero al viento
    const ax = 92, ay = 153, ola = Math.sin(t * 5);
    ctx.fillStyle = '#5a1420';
    for (let i = 0; i < 12; i++) {
      const w = 3 + Math.floor(i / 3) + (ola > 0 ? 1 : 0);
      ctx.fillRect(ax - 4 - w + Math.round(Math.sin(t * 5 + i * 0.4) * 1.2), ay - 15 + i, w, 1);
    }
    ctx.fillStyle = '#a8384a'; ctx.fillRect(ax - 5, ay - 15, 1, 6);
    // Llamas
    this.llama(ctx, F.x, F.y - 4, 13, t, 0, '#ff6a24', '#ffc24a', '#fff2b0');
    this.llama(ctx, F.x - 4, F.y - 4, 8, t * 1.2, 2, '#e84a1a', '#ffa83a', '#ffe08a');
    this.llama(ctx, F.x + 4, F.y - 4, 9, t * 0.9, 4, '#e84a1a', '#ffa83a', '#ffe08a');
    // Brasas y ceniza
    for (const b of this.brasas) {
      b.vida += dt;
      b.x += (b.vx + Math.sin(t * 2 + b.f) * 6) * dt; b.y += b.vy * dt;
      if (b.vida > b.max || b.y < -4 || b.x > W + 4) Object.assign(b, this.nuevaBrasa(false));
      const a = Math.max(0, 1 - b.vida / b.max);
      ctx.fillStyle = b.brasa ? `rgba(255,${150 + Math.round(a * 80)},80,${a})` : `rgba(220,200,200,${a * 0.5})`;
      ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
    }
    // Viñeta
    const v = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, W * 0.7);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,4,12,0.6)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  },

  /** Llama pixel (tres capas de color que oscilan) */
  llama(ctx, x, base, alto, t, fase, c1, c2, c3) {
    for (let i = 0; i < alto; i++) {
      const p = i / alto;
      const w = Math.max(1, Math.round((1 - p) * (alto * 0.45) * (0.8 + Math.sin(t * 11 + i * 0.9 + fase) * 0.2)));
      const dx = Math.round(Math.sin(t * 7 + i * 0.5 + fase) * p * 2);
      ctx.fillStyle = c1; ctx.fillRect(x - (w >> 1) + dx, base - i, w, 1);
      if (w > 2) { ctx.fillStyle = c2; ctx.fillRect(x - (w >> 2) + dx, base - i, Math.max(1, w >> 1), 1); }
      if (w > 4 && p < 0.5) { ctx.fillStyle = c3; ctx.fillRect(x + dx, base - i, 1, 1); }
    }
  },

  nubes(ctx, t) {
    // nubes alargadas, oscuras por arriba y doradas por debajo (luz del sol que sale)
    const filas = [[40, 5, '#5a2f55', '#e8906a', 0], [62, -3, '#7a3a52', '#ffb070', 60], [88, 7, '#a04a4c', '#ffd08a', 120], [104, -2, '#c0604a', '#ffe0a0', 30]];
    for (const [y, vel, cuerpo, borde, off] of filas) {
      const desp = ((t * vel + off) % 200 + 200) % 200;
      for (let x = -200; x < this.ANCHO + 200; x += 200) {
        const bx = Math.round(x + desp);
        // cuerpo redondeado: filas cada vez más anchas hacia abajo, con lóbulos
        const filas = [[30, 18, -5], [16, 44, -4], [8, 66, -3], [4, 80, -2], [0, 92, -1], [2, 96, 0], [6, 90, 1]];
        ctx.fillStyle = cuerpo;
        for (const [dx, w, dy] of filas) ctx.fillRect(bx + dx, y + dy, w, 1);
        ctx.fillRect(bx + 58, y - 4, 16, 1); ctx.fillRect(bx + 54, y - 3, 26, 1);
        ctx.fillStyle = borde;
        ctx.fillRect(bx + 6, y + 2, 88, 1); ctx.fillRect(bx + 14, y + 3, 66, 1); ctx.fillRect(bx + 30, y - 6, 12, 1);
      }
    }
  },

  semilla(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; },
  circulo(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
};
