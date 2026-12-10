/* =====================================================================
   DATOS: EL MUNDO ABIERTO (por zonas, estilo Pokémon)
   ---------------------------------------------------------------------
   La Torre (20 pisos) es el tutorial. Al vencer al piso 20 se enciende
   una hoguera que abre el MAPA DEL MUNDO. Desde cualquier hoguera se
   viaja a las zonas desbloqueadas. Las zonas se conectan también a pie
   por caminos en los bordes de cada mapa (objetos 'borde').
   Para añadir una zona:
     1. su mapa en MAPAS (aquí abajo o en mapas.js)
     2. su entrada en ZONAS_MUNDO (posición en el mapa del mundo 320×200)
     3. sus caminos en RUTAS_MUNDO
   ===================================================================== */
const ZONAS_MUNDO = {
  claro: {
    nombre: 'El Claro y la Torre', tipo: 'torre', x: 92, y: 132,
    desc: 'El Gremio de Aventureros y la Torre de 20 pisos, donde se entrena a los novatos (el tutorial).',
    destino: { mapa: 'claro', x: 21.5, y: 21.2, dir: 'abajo' }
  },
  aurora: {
    nombre: 'Villa Aurora', tipo: 'pueblo', principal: true, x: 150, y: 112,
    desc: 'La ZONA PRINCIPAL del juego: aquí empieza tu aventura por el mundo abierto. Pueblo tranquilo con caminos hacia todas las regiones.',
    requiere: 'tutorialCompletado', textoBloqueo: 'Supera la Torre (20 pisos) para abrir el camino.',
    destino: { mapa: 'aurora', x: 21.5, y: 31, dir: 'abajo' }
  },
  bosque: { nombre: 'Bosque Susurrante', tipo: 'bosque', x: 150, y: 52, desc: 'Árboles antiguos que hablan en voz baja. Próximamente.', proximamente: true },
  picos: { nombre: 'Picos Helados', tipo: 'montana', x: 70, y: 40, desc: 'Cumbres nevadas y cuevas de hielo. Próximamente.', proximamente: true },
  costa: { nombre: 'Costa de Sal', tipo: 'costa', x: 226, y: 118, desc: 'Puerto pesquero y acantilados. Próximamente.', proximamente: true },
  dunas: { nombre: 'Dunas de Ámbar', tipo: 'desierto', x: 232, y: 168, desc: 'Un desierto que esconde ruinas. Próximamente.', proximamente: true },
  ciudadela: { nombre: 'Ciudadela Real', tipo: 'castillo', x: 250, y: 50, desc: 'La capital del reino. Próximamente.', proximamente: true }
};
const RUTAS_MUNDO = [['claro', 'aurora'], ['aurora', 'bosque'], ['aurora', 'costa'], ['bosque', 'picos'], ['bosque', 'ciudadela'], ['costa', 'dunas'], ['costa', 'ciudadela']];

/* ------------------------- Mapa: VILLA AURORA ------------------------- */
const BLOQUEO_PROXIMAMENTE = (zona) => ({ texto: 'El camino a ' + ZONAS_MUNDO[zona].nombre + ' aún no está abierto (próximamente).' });
Object.assign(MAPAS, {
  aurora: {
    nombre: 'Villa Aurora',
    subtitulo: 'Zona principal · Empieza tu aventura',
    ancho: 44, alto: 50,
    exterior: true,
    escarcha: false,
    inicio: {'x': 21.5, 'y': 31, 'dir': 'abajo'},
    tiles: [
      'TTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 0
      'TTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 1
      'TTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 2
      'TTTT.........::.........................TTTT',  // 3
      'TTTT.........::..,...,..................TTTT',  // 4
      'TTTT.........::..........,..............TTTT',  // 5
      'TT...........::.,,...........,............TT',  // 6
      'TT.....,.....::.............,...........,.TT',  // 7
      'TT....,......::..............,..,.........TT',  // 8
      'TT..........,::...,.......................TT',  // 9
      'TT...........::......................,....TT',  // 10
      'TT.....,.....::...........................TT',  // 11
      'TT...........::......,................,...TT',  // 12
      'TT...........::........,..................TT',  // 13
      'TT......,....::...........................TT',  // 14
      'TT...........::...,.......................TT',  // 15
      'TT...........::...........................TT',  // 16
      'TT....,......::..ssssssssss...............TT',  // 17
      'TT........,..::..ssssssssss,..............TT',  // 18
      'TT...........::::ssssssssss...............TT',  // 19
      'TT...........::::ssssssssss...............TT',  // 20
      'TT......,............::...............,...TT',  // 21
      'TT...................::...................TT',  // 22
      'TT...................::...,............,..TT',  // 23
      'TT...................::................,..TT',  // 24
      'TT...........,.......::...................TT',  // 25
      'TT...................::.,....,..,.........TT',  // 26
      'TT.......::....,.....::..........::..,....TT',  // 27
      'TT.......::.....ssssssssssss.....::.......TT',  // 28
      'TT.......::.....ssssssssssss...,.::.......TT',  // 29
      'TT.......::.,...ssssssssssss.....::,......TT',  // 30
      'TT......,::,....ssssssssssss.....::..,,...TT',  // 31
      '::::::::::::::::ssssssssssss::::::::::::::::',  // 32
      '::::::::::::::::ssssssssssss::::::::::::::::',  // 33
      'TT.......::.....ssssssssssss.....::.......TT',  // 34
      'TT.......::.,...ssssssssssss,....::.,.....TT',  // 35
      'TT....,..::.....ssssssssssss.....::.......TT',  // 36
      'TT.......::.....ssssssssssss.....::.......TT',  // 37
      'TT.......::.,........::..........::.......TT',  // 38
      'TT.....,.,...........::...................TT',  // 39
      'TT....,,..,..........::...........~~~~..,.TT',  // 40
      'TT...................::...,......~~~~~~,..TT',  // 41
      'TT...................::..........~~~~~~...TT',  // 42
      'TT....,......,.......::..........~~~~~~...TT',  // 43
      'TT...................::..........~~~~~~...TT',  // 44
      'TTTT.................::.....,.....~~~~..TTTT',  // 45
      'TTTT.............,...::..........,......TTTT',  // 46
      'TTTT.................::.................TTTT',  // 47
      'TTTTTTTTTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTT',  // 48
      'TTTTTTTTTTTTTTTTTTTTT::TTTTTTTTTTTTTTTTTTTTT',  // 49
    ],
    objetos: [
      {'tipo': 'edificio', 'estilo': 'posada', 'x': 6, 'y': 22, 'w': 7, 'h': 5, 'cartel': 'POSADA', 'puertaDecorativa': 9, 'anchoPuerta': 2},
      {'tipo': 'edificio', 'estilo': 'tienda', 'x': 31, 'y': 22, 'w': 6, 'h': 5, 'cartel': 'TIENDA', 'puertaDecorativa': 33},
      {'tipo': 'edificio', 'estilo': 'gremio', 'x': 6, 'y': 35, 'w': 7, 'h': 5, 'cartel': 'GREMIO', 'puertaDecorativa': 9, 'anchoPuerta': 2},
      {'tipo': 'edificio', 'estilo': 'alquimista', 'x': 31, 'y': 35, 'w': 5, 'h': 5, 'cartel': 'CASA', 'puertaDecorativa': 33},
      // Templo de la Aurora (ROLEWORLD: Cleric Free) y vegetación
      {'tipo': 'imagen', 'sprite': 'templo', 'fachada': true, 'x': 16, 'y': 16, 'w': 12, 'h': 3, 'interaccion': 'templo', 'etiqueta': 'Llamar a la puerta', 'areaInteraccion': {'x': 20.5, 'y': 18.4, 'w': 3, 'h': 1}},
      {'tipo': 'imagen', 'sprite': 'cerezo', 'x': 9, 'y': 15, 'w': 2, 'h': 1, 'sombra': true, 'colisionRel': [6, 2, 20, 12]},
      {'tipo': 'imagen', 'sprite': 'cerezo', 'x': 32, 'y': 15, 'w': 2, 'h': 1, 'sombra': true, 'espejo': true, 'colisionRel': [6, 2, 20, 12]},
      {'tipo': 'imagen', 'sprite': 'cerezo', 'x': 29, 'y': 47, 'w': 2, 'h': 1, 'sombra': true, 'colisionRel': [6, 2, 20, 12]},
      {'tipo': 'imagen', 'sprite': 'pino', 'x': 7, 'y': 8, 'w': 1, 'h': 1, 'sombra': true, 'colisionRel': [3, 6, 10, 8]},
      {'tipo': 'imagen', 'sprite': 'pino', 'x': 10, 'y': 5, 'w': 1, 'h': 1, 'sombra': true, 'colisionRel': [3, 6, 10, 8]},
      {'tipo': 'imagen', 'sprite': 'pino', 'x': 34, 'y': 7, 'w': 1, 'h': 1, 'sombra': true, 'colisionRel': [3, 6, 10, 8]},
      {'tipo': 'imagen', 'sprite': 'pino', 'x': 37, 'y': 11, 'w': 1, 'h': 1, 'sombra': true, 'colisionRel': [3, 6, 10, 8]},
      {'tipo': 'imagen', 'sprite': 'pino', 'x': 5, 'y': 13, 'w': 1, 'h': 1, 'sombra': true, 'colisionRel': [3, 6, 10, 8]},
      {'tipo': 'imagen', 'sprite': 'pino', 'x': 39, 'y': 17, 'w': 1, 'h': 1, 'sombra': true, 'colisionRel': [3, 6, 10, 8]},
      {'tipo': 'imagen', 'sprite': 'matorral', 'x': 5, 'y': 17, 'w': 3, 'h': 1, 'colisionRel': [2, 4, 44, 12]},
      {'tipo': 'imagen', 'sprite': 'matorral', 'x': 36, 'y': 14, 'w': 3, 'h': 1, 'espejo': true, 'colisionRel': [2, 4, 44, 12]},
      {'tipo': 'imagen', 'sprite': 'roca', 'x': 28, 'y': 8, 'w': 1, 'h': 1, 'colisionRel': [1, 6, 14, 9]},
      {'tipo': 'imagen', 'sprite': 'roca', 'x': 17, 'y': 7, 'w': 1, 'h': 1, 'colisionRel': [1, 6, 14, 9]},
      {'tipo': 'imagen', 'sprite': 'roca', 'x': 38, 'y': 44, 'w': 1, 'h': 1, 'colisionRel': [1, 6, 14, 9]},
      {'tipo': 'imagen', 'sprite': 'helecho', 'x': 16, 'y': 10, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'helecho', 'x': 30, 'y': 11, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'helecho', 'x': 3, 'y': 40, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'flor_roja', 'x': 12, 'y': 12, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'flor_roja', 'x': 26, 'y': 10, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'flor_roja', 'x': 15, 'y': 19, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'flor_roja', 'x': 28, 'y': 19, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'flor_roja', 'x': 11, 'y': 44, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'brote', 'x': 24, 'y': 6, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'brote', 'x': 7, 'y': 28, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'hierbita', 'x': 19, 'y': 9, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'hierbita', 'x': 35, 'y': 20, 'w': 1, 'h': 1, 'sinColision': true},
      {'tipo': 'imagen', 'sprite': 'hierbita', 'x': 24, 'y': 44, 'w': 1, 'h': 1, 'sinColision': true},
      // Puesto de alquimia junto a la casa (Torchlit Pixels)
      {'tipo': 'imagen', 'sprite': 'caldero_alquimia', 'x': 37, 'y': 38, 'w': 2, 'h': 1, 'colisionRel': [2, 2, 28, 12], 'luz': {'radio': 34, 'color': '#9fe37a', 'intensidad': 0.6}},
      {'tipo': 'imagen', 'sprite': 'mortero', 'x': 29, 'y': 38, 'w': 2, 'h': 1, 'colisionRel': [4, 4, 24, 10]},
      {'tipo': 'hoguera', 'x': 21, 'y': 29, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirMapaMundo', 'etiqueta': 'Hoguera: mapa del mundo'},
      {'tipo': 'tronco', 'x': 20, 'y': 28, 'w': 1, 'h': 1},
      {'tipo': 'tronco', 'x': 23, 'y': 30, 'w': 1, 'h': 1},
      {'tipo': 'fuente', 'x': 20, 'y': 34, 'w': 4, 'h': 4, 'interaccion': 'fuente', 'etiqueta': 'Mirar'},
      {'tipo': 'cartel', 'x': 18, 'y': 27, 'w': 1, 'h': 1, 'interaccion': 'cartelAurora', 'etiqueta': 'Leer'},
      {'tipo': 'buzon', 'x': 25, 'y': 27, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirCorreo', 'etiqueta': 'Abrir buzón'},
      {'tipo': 'farola', 'x': 16, 'y': 28, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 27, 'y': 28, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 16, 'y': 37, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 27, 'y': 37, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 18, 'y': 20, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 25, 'y': 20, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 20, 'y': 46, 'w': 1, 'h': 1},
      {'tipo': 'barril', 'x': 13, 'y': 25, 'w': 1, 'h': 1},
      {'tipo': 'cajas', 'x': 30, 'y': 25, 'w': 1, 'h': 1},
      {'tipo': 'cajas', 'x': 37, 'y': 25, 'w': 1, 'h': 1},
      {'tipo': 'muneco', 'x': 13, 'y': 41, 'w': 1, 'h': 1, 'interaccion': 'muneco', 'etiqueta': 'Golpear'},
      {'tipo': 'cartel', 'x': 11, 'y': 3, 'w': 1, 'h': 1, 'interaccion': 'cartelRutaNorte', 'etiqueta': 'Leer'},
      {'tipo': 'cartel', 'x': 39, 'y': 31, 'w': 1, 'h': 1, 'interaccion': 'cartelRutaEste', 'etiqueta': 'Leer'},
      {'tipo': 'cartel', 'x': 3, 'y': 31, 'w': 1, 'h': 1, 'interaccion': 'cartelRutaOeste', 'etiqueta': 'Leer'},
      {'tipo': 'cartel', 'x': 19, 'y': 46, 'w': 1, 'h': 1, 'interaccion': 'cartelRutaSur', 'etiqueta': 'Leer'},
      {'tipo': 'arbol', 'x': 4, 'y': 20, 'w': 1, 'h': 1, 'variante': 1},
      {'tipo': 'arbol', 'x': 15, 'y': 21, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 39, 'y': 21, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 14, 'y': 30, 'w': 1, 'h': 1, 'variante': 1},
      {'tipo': 'arbol', 'x': 29, 'y': 29, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 4, 'y': 43, 'w': 1, 'h': 1, 'variante': 2},
      {'tipo': 'arbol', 'x': 16, 'y': 43, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 27, 'y': 45, 'w': 1, 'h': 1, 'variante': 1},
      {'tipo': 'arbol', 'x': 40, 'y': 39, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 40, 'y': 45, 'w': 1, 'h': 1, 'variante': 2},
      {'tipo': 'arbusto', 'x': 14, 'y': 27, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbusto', 'x': 29, 'y': 37, 'w': 1, 'h': 1, 'variante': 2},
      {'tipo': 'arbusto', 'x': 25, 'y': 40, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbusto', 'x': 8, 'y': 45, 'w': 1, 'h': 1, 'variante': 2},
      {'tipo': 'arbusto', 'x': 32, 'y': 46, 'w': 1, 'h': 1, 'variante': 0},
      // Caminos que salen del mapa (estilo Pokémon): el sur vuelve al Claro, el resto llegará pronto
      {'tipo': 'borde', 'flecha': 'arriba', 'x': 13, 'y': 0, 'w': 2, 'h': 1, 'destino': {'mapa': 'bosque', 'bloqueo': BLOQUEO_PROXIMAMENTE('bosque')}},
      {'tipo': 'borde', 'flecha': 'derecha', 'x': 43, 'y': 32, 'w': 1, 'h': 2, 'destino': {'mapa': 'costa', 'bloqueo': BLOQUEO_PROXIMAMENTE('costa')}},
      {'tipo': 'borde', 'flecha': 'izquierda', 'x': 0, 'y': 32, 'w': 1, 'h': 2, 'destino': {'mapa': 'picos', 'bloqueo': BLOQUEO_PROXIMAMENTE('picos')}},
      {'tipo': 'borde', 'flecha': 'abajo', 'x': 21, 'y': 49, 'w': 2, 'h': 1, 'destino': {'mapa': 'claro', 'x': 8, 'y': 28.6, 'dir': 'arriba'}},
    ]
  }
});

/* ------------------------- TRIPORTALES (estilo Lost Ark) -------------------------
   Piedras de teletransporte. Se activan al acercarse por primera vez y, desde
   el mapa (M), te llevan a cualquier triportal activado de una zona abierta.
   x, y en tiles (centro del triportal). */
const TRIPORTALES = {
  claro_plaza:  { mapa: 'claro',  nombre: 'Plaza del Claro',      x: 23.5, y: 15.5 },
  claro_torre:  { mapa: 'claro',  nombre: 'Explanada de la Torre',   x: 11.5, y: 10.5 },
  claro_sur:    { mapa: 'claro',  nombre: 'Camino del Sur',       x: 4.5,  y: 25.5 },
  aurora_plaza: { mapa: 'aurora', nombre: 'Plaza de la Fuente',   x: 17.5, y: 30.5 },
  aurora_templo:{ mapa: 'aurora', nombre: 'Escalinata del Templo',  x: 25.5, y: 22.5 },
  aurora_norte: { mapa: 'aurora', nombre: 'Sendero del Bosque',   x: 16.5, y: 7.5 },
  aurora_este:  { mapa: 'aurora', nombre: 'Camino de la Costa',   x: 38.5, y: 30.5 },
  aurora_oeste: { mapa: 'aurora', nombre: 'Camino de los Picos',  x: 4.5,  y: 30.5 }
};
// Cada triportal es un objeto más de su mapa
for (const [id, tp] of Object.entries(TRIPORTALES)) {
  if (!MAPAS[tp.mapa]) continue;
  MAPAS[tp.mapa].objetos.push({ tipo: 'triportal', tp: id, x: tp.x - 0.5, y: tp.y - 0.5, w: 1, h: 1, accionInteraccion: 'usarTriportal', etiqueta: 'Triportal · ' + tp.nombre });
}
