/* =====================================================================
   LA TORRE: generación de pisos, entrada/salida y encuentros
   Cada piso es un mapa temporal ('torre') que se genera al entrar.
   ===================================================================== */
const Torre = {
  piso: 0,
  despejado: false,

  dentro() { return !!(Mundo.mapa && Mundo.mapa.id === 'torre'); },
  tema(piso) { return TORRE.temas.find(t => piso >= t.desde && piso <= t.hasta) || TORRE.temas[TORRE.temas.length - 1]; },
  restantes() { return this.dentro() ? Mundo.mapa.enemigos.filter(e => e.vivo).length : 0; },

  /** Enemigos posibles en un piso (por peso) */
  enemigoAleatorio(piso) {
    const lista = Object.entries(ENEMIGOS).filter(([, e]) => !e.jefe && e.peso && piso >= e.pisos[0] && piso <= e.pisos[1] && e.peso >= 2);
    const total = lista.reduce((s, [, e]) => s + e.peso, 0);
    let t = Math.random() * total;
    for (const [id, e] of lista) { t -= e.peso; if (t <= 0) return id; }
    return lista[0][0];
  },

  /** Crea la definición del mapa de un piso a partir de una plantilla */
  generarPiso(piso) {
    const jefe = TORRE.jefes[piso];
    const plantilla = jefe ? TORRE.plantillaJefe : Util.elegir(TORRE.plantillas);
    const filas = plantilla.tiles.map(f => f.split(''));
    const objetos = [], enemigos = [], spawns = [], cofres = [];
    let inicio = { x: 11, y: 13 };
    const ya = new Set();
    for (let y = 0; y < filas.length; y++) {
      for (let x = 0; x < filas[y].length; x++) {
        const c = filas[y][x];
        const marca = (suelo = 'b') => { filas[y][x] = suelo; };
        if (c === 'E' && !ya.has('E')) {
          ya.add('E');
          // Último piso: la Puerta de la Cumbre (se abre al vencer al guardián y lleva a la hoguera)
          if (piso >= TORRE.pisosDisponibles) objetos.push({ tipo: 'escalera', x, y, w: 2, h: 1, puertaCumbre: true, margen: [44, 9, 4] });
          else objetos.push({ tipo: 'escalera', x, y, w: 2, h: 1 });
        }
        if (c === 'S' && !ya.has('S')) { ya.add('S'); objetos.push({ tipo: 'portal', x, y, w: 2, h: 1 }); }
        if (c === 'E' || c === 'S') marca();
        else if (c === 'j') { inicio = { x: x + 0.5, y: y + 0.6 }; marca(); }
        else if (c === 'g') { spawns.push({ x, y }); marca(); }
        else if (c === 'c') { cofres.push({ x, y }); marca(); }
        else if (c === 'J') {
          // Si el guardián del último piso ya cayó, no vuelve a salir: la puerta queda abierta
          const vencido = piso >= TORRE.pisosDisponibles && Juego.datos && Juego.datos.flags.guardianCumbreVencido;
          if (!vencido) enemigos.push({ id: jefe, x: x + 1, y: y + 0.9, jefe: true });
          marca();
        }
        else if (c === 'p') { objetos.push({ tipo: 'pilar', x, y, w: 1, h: 1 }); marca(); }
        else if (c === 't') { objetos.push({ tipo: 'antorchaPared', x, y, w: 1, h: 1 }); filas[y][x] = 'M'; }
      }
    }
    // Grupos de enemigos: cada miembro es un monstruo independiente, repartidos alrededor del punto
    const nGrupos = jefe ? 0 : TORRE.gruposPorPiso(piso);
    const elegidos = spawns.sort(() => Math.random() - 0.5).slice(0, nGrupos);
    for (const s of elegidos) {
      const n = Util.aleatorioEntero(1, TORRE.tamanoMaxGrupo(piso)) + (piso >= 3 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + Math.random();
        const r = n === 1 ? 0 : 0.6 + Math.random() * 0.5;
        const E = COMBATE.ELITE;
        const elite = piso >= E.desdePiso && Math.random() < E.prob + E.probPorPiso * (piso - E.desdePiso);
        enemigos.push({ id: this.enemigoAleatorio(piso), x: s.x + 0.5 + Math.cos(a) * r, y: s.y + 0.8 + Math.sin(a) * r * 0.7, elite });
      }
    }
    // Cofres (algunos son mímicos)
    for (const c of cofres) {
      if (Math.random() > TORRE.probCofre) continue;
      const mimico = piso >= 3 && Math.random() < TORRE.probMimico;
      objetos.push({ tipo: 'cofre', x: c.x, y: c.y, w: 1, h: 1, accionInteraccion: 'abrirCofre', etiqueta: 'Abrir', mimico });
    }
    // Cristales y menas pegados a los muros (decoración con luz)
    const deco = TORRE.decoracion.find(d => piso >= d.desde && piso <= d.hasta);
    if (deco) {
      const ocupado = new Set([...objetos.map(o => Math.floor(o.x) + ',' + Math.floor(o.y)), ...spawns.map(s => s.x + ',' + s.y), Math.floor(inicio.x) + ',' + Math.floor(inicio.y)]);
      const huecos = [];
      for (let y = 2; y < filas.length - 2; y++) for (let x = 2; x < filas[y].length - 2; x++) {
        if (filas[y][x] !== 'b' || ocupado.has(x + ',' + y)) continue;
        const muroCerca = filas[y - 1][x] === 'M' || filas[y][x - 1] === 'M' || filas[y][x + 1] === 'M';
        if (muroCerca && filas[y + 1][x] === 'b') huecos.push({ x, y });
      }
      huecos.sort(() => Math.random() - 0.5);
      const n = Util.aleatorioEntero(deco.n[0], deco.n[1]);
      for (const h of huecos.slice(0, n)) {
        objetos.push({ tipo: 'imagen', sprite: Util.elegir(deco.sprites), x: h.x, y: h.y, w: 1, h: 1, espejo: Math.random() < 0.5, brillo: !!deco.luz,
          colisionRel: [3, 8, 10, 7], luz: deco.luz ? { radio: 30, color: deco.luz, intensidad: 0.7, alto: 8 } : null });
      }
    }
    // Identificador común de cada monstruo (para el modo en línea)
    enemigos.forEach((e, i) => { e.nid = 'p' + piso + 'e' + i; });
    const tema = this.tema(piso);
    MAPAS.torre = {
      nombre: (piso <= TORRE.pisosTutorial ? 'Tutorial · Piso ' : 'Torre · Piso ') + piso, subtitulo: (piso <= TORRE.pisosTutorial ? 'TUTORIAL · ' : '') + tema.nombre,
      ancho: filas[0].length, alto: filas.length, exterior: false, relleno: 'M',
      ambiente: { oscuridad: jefe ? 0.55 : 0.45 }, tema,
      inicio, tiles: filas.map(f => f.join('')), objetos, enemigos, piso, musica: 'torre'
    };
    delete Mundo.cacheMapas.torre;
    return MAPAS.torre;
  },

  /** Entra en un piso */
  async entrar(piso) {
    if (Mundo.transicionando) return;
    this.piso = piso;
    this.despejado = false;
    Juego.datos.torre.pisoActual = piso;
    // En línea: si un compañero ya está en este piso, se entra en SU piso (mismo mapa y monstruos)
    let def = await Red.obtenerPiso(piso);
    if (def) { MAPAS.torre = def; delete Mundo.cacheMapas.torre; }
    else def = this.generarPiso(piso);
    await Mundo.cambiarZona({ mapa: 'torre', x: def.inicio.x, y: def.inicio.y, dir: 'arriba' }, def.subtitulo);
    if (def.enemigos) Red.aplicarEstadoPiso(def);
    this.registrarLlegada(piso);
  },

  registrarLlegada(piso) {
    const rec = Juego.datos.records;
    if (piso > rec.pisoMaximo) {
      const antes = rec.pisoMaximo;
      rec.pisoMaximo = piso;
      if (piso > RECORD_GREMIO_INICIAL && antes <= RECORD_GREMIO_INICIAL) {
        setTimeout(() => Notificaciones.mostrar('¡NUEVO RÉCORD DEL GREMIO: PISO ' + piso + '!', 'especial'), 1200);
        Audio.sonido('epico');
      } else if (piso > 1) setTimeout(() => Notificaciones.mostrar('Nuevo récord personal: piso ' + piso, 'exito'), 1200);
    }
    Eventos.emitir('pisoAlcanzado', { piso });
    Tutorial.alEntrarPiso(piso);
    Correo.comprobarLore(piso);
    Juego.guardar(true);
  },

  /** Escalera: sube si no quedan enemigos */
  async subir() {
    const esc = Mundo.mapa.objetos.find(o => o.tipo === 'escalera');
    if (esc && esc.sellada) {
      if (Juego.bloqueos.size) return;
      await Dialogo.abrir('escaleraSellada');
      Mundo.empujarJugador(0, 14);
      return;
    }
    if (this.restantes() > 0) {
      Notificaciones.mostrar(esc && esc.puertaCumbre ? 'La Puerta de la Cumbre no se abrirá mientras el guardián siga en pie' : 'Una barrera bloquea la escalera. Quedan ' + this.restantes() + ' monstruos', 'aviso');
      Audio.sonido('error');
      Mundo.empujarJugador(0, 14);
      return;
    }
    if (esc && esc.puertaCumbre) return this.cruzarPuertaCumbre();
    await this.entrar(this.piso + 1);
  },

  /* ------------------- Final de la Prueba: la Cumbre y su hoguera ------------------- */
  /** Tras vencer al guardián del piso 20: se cruza la puerta y se llega a la sala de la hoguera */
  async cruzarPuertaCumbre() {
    Accion.recogerTodo();
    const i = MAPAS.cumbre.inicio;
    await Mundo.cambiarZona({ mapa: 'cumbre', x: i.x, y: i.y, dir: 'arriba' }, 'Donde duerme la última hoguera');
    setTimeout(() => {
      if (Mundo.mapa && Mundo.mapa.id === 'cumbre') Notificaciones.mostrar('Acércate a la hoguera y pulsa E para encenderla', 'especial');
    }, 1800);
  },

  /** Encender la hoguera de la Cumbre: cura, completa la Prueba y vuelve al Claro con el mundo abierto */
  async encenderHogueraCumbre(fria) {
    if (this._encendiendo || !Mundo.mapa || Mundo.mapa.id !== 'cumbre') return;
    this._encendiendo = true;
    try {
      const mapa = Mundo.mapa;
      const llama = mapa.objetos.find(o => o.hogueraCumbre);
      if (fria) {
        fria.oculto = true; delete fria.etiqueta; delete fria.accionInteraccion;
        mapa.luces = mapa.luces.filter(l => !fria.luces.includes(l));
        mapa.emisores = mapa.emisores.filter(em => !fria.emisores.includes(em));
      }
      if (llama) Objetos.encender(llama, mapa);
      Audio.sonido('victoria');
      Camara.temblor(5, 0.6);
      if (llama) Accion.agregarTrazo({ tipo: 'onda', x: llama.px + 8 - 8, y: llama.py + 8 - 8, r: 90, color: '#f2c14e', t: 0, dur: 0.9, luz: 160 });
      const jd = Juego.datos.jugador, t = Accion.stats();
      jd.vida = t.vida; jd.mana = t.mana; HUD.actualizar();
      HUD.anuncio('LA HOGUERA ARDE DE NUEVO', '#f08a24');
      Tutorial.completado();
      HUD.actualizar();
      await Util.esperar(2200);
      await Dialogo.empezar({ hablante: { nombre: 'La última hoguera', icono: 'estrella' }, inicio: 'a', nodos: { a: { texto: [
        'La llama sube por el corazón de la Torre, piso a piso, hasta asomar por la cima. Desde aquí arriba se ve todo Valdoria despertando con el alba.',
        'Abajo, en el Claro, alguien grita tu nombre. El camino del sur, el que lleva a Villa Aurora, ya no está cerrado.'
      ], fin: true } } }, {});
      await Util.esperar(300);
      await Mundo.cambiarZona({ mapa: 'claro', ...MAPAS.claro.puntos.frenteTorre, dir: 'abajo' }, 'La Prueba ha terminado');
      HUD.actualizar();
      // Después de que se vaya el cartel con el nombre del Claro
      setTimeout(() => {
        HUD.anuncio('¡VILLA AURORA DESBLOQUEADA!', '#f2c14e');
        Audio.sonido('nivel');
        Notificaciones.mostrar('Ve por el camino del sur del Claro o usa la hoguera de la plaza para viajar', 'especial');
      }, 4200);
      Juego.guardar(true);
    } finally {
      this._encendiendo = false;
    }
  },

  /** Salir de la Torre: portal, pergamino o derrota */
  async salir(motivo) {
    if (motivo === 'muerte') {
      const j = Juego.datos.jugador;
      const perdida = Math.floor(j.oro * 0.25);
      await Paneles.fundido(() => {
        j.oro -= perdida;
        const t = Stats.total(j);
        j.vida = Math.ceil(t.vida * 0.5); j.mana = Math.ceil(t.mana * 0.5);
        Accion.reiniciar();
        Mundo.cargarMapa('gremio', 13, 7.5, 'arriba');
      });
      Paneles.mostrarNombreZona('Gremio de Aventureros');
      Notificaciones.mostrar('Has caído en el piso ' + this.piso + '. Te han traído de vuelta al Gremio.', 'aviso');
      if (perdida) Notificaciones.mostrar('-' + perdida + ' oro', 'oro');
      Eventos.emitir('muerte', { piso: this.piso });
      HUD.actualizar();
      Juego.guardar(true);
      return;
    }
    Accion.recogerTodo();
    await Mundo.cambiarZona({ mapa: 'claro', ...MAPAS.claro.puntos.frenteTorre, dir: 'abajo' });
    if (motivo === 'retorno') Notificaciones.mostrar('El pergamino te devuelve al Claro', 'info');
  },

  /** Comprueba si ya no quedan monstruos (abre la escalera) */
  comprobarDespejado() {
    if (!this.dentro() || this.despejado || this.restantes() > 0) return;
    this.despejado = true;
    const puerta = Mundo.mapa.objetos.find(o => o.puertaCumbre);
    if (puerta) {
      Juego.datos.flags.guardianCumbreVencido = true;
      setTimeout(() => {
        if (!this.dentro()) return;
        HUD.anuncio('La Puerta de la Cumbre se ha abierto', '#f2c14e');
        Audio.sonido('puerta');
        Notificaciones.mostrar('Cruza la puerta dorada del fondo de la sala: arriba te espera la hoguera', 'especial');
      }, 3200);
    } else Notificaciones.mostrar('¡Piso despejado! La escalera se ha abierto', 'exito');
    Eventos.emitir('pisoDespejado', { piso: this.piso });
  },

  /** Abrir un cofre (o despertar a un mímico, que hay que derrotar en tiempo real) */
  async abrirCofre(o) {
    if (o.abierto || o.despierto) return;
    if (o.mimico) {
      // En línea, el mímico lo crea quien manda en el piso (para que todos vean el mismo)
      if (Red.conectado && !Red.esAutoridad()) { this.ocultarCofre(o); Red.enviar(Red.autoridades[Red.zonaActual()], 'mimico', { x: o.x, y: o.y }); }
      else this.despertarMimico(o);
      Notificaciones.mostrar('¡El cofre tenía dientes!', 'aviso');
      Camara.temblor(3, 0.3);
      Audio.sonido('encuentro');
      return;
    }
    this.botinCofre(o);
  },

  cofreEn(x, y) { return Mundo.mapa.objetos.find(o => o.tipo === 'cofre' && o.x === x && o.y === y); },

  /** Mientras pelea el mímico, el cofre desaparece y deja de ser sólido */
  ocultarCofre(o) {
    if (o.oculto) return;
    o.despierto = true; o.oculto = true; o.etiqueta = null;
    o._solidos = o.solidos || [];
    Mundo.mapa.solidos = Mundo.mapa.solidos.filter(s => !o._solidos.includes(s));
  },

  despertarMimico(o) {
    this.ocultarCofre(o);
    const nid = 'm' + this.piso + '_' + o.x + '_' + o.y;
    const m = new Enemigo({ id: 'mimico', nid, x: o.x + 0.5, y: o.y + 0.9, cofre: o }, this.piso);
    Mundo.mapa.enemigos.push(m);
    m.activarAgro(Mundo.jugador);
    m.aturdido = 0.5;
    this.despejado = false;
    Red.enviar('zona', 'nuevoEnemigo', { nid, id: 'mimico', x: o.x + 0.5, y: o.y + 0.9, cofre: [o.x, o.y], piso: this.piso });
  },

  /** El mímico derrotado vuelve a ser un cofre (abierto, con su premio) */
  cofreTrasMimico(o) {
    o.oculto = false;
    o.mimico = false;
    Mundo.mapa.solidos.push(...(o._solidos || []));
    this.botinCofre(o);
  },

  botinCofre(o) {
    o.abierto = true;
    o._cache = null;
    o.etiqueta = null;
    Audio.sonido('cofre');
    Eventos.emitir('cofreAbierto', { piso: this.piso });
    const piso = this.piso;
    const x = (o.x + 0.5) * CONFIG.TILE, y = (o.y + 1) * CONFIG.TILE;
    const oro = Math.round(Util.aleatorioEntero(10, 25) * (1 + TORRE.escaladoXP * (piso - 1)));
    for (let i = 0; i < 3; i++) Accion.soltar(x, y, { oro: Math.round(oro / 3) });
    const tirada = Math.random();
    let item;
    if (tirada < 0.15) item = this.equipoAleatorio(piso, 1.5);
    else if (tirada < 0.7) item = Items.crear(Util.elegir(['pocion_pequena', 'pocion', 'pocion_mana', 'antidoto', 'elixir_fuerza']), { cantidad: 1 });
    else item = Items.crear(Util.elegir(['mineral_hierro', 'mineral_plata', 'esencia_oscura', 'rubi', 'zafiro', 'esmeralda', 'topacio', 'amatista']), { cantidad: 1 });
    Accion.soltar(x, y, { item });
    Accion.chispas(x, y - 6, '#f2c14e', 14, -30);
  },

  /** Pieza de equipo aleatoria adecuada al piso */
  equipoAleatorio(piso, suerte = 1, minimo = 'comun', lista) {
    const j = Juego.datos.jugador;
    const candidatos = lista || Object.keys(CATALOGO).filter(id => {
      const b = CATALOGO[id];
      if (!TIPOS_EQUIPO.includes(b.tipo) || b.set === 'sinrostro' || id.endsWith('_madera') || id === 'tunica_novato' || ['baston_aprendiz', 'daga_oxidada', 'arco_corto'].includes(id)) return false;
      if (b.nivel > piso + 1 || b.nivel < piso - 4) return false;
      // Las armas, mejor de tu clase la mayoría de las veces
      if (b.tipo === 'arma' && !b.clases.includes(j.clase) && Math.random() < 0.75) return false;
      return true;
    });
    const id = Util.elegir(candidatos.length ? candidatos : ['espada_hierro']);
    return Items.crear(id, { rareza: Items.rarezaAleatoria(suerte, minimo) });
  }
};
