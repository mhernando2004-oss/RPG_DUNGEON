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
  pisosDisponibles: 10,       // el piso 11 y siguientes aún están sellados
  escaladoPorPiso: 0.38,      // +38% de estadísticas enemigas por piso
  escaladoXP: 0.35,           // +35% de XP y oro por piso
  jefes: { 10: 'caballero_sin_rostro' },
  gruposPorPiso: (piso) => Math.min(6, 3 + Math.floor(piso / 2)),
  tamanoMaxGrupo: (piso) => Math.min(5, 2 + Math.ceil(piso / 3)),
  probCofre: 0.65,
  probMimico: 0.3,            // probabilidad de que un cofre sea un mímico (desde el piso 3)

  /** Colores y nombre de cada tramo de la Torre */
  temas: [
    { desde: 1, hasta: 3, nombre: 'Catacumbas húmedas', suelo: '#4a4f60', sueloOscuro: '#363a49', sueloClaro: '#5d6375', muro: '#565b6e', muroOscuro: '#3a3e4d', techo: '#14151d', musgo: '#4f7a4a' },
    { desde: 4, hasta: 6, nombre: 'Criptas olvidadas', suelo: '#5a4e48', sueloOscuro: '#433832', sueloClaro: '#6e6058', muro: '#6a5d55', muroOscuro: '#463b35', techo: '#17120f', musgo: '#8a7a5a' },
    { desde: 7, hasta: 9, nombre: 'Salones sombríos', suelo: '#463f5e', sueloOscuro: '#322c46', sueloClaro: '#58507a', muro: '#4f4870', muroOscuro: '#342e4d', techo: '#0f0c18', musgo: '#6a4f8f' },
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
