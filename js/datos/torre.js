/* =====================================================================
   DATOS: LA TORRE
   ---------------------------------------------------------------------
   Cada piso se genera a partir de una plantilla (matriz de tiles) y
   del tema de su tramo. Para añadir pisos: subir pisosDisponibles,
   añadir enemigos con su rango de 'pisos' y el jefe en 'jefes'.
   Leyenda de las plantillas:
     M muro · b baldosa · h abismo · = alfombra
     E escalera (2 de ancho) · S portal de salida (2 de ancho)
     j inicio del jugador · g grupo de enemigos · J jefe
     c cofre · p pilar · t antorcha en la pared
   ===================================================================== */
const TORRE = {
  pisosDisponibles: 20,       // la Torre del tutorial tiene 20 pisos; al final hay una hoguera
  pisosTutorial: 20,          // TODA la Torre es el TUTORIAL: al vencer al piso 20 se abre el mundo
  // Cuánto se refuerzan los monstruos en cada piso (los de pisos altos ya tienen más estadísticas base).
  // v1.3.1: rebajado mucho (antes +38% de todo por piso: en el piso 11 hacían falta ~60 golpes por monstruo)
  escaladoPorPiso: 0.06,          // +6% de vida por piso
  escaladoDefensaPorPiso: 0.05,   // +5% de defensa por piso
  escaladoDanoPorPiso: 0.03,      // +3% de ataque por piso
  escaladoXP: 0.35,           // +35% de XP y oro por piso
  jefes: { 10: 'caballero_sin_rostro', 20: 'senor_cenizas' },
  gruposPorPiso: (piso) => Math.min(5, 3 + Math.floor(piso / 4)),
  tamanoMaxGrupo: (piso) => Math.min(4, 2 + Math.floor(piso / 6)),
  probCofre: 0.65,
  probMimico: 0.3,            // probabilidad de que un cofre sea un mímico (desde el piso 3)

  /** Cristales y menas que decoran cada tramo (sprites del atlas) y el color de su luz */
  decoracion: [
    { desde: 1, hasta: 3, n: [0, 2], sprites: ['mena_1', 'mena_3', 'mena_11'], luz: null },
    { desde: 4, hasta: 10, n: [1, 3], sprites: ['cristal_2', 'cristal_3', 'cristal_lado_2', 'cristal_lado_3', 'cristal_8', 'cristal_lado_8'], luz: '#7ab8ff' },
    { desde: 11, hasta: 13, n: [3, 5], sprites: ['cristal_6', 'cristal_lado_6', 'cristal_lado_14', 'mena_7'], luz: '#ff7a3a' },
    { desde: 14, hasta: 16, n: [3, 6], sprites: ['cristal_1', 'cristal_4', 'cristal_lado_1', 'cristal_lado_4', 'cristal_lado_11'], luz: '#b07aff' },
    { desde: 17, hasta: 19, n: [3, 6], sprites: ['cristal_5', 'cristal_9', 'cristal_lado_5', 'cristal_lado_9', 'cristal_lado_13'], luz: '#7affe0' },
    { desde: 20, hasta: 20, n: [4, 6], sprites: ['cristal_6', 'cristal_lado_6', 'cristal_lado_14'], luz: '#ff4a3a' }
  ],

  /** Colores y nombre de cada tramo de la Torre */
  temas: [
    { desde: 1, hasta: 3, nombre: 'Catacumbas húmedas', suelo: '#4a4f60', sueloOscuro: '#363a49', sueloClaro: '#5d6375', muro: '#565b6e', muroOscuro: '#3a3e4d', techo: '#14151d', musgo: '#4f7a4a' },
    { desde: 4, hasta: 6, nombre: 'Criptas olvidadas', suelo: '#5a4e48', sueloOscuro: '#433832', sueloClaro: '#6e6058', muro: '#6a5d55', muroOscuro: '#463b35', techo: '#17120f', musgo: '#8a7a5a' },
    { desde: 7, hasta: 9, nombre: 'Salones sombríos', suelo: '#463f5e', sueloOscuro: '#322c46', sueloClaro: '#58507a', muro: '#4f4870', muroOscuro: '#342e4d', techo: '#0f0c18', musgo: '#6a4f8f' },
    { desde: 11, hasta: 13, nombre: 'Forja abandonada', suelo: '#4e3a36', sueloOscuro: '#382826', sueloClaro: '#644a44', muro: '#5a423c', muroOscuro: '#3a2a26', techo: '#140a08', musgo: '#a8481c' },
    { desde: 14, hasta: 16, nombre: 'Galerías de obsidiana', suelo: '#34303e', sueloOscuro: '#24202c', sueloClaro: '#46405a', muro: '#3c3648', muroOscuro: '#26222e', techo: '#08060c', musgo: '#f08a24' },
    { desde: 17, hasta: 19, nombre: 'Salones de ceniza', suelo: '#4a4440', sueloOscuro: '#36302c', sueloClaro: '#605852', muro: '#544c46', muroOscuro: '#3a3430', techo: '#100c0a', musgo: '#c9a26a' },
    { desde: 20, hasta: 20, nombre: 'Trono de las Cenizas', suelo: '#3e2a24', sueloOscuro: '#2a1a16', sueloClaro: '#563a30', muro: '#4a3028', muroOscuro: '#2e1c16', techo: '#0c0604', musgo: '#e0484f' },
    { desde: 10, hasta: 10, nombre: 'Sala del Guardián', suelo: '#3a3048', sueloOscuro: '#2a2236', sueloClaro: '#4e4260', muro: '#43384f', muroOscuro: '#2c2436', techo: '#0b0810', musgo: '#7a2430' }
  ],

  plantillas: [
    { nombre: 'Salón de pilares', tiles: [
      'MMMMMMMMMMMMMMMMMMMMMM',
      'MMMMMtMMMMMMMMMMtMMMMM',
      'MMbbbbbbbbEEbbbbbbbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbpbbbbbgbbbbbbpbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbgbbbpbbbbbbpbbbgbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbpbbbbbbbbbbbbpbcMM',
      'MMbbbbbbbbgbbbbbbbbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbbbbbbbbjbbbbbbbbMM',
      'MMbbbbbbbbSSbbbbbbbbMM',
      'MMMMMMMMMMMMMMMMMMMMMM'
    ] },
    { nombre: 'Galería en cruz', tiles: [
      'MMMMMMMMMMMMMMMMMMMMMM',
      'MMMtMMMMMMMMMMMMMMtMMM',
      'MMbbbbbbbbEEbbbbbbbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbgbbbMMbbbbMMbbbgbMM',
      'MMbbbbbMMbbbbMMbbbbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMMMMbbbbbgbbbbbbMMMMM',
      'MMMMMbbbbbbbbbbbbMMMMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbcbbbMMbbbbMMbbbgbMM',
      'MMbbbbbMMbbbbMMbbbbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbbbbbbbbjbbbbbbbbMM',
      'MMbbbbbbbbSSbbbbbbbbMM',
      'MMMMMMMMMMMMMMMMMMMMMM'
    ] },
    { nombre: 'Sala del pozo', tiles: [
      'MMMMMMMMMMMMMMMMMMMMMM',
      'MMMMMMtMMMMMMMMtMMMMMM',
      'MMbbbbbbbbEEbbbbbbbbMM',
      'MMbgbbbbbbbbbbbbbbgbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbbbbhhhhhhhhbbbbbMM',
      'MMbbpbbhhhhhhhhbbpbbMM',
      'MMbbbbbhhhhhhhhbbbbbMM',
      'MMbgbbbbbbbbbbbbbbcbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbbbbbbbgbbbbbbbbbMM',
      'MMbbpbbbbbbbbbbbbpbbMM',
      'MMbbbbbbbbbbbbbbbbbbMM',
      'MMbbbbbbbbbjbbbbbbbbMM',
      'MMbbbbbbbbSSbbbbbbbbMM',
      'MMMMMMMMMMMMMMMMMMMMMM'
    ] }
  ],

  plantillaJefe: { nombre: 'Sala del Guardián', tiles: [
    'MMMMMMMMMMMMMMMMMMMMMM',
    'MMMMtMMMMMMMMMMMMtMMMM',
    'MMbbbbbbbbEEbbbbbbbbMM',
    'MMbbbbbbbbbbbbbbbbbbMM',
    'MMbbpbbbbbJbbbbbbpbbMM',
    'MMbbbbbbbb==bbbbbbbbMM',
    'MMbbpbbbbb==bbbbbpbbMM',
    'MMbbbbbbbb==bbbbbbbbMM',
    'MMbbbbbbbb==bbbbbbbbMM',
    'MMbbpbbbbb==bbbbbpbbMM',
    'MMbbbbbbbb==bbbbbbbbMM',
    'MMbbbbbbbb==bbbbbbbbMM',
    'MMbbpbbbbb==bbbbbpbbMM',
    'MMbbbbbbbb==jbbbbbbbMM',
    'MMbbbbbbbbSSbbbbbbbbMM',
    'MMMMMMMMMMMMMMMMMMMMMM'
  ] }
};

/* =====================================================================
   LA CUMBRE: sala a la que lleva la puerta del piso 20 tras vencer al
   guardián. Tiene la última hoguera de la Prueba: al encenderla se
   completa la Torre y se vuelve al Claro con Villa Aurora abierta.
   ===================================================================== */
MAPAS.cumbre = {
  nombre: 'La Cumbre de la Torre',
  subtitulo: 'Donde duerme la última hoguera',
  ancho: 12, alto: 11,
  exterior: false, relleno: 'M',
  musica: 'torre',
  ambiente: { oscuridad: 0.62 },
  tema: { nombre: 'Cumbre de la Torre', suelo: '#5c5048', sueloOscuro: '#433a34', sueloClaro: '#72645a', muro: '#62544c', muroOscuro: '#433832', techo: '#120d0a', musgo: '#e8b050' },
  inicio: { x: 6, y: 9.3, dir: 'arriba' },
  tiles: [
    'MMMMMMMMMMMM',
    'MMMMMMMMMMMM',
    'MMbbbbbbbbMM',
    'MMbbbbbbbbMM',
    'MMbbbbbbbbMM',
    'MMbbb==bbbMM',
    'MMbbb==bbbMM',
    'MMbbb==bbbMM',
    'MMbbb==bbbMM',
    'MMbbb==bbbMM',
    'MMMMMMMMMMMM'
  ],
  objetos: [
    { tipo: 'antorchaPared', x: 3, y: 1, w: 1, h: 1 },
    { tipo: 'antorchaPared', x: 8, y: 1, w: 1, h: 1 },
    { tipo: 'pilar', x: 3, y: 3, w: 1, h: 1 },
    { tipo: 'pilar', x: 8, y: 3, w: 1, h: 1 },
    { tipo: 'pilar', x: 3, y: 7, w: 1, h: 1 },
    { tipo: 'pilar', x: 8, y: 7, w: 1, h: 1 },
    { tipo: 'imagen', sprite: 'cristal_6', x: 2, y: 2, w: 1, h: 1, brillo: true, colisionRel: [3, 8, 10, 7], luz: { radio: 30, color: '#ffb050', intensidad: 0.7, alto: 8 } },
    { tipo: 'imagen', sprite: 'cristal_lado_6', x: 9, y: 2, w: 1, h: 1, espejo: true, brillo: true, colisionRel: [3, 8, 10, 7], luz: { radio: 30, color: '#ffb050', intensidad: 0.7, alto: 8 } },
    // La hoguera: primero fría; al usarla se oculta y aparece la encendida
    { tipo: 'hogueraFria', x: 5.5, y: 4, w: 1, h: 1, accionInteraccion: 'encenderHogueraCumbre', etiqueta: 'Encender la hoguera' },
    { tipo: 'hoguera', x: 5.5, y: 4, w: 1, h: 1, apagado: true, hogueraCumbre: true }
  ]
};
