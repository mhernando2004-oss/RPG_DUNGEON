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
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 28
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 29
      'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',  // 30
    ],
    objetos: [
      {'tipo': 'torre', 'x': 3, 'y': 0, 'w': 8, 'h': 5, 'capa': 'fondo'},
      {'tipo': 'entradaTorre', 'x': 5, 'y': 5, 'w': 4, 'h': 3, 'interaccion': 'entradaTorre', 'etiqueta': 'Entrar', 'areaInteraccion': {'x': 5, 'y': 7, 'w': 4, 'h': 1.2}},
      {'tipo': 'edificio', 'estilo': 'gremio', 'x': 12, 'y': 8, 'w': 8, 'h': 6, 'cartel': 'GREMIO', 'puerta': {'x': 15, 'w': 2, 'destino': {'mapa': 'gremio', 'x': 13, 'y': 16.4, 'dir': 'arriba'}}, 'etiqueta': 'Entrar'},
      {'tipo': 'edificio', 'estilo': 'tienda', 'x': 22, 'y': 7, 'w': 6, 'h': 5, 'cartel': 'TIENDA', 'puertaDecorativa': 25},
      {'tipo': 'edificio', 'estilo': 'alquimista', 'x': 2, 'y': 10, 'w': 5, 'h': 5, 'cartel': 'ALQUIMIA', 'puertaDecorativa': 4},
      {'tipo': 'edificio', 'estilo': 'banco', 'x': 10, 'y': 22, 'w': 6, 'h': 5, 'cartel': 'BANCO', 'puertaDecorativa': 13},
      {'tipo': 'edificio', 'estilo': 'posada', 'x': 19, 'y': 22, 'w': 8, 'h': 5, 'cartel': 'POSADA', 'puertaDecorativa': 22, 'anchoPuerta': 2},
      {'tipo': 'forja', 'x': 26, 'y': 12, 'w': 5, 'h': 3},
      {'tipo': 'fuente', 'x': 13, 'y': 16, 'w': 4, 'h': 4, 'interaccion': 'fuente', 'etiqueta': 'Mirar'},
      {'tipo': 'buzon', 'x': 10, 'y': 12, 'w': 1, 'h': 1, 'accionInteraccion': 'abrirCorreo', 'etiqueta': 'Abrir buzón'},
      {'tipo': 'caldero', 'x': 7, 'y': 13, 'w': 1, 'h': 1},
      {'tipo': 'muneco', 'x': 5, 'y': 20, 'w': 1, 'h': 1, 'interaccion': 'muneco', 'etiqueta': 'Golpear'},
      {'tipo': 'armero', 'x': 7, 'y': 22, 'w': 1, 'h': 1},
      {'tipo': 'hoguera', 'x': 21, 'y': 19, 'w': 1, 'h': 1, 'interaccion': 'hoguera', 'etiqueta': 'Calentarse'},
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
      {'tipo': 'salida', 'x': 12, 'y': 17, 'w': 2, 'h': 1, 'capa': 'suelo', 'destino': {'mapa': 'claro', 'x': 16, 'y': 15.4, 'dir': 'abajo'}},
    ]
  }
};
