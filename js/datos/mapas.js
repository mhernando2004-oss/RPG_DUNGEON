/* =====================================================================
   DATOS: MAPAS
   ---------------------------------------------------------------------
   Cada mapa es una matriz de texto: cada carácter es un tile (ver
   datos/tiles.js). Para editar el mapa basta con cambiar letras.
     .  hierba      ,  flores     :  camino     s  losas de piedra
     r  arena       ~  agua       T  bosque     #  roca / acantilado
     F  valla       W  pared      _  suelo      =  alfombra   D  salida
   Las coordenadas de objetos y NPCs van en tiles (x = columna, y = fila).
   - objetos: edificios, muebles y decoración (graficos/objetos.js)
   - capa 'fondo' | 'pared' | 'suelo' se dibujan sin ordenar por profundidad
   - puerta.destino / destino: cambia de zona con fundido
   - interaccion: id del diálogo en datos/dialogos.js
   ===================================================================== */
const MAPAS = {
  claro: {
    nombre: 'El Claro',
    ancho: 34, alto: 31,
    exterior: true,
    inicio: {'x': 16, 'y': 15.4, 'dir': 'abajo'},
    puntos: {'frenteTorre': {'x': 7, 'y': 9.2}, 'puertaGremio': {'x': 16, 'y': 15.2}, 'entradaTorre': {'x': 112, 'y': 121.6}},
    tiles: [
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 0
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 1
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 2
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 3
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 4
      'TT##############################TT',  // 5
      'TT##############################TT',  // 6
      'TT##############################TT',  // 7
      'TT....::...,.........,..........TT',  // 8
      'TTT...::.......................TTT',  // 9
      'TTT...::.......................TTT',  // 10
      'TT....::,.......................TT',  // 11
      'TT....::................,:......TT',  // 12
      'TT....::.................:.....,TT',  // 13
      'TT....::...ssssssss,.....:......TT',  // 14
      'TT..:.::...ssssssss......:......TT',  // 15
      'TT:::::::::ssssssss:::::::::::::TT',  // 16
      'TT:::::::::ssssssss:::::::::::::TT',  // 17
      'TTFFFrrFF,.ssssssss.........~~~.TT',  // 18
      'TTFrrrrrF.,ssssssss........~~~~~TT',  // 19
      'TTFrrrrrF.,ssssssss,....,,.~~~~~TT',  // 20
      'TTFrrrrrF...,...............~~~.TT',  // 21
      'TTFrrrrrF...................,...TT',  // 22
      'TTFFFFFFF.......,...............TT',  // 23
      'TT..............................TT',  // 24
      'TT..,,..........................TT',  // 25
      'TT...........:..................TT',  // 26
      'TTTT...........TT........,....TTTT',  // 27
      'TTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTT',  // 28
      'TTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTT',  // 29
      'TTTTTTT::TTTTTTTTTTTTTTTTTTTTTTTTT',  // 30
    ],
    objetos: [
      {'tipo': 'torre', 'x': 3, 'y': 0, 'w': 8, 'h': 5, 'capa': 'fondo'},
      {'tipo': 'entradaTorre', 'x': 5, 'y': 5, 'w': 4, 'h': 3, 'interaccion': 'entradaTorre', 'etiqueta': 'Entrar', 'areaInteraccion': {'x': 5, 'y': 7, 'w': 4, 'h': 1.2}},
      {'tipo': 'edificio', 'estilo': 'gremio', 'x': 12, 'y': 8, 'w': 8, 'h': 6, 'cartel': 'GREMIO', 'puerta': {'x': 15, 'w': 2, 'destino': {'mapa': 'gremio', 'x': 13, 'y': 16.4, 'dir': 'arriba'}}, 'etiqueta': 'Entrar'},
      {'tipo': 'edificio', 'estilo': 'tienda', 'x': 22, 'y': 7, 'w': 6, 'h': 5, 'cartel': 'TIENDA', 'puertaDecorativa': 25},
      {'tipo': 'edificio', 'estilo': 'alquimista', 'x': 2, 'y': 10, 'w': 5, 'h': 5, 'cartel': 'ALQUIMIA', 'puertaDecorativa': 4},
      {'tipo': 'edificio', 'estilo': 'banco', 'x': 10, 'y': 22, 'w': 6, 'h': 5, 'cartel': 'BANCO', 'puerta': {'x': 13, 'w': 1, 'destino': {'mapa': 'banco', 'x': 7, 'y': 8.4, 'dir': 'arriba'}}, 'etiqueta': 'Entrar'},
      {'tipo': 'edificio', 'estilo': 'posada', 'x': 19, 'y': 22, 'w': 8, 'h': 5, 'cartel': 'POSADA', 'puerta': {'x': 22, 'w': 2, 'destino': {'mapa': 'posada', 'x': 9, 'y': 10.4, 'dir': 'arriba'}}, 'etiqueta': 'Entrar'},
      {'tipo': 'forja', 'x': 26, 'y': 12, 'w': 5, 'h': 3},
      {'tipo': 'fuente', 'x': 13, 'y': 16, 'w': 4, 'h': 4, 'interaccion': 'fuente', 'etiqueta': 'Mirar'},
      {'tipo': 'buzon', 'x': 10, 'y': 12, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirCorreo', 'etiqueta': 'Abrir buzón'},
      {'tipo': 'imagen', 'sprite': 'caldero_alquimia', 'x': 7, 'y': 13, 'w': 2, 'h': 1, 'colisionRel': [2, 2, 28, 12], 'luz': {'radio': 30, 'color': '#9fe37a', 'intensidad': 0.5}},
      {'tipo': 'muneco', 'x': 5, 'y': 20, 'w': 1, 'h': 1, 'interaccion': 'muneco', 'etiqueta': 'Golpear'},
      {'tipo': 'armero', 'x': 7, 'y': 22, 'w': 1, 'h': 1},
      {'tipo': 'hoguera', 'x': 21, 'y': 19, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirMapaMundo', 'etiqueta': 'Hoguera: mapa del mundo'},
      {'tipo': 'cartel', 'x': 9, 'y': 27, 'w': 1, 'h': 1, 'interaccion': 'cartelClaroSur', 'etiqueta': 'Leer'},
      {'tipo': 'borde', 'flecha': 'abajo', 'x': 7, 'y': 30, 'w': 2, 'h': 1, 'destino': {'mapa': 'aurora', 'x': 21.5, 'y': 47.2, 'dir': 'arriba', 'bloqueo': {'flag': 'tutorialCompletado', 'texto': 'El camino a Villa Aurora está cerrado: supera los 20 pisos de la Torre (el tutorial).'}}},
      {'tipo': 'tronco', 'x': 20, 'y': 18, 'w': 1, 'h': 1},
      {'tipo': 'tronco', 'x': 22, 'y': 20, 'w': 1, 'h': 1},
      {'tipo': 'cartel', 'x': 9, 'y': 9, 'w': 1, 'h': 1, 'interaccion': 'cartel', 'etiqueta': 'Leer'},
      {'tipo': 'munecoNieve', 'x': 30, 'y': 23, 'w': 1, 'h': 1, 'interaccion': 'munecoNieve', 'etiqueta': 'Mirar'},
      {'tipo': 'farola', 'x': 11, 'y': 10, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 20, 'y': 13, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 8, 'y': 16, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 24, 'y': 18, 'w': 1, 'h': 1},
      {'tipo': 'farola', 'x': 10, 'y': 21, 'w': 1, 'h': 1},
      {'tipo': 'barril', 'x': 21, 'y': 11, 'w': 1, 'h': 1},
      {'tipo': 'cajas', 'x': 28, 'y': 11, 'w': 1, 'h': 1},
      {'tipo': 'arbol', 'x': 3, 'y': 8, 'w': 1, 'h': 1, 'variante': 1},
      {'tipo': 'arbol', 'x': 20, 'y': 8, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 29, 'y': 8, 'w': 1, 'h': 1, 'variante': 1},
      {'tipo': 'arbol', 'x': 9, 'y': 19, 'w': 1, 'h': 1, 'variante': 2},
      {'tipo': 'arbol', 'x': 17, 'y': 24, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 28, 'y': 24, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 3, 'y': 25, 'w': 1, 'h': 1, 'variante': 2},
      {'tipo': 'arbol', 'x': 26, 'y': 21, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbol', 'x': 18, 'y': 21, 'w': 1, 'h': 1, 'variante': 1},
      {'tipo': 'arbusto', 'x': 21, 'y': 10, 'w': 1, 'h': 1, 'variante': 2},
      {'tipo': 'arbusto', 'x': 9, 'y': 10, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbusto', 'x': 16, 'y': 22, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbusto', 'x': 21, 'y': 21, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbusto', 'x': 7, 'y': 26, 'w': 1, 'h': 1, 'variante': 0},
      {'tipo': 'arbusto', 'x': 21, 'y': 18, 'w': 1, 'h': 1, 'variante': 2},
    ]
  },
  gremio: {
    nombre: 'Gremio de Aventureros',
    ancho: 26, alto: 18,
    exterior: false,
    ambiente: {'oscuridad': 0.18},
    inicio: {'x': 13, 'y': 7.2, 'dir': 'arriba'},
    tiles: [
      'WWWWWWWWWWWWWWWWWWWWWWWWWW',  // 0
      'WWWWWWWWWWWWWWWWWWWWWWWWWW',  // 1
      'WWWWWWWWWWWWWWWWWWWWWWWWWW',  // 2
      'W________________________W',  // 3
      'W________________________W',  // 4
      'W________========________W',  // 5
      'W__________====__________W',  // 6
      'W__________====__________W',  // 7
      'W__________====__________W',  // 8
      'W__________====__________W',  // 9
      'W__________====__________W',  // 10
      'W__________====__________W',  // 11
      'W__________====__________W',  // 12
      'W__________====__________W',  // 13
      'W__________====__________W',  // 14
      'W__________====__________W',  // 15
      'W__________====__________W',  // 16
      'WWWWWWWWWWWWDDWWWWWWWWWWWW',  // 17
    ],
    objetos: [
      {'tipo': 'tablon', 'x': 2, 'y': 1, 'w': 4, 'h': 2, 'capa': 'pared', 'accionInteraccion': 'abrirTablon', 'etiqueta': 'Ver misiones', 'areaInteraccion': {'x': 2, 'y': 2.5, 'w': 4, 'h': 1}},
      {'tipo': 'placa', 'x': 19, 'y': 1, 'w': 3, 'h': 2, 'capa': 'pared', 'interaccion': 'placaRecords', 'etiqueta': 'Leer', 'areaInteraccion': {'x': 19, 'y': 2.5, 'w': 3, 'h': 1}},
      {'tipo': 'ventana', 'x': 7, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'ventana', 'x': 17, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'estandarte', 'x': 10, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'estandarte', 'x': 15, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'escudoGremio', 'x': 12, 'y': 1, 'w': 2, 'h': 2, 'capa': 'pared'},
      {'tipo': 'chimenea', 'x': 22, 'y': 1, 'w': 3, 'h': 3},
      {'tipo': 'mostrador', 'x': 9, 'y': 3, 'w': 8, 'h': 2},
      {'tipo': 'mesa', 'x': 3, 'y': 8, 'w': 2, 'h': 1},
      {'tipo': 'taburete', 'x': 2, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'taburete', 'x': 5, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'mesa', 'x': 3, 'y': 13, 'w': 2, 'h': 1},
      {'tipo': 'taburete', 'x': 2, 'y': 13, 'w': 1, 'h': 1},
      {'tipo': 'taburete', 'x': 5, 'y': 13, 'w': 1, 'h': 1},
      {'tipo': 'mesa', 'x': 20, 'y': 8, 'w': 2, 'h': 1},
      {'tipo': 'taburete', 'x': 19, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'taburete', 'x': 22, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'mesa', 'x': 20, 'y': 13, 'w': 2, 'h': 1},
      {'tipo': 'taburete', 'x': 19, 'y': 13, 'w': 1, 'h': 1},
      {'tipo': 'taburete', 'x': 22, 'y': 13, 'w': 1, 'h': 1},
      {'tipo': 'barril', 'x': 1, 'y': 3, 'w': 1, 'h': 1},
      {'tipo': 'barril', 'x': 1, 'y': 4, 'w': 1, 'h': 1},
      {'tipo': 'barril', 'x': 24, 'y': 15, 'w': 1, 'h': 1},
      {'tipo': 'cajas', 'x': 24, 'y': 16, 'w': 1, 'h': 1},
      {'tipo': 'cajas', 'x': 1, 'y': 16, 'w': 1, 'h': 1},
      {'tipo': 'maceta', 'x': 8, 'y': 3, 'w': 1, 'h': 1},
      {'tipo': 'maceta', 'x': 17, 'y': 3, 'w': 1, 'h': 1},
      {'tipo': 'estanteria', 'x': 1, 'y': 9, 'w': 1, 'h': 2},
      {'tipo': 'imagen', 'sprite': 'estatua', 'x': 9, 'y': 15, 'w': 2, 'h': 1, 'sombra': true, 'colisionRel': [2, 2, 28, 14]},
      {'tipo': 'imagen', 'sprite': 'estatua', 'x': 16, 'y': 15, 'w': 2, 'h': 1, 'sombra': true, 'espejo': true, 'colisionRel': [2, 2, 28, 14]},
      {'tipo': 'imagen', 'sprite': 'candelabro', 'x': 7, 'y': 4, 'w': 1, 'h': 1, 'colisionRel': [5, 10, 6, 6], 'luz': {'radio': 40, 'color': '#ffcf7a', 'intensidad': 0.8, 'alto': 40, 'parpadeo': true}},
      {'tipo': 'imagen', 'sprite': 'candelabro', 'x': 18, 'y': 4, 'w': 1, 'h': 1, 'colisionRel': [5, 10, 6, 6], 'luz': {'radio': 40, 'color': '#ffcf7a', 'intensidad': 0.8, 'alto': 40, 'parpadeo': true}},
      {'tipo': 'salida', 'x': 12, 'y': 17, 'w': 2, 'h': 1, 'capa': 'suelo', 'destino': {'mapa': 'claro', 'x': 16, 'y': 15.4, 'dir': 'abajo'}},
    ]
  },

  /* ---------------- Interior del BANCO ---------------- */
  banco: {
    nombre: 'Banco del Claro',
    musica: 'gremio',
    subtitulo: 'Usa la caja fuerte para guardar tus cosas',
    ancho: 14, alto: 10,
    exterior: false,
    ambiente: {'oscuridad': 0.15},
    inicio: {'x': 7, 'y': 8.4, 'dir': 'arriba'},
    tiles: [
      'WWWWWWWWWWWWWW',  // 0
      'WWWWWWWWWWWWWW',  // 1
      'WWWWWWWWWWWWWW',  // 2
      'W____________W',  // 3
      'W____________W',  // 4
      'W____====____W',  // 5
      'W_____==_____W',  // 6
      'W_____==_____W',  // 7
      'W_____==_____W',  // 8
      'WWWWWWDDWWWWWW',  // 9
    ],
    objetos: [
      {'tipo': 'ventana', 'x': 2, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'ventana', 'x': 11, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'estandarte', 'x': 5, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'estandarte', 'x': 8, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'mostrador', 'x': 4, 'y': 3, 'w': 6, 'h': 2},
      {'tipo': 'cajaFuerte', 'x': 11, 'y': 3, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirBanco', 'etiqueta': 'Abrir caja fuerte'},
      {'tipo': 'cajaFuerte', 'x': 12, 'y': 3, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirBanco', 'etiqueta': 'Abrir caja fuerte'},
      {'tipo': 'vitrina', 'x': 1, 'y': 6, 'w': 2, 'h': 1},
      {'tipo': 'vitrina', 'x': 11, 'y': 6, 'w': 2, 'h': 1},
      {'tipo': 'maceta', 'x': 1, 'y': 3, 'w': 1, 'h': 1},
      {'tipo': 'maceta', 'x': 1, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'maceta', 'x': 12, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'salida', 'x': 6, 'y': 9, 'w': 2, 'h': 1, 'capa': 'suelo', 'destino': {'mapa': 'claro', 'x': 13.5, 'y': 27.6, 'dir': 'abajo'}},
    ]
  },

  /* ---------------- Interior de la POSADA ---------------- */
  posada: {
    nombre: 'Posada El Último Escalón',
    musica: 'gremio',
    subtitulo: 'Compra tu habitación al fondo',
    ancho: 18, alto: 12,
    exterior: false,
    ambiente: {'oscuridad': 0.2},
    inicio: {'x': 9, 'y': 10.4, 'dir': 'arriba'},
    tiles: [
      'WWWWWWWWWWWWWWWWWW',  // 0
      'WWWWWWWWWWWWWWWWWW',  // 1
      'WWWWWWWWWWWWWWWWWW',  // 2
      'W________________W',  // 3
      'W________________W',  // 4
      'W_______==_______W',  // 5
      'W_______==_______W',  // 6
      'W_______==_______W',  // 7
      'W_______==_______W',  // 8
      'W_______==_______W',  // 9
      'W_______==_______W',  // 10
      'WWWWWWWWDDWWWWWWWW',  // 11
    ],
    objetos: [
      {'tipo': 'ventana', 'x': 6, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'estandarte', 'x': 11, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'puertaInterior', 'x': 8, 'y': 1, 'w': 2, 'h': 2, 'capa': 'pared', 'accionInteraccion': 'entrarHabitacion', 'etiqueta': 'Tu habitación', 'areaInteraccion': {'x': 8, 'y': 2.5, 'w': 2, 'h': 1.2}},
      {'tipo': 'chimenea', 'x': 13, 'y': 1, 'w': 3, 'h': 3},
      {'tipo': 'mostrador', 'x': 1, 'y': 3, 'w': 5, 'h': 2},
      {'tipo': 'barril', 'x': 1, 'y': 5, 'w': 1, 'h': 1},
      {'tipo': 'barril', 'x': 1, 'y': 6, 'w': 1, 'h': 1},
      {'tipo': 'mesa', 'x': 3, 'y': 8, 'w': 2, 'h': 1},
      {'tipo': 'taburete', 'x': 2, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'taburete', 'x': 5, 'y': 8, 'w': 1, 'h': 1},
      {'tipo': 'mesa', 'x': 12, 'y': 6, 'w': 2, 'h': 1},
      {'tipo': 'taburete', 'x': 11, 'y': 6, 'w': 1, 'h': 1},
      {'tipo': 'taburete', 'x': 14, 'y': 6, 'w': 1, 'h': 1},
      {'tipo': 'mesa', 'x': 12, 'y': 9, 'w': 2, 'h': 1},
      {'tipo': 'taburete', 'x': 11, 'y': 9, 'w': 1, 'h': 1},
      {'tipo': 'taburete', 'x': 14, 'y': 9, 'w': 1, 'h': 1},
      {'tipo': 'cajas', 'x': 16, 'y': 10, 'w': 1, 'h': 1},
      {'tipo': 'imagen', 'sprite': 'candelabro', 'x': 11, 'y': 4, 'w': 1, 'h': 1, 'colisionRel': [5, 10, 6, 6], 'luz': {'radio': 40, 'color': '#ffcf7a', 'intensidad': 0.8, 'alto': 40, 'parpadeo': true}},
      {'tipo': 'imagen', 'sprite': 'mesa_mantel', 'x': 5, 'y': 6, 'w': 3, 'h': 1, 'colisionRel': [2, 2, 44, 12]},
      {'tipo': 'maceta', 'x': 7, 'y': 3, 'w': 1, 'h': 1},
      {'tipo': 'maceta', 'x': 10, 'y': 3, 'w': 1, 'h': 1},
      {'tipo': 'salida', 'x': 8, 'y': 11, 'w': 2, 'h': 1, 'capa': 'suelo', 'destino': {'mapa': 'claro', 'x': 23, 'y': 27.6, 'dir': 'abajo'}},
    ]
  },

  /* ---------------- Tu HABITACIÓN (se compra en la posada) ---------------- */
  habitacion: {
    nombre: 'Tu habitación',
    musica: 'gremio',
    subtitulo: 'Cama gratis y baúl privado',
    ancho: 10, alto: 8,
    exterior: false,
    ambiente: {'oscuridad': 0.22},
    inicio: {'x': 5, 'y': 6.4, 'dir': 'arriba'},
    tiles: [
      'WWWWWWWWWW',  // 0
      'WWWWWWWWWW',  // 1
      'WWWWWWWWWW',  // 2
      'W________W',  // 3
      'W___===__W',  // 4
      'W___===__W',  // 5
      'W________W',  // 6
      'WWWWDDWWWW',  // 7
    ],
    objetos: [
      {'tipo': 'ventana', 'x': 3, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'ventana', 'x': 6, 'y': 1, 'w': 1, 'h': 2, 'capa': 'pared'},
      {'tipo': 'imagen', 'sprite': 'cama_cuadro', 'x': 1, 'y': 4, 'w': 2, 'h': 2, 'colisionRel': [0, -6, 32, 36], 'accionInteraccion': 'dormir', 'etiqueta': 'Dormir', 'areaInteraccion': {'x': 1, 'y': 3, 'w': 2, 'h': 3.3}},
      {'tipo': 'imagen', 'sprite': 'cesta_flores', 'x': 3, 'y': 3, 'w': 1, 'h': 1, 'sinColision': true, 'dy': -2},
      {'tipo': 'imagen', 'sprite': 'libro_abierto', 'x': 6, 'y': 3, 'w': 1, 'h': 1, 'sinColision': true, 'dy': -1},
      {'tipo': 'baul', 'x': 8, 'y': 3, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirBanco', 'etiqueta': 'Abrir baúl'},
      {'tipo': 'estanteria', 'x': 8, 'y': 4, 'w': 1, 'h': 2},
      {'tipo': 'maceta', 'x': 1, 'y': 6, 'w': 1, 'h': 1},
      {'tipo': 'salida', 'x': 4, 'y': 7, 'w': 2, 'h': 1, 'capa': 'suelo', 'destino': {'mapa': 'posada', 'x': 9, 'y': 3.8, 'dir': 'abajo'}},
    ]
  }
};
