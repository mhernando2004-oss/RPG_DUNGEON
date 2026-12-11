/* =====================================================================
   NOVEDADES DE CADA VERSIÓN
   ---------------------------------------------------------------------
   Se muestran abajo en la pantalla de carga y en el aviso de «el juego
   se ha actualizado» que sale en directo a quien esté jugando.

   PARA PUBLICAR UNA VERSIÓN NUEVA:
     1. Sube CONFIG.VERSION_JUEGO en js/nucleo/config.js.
     2. Añade su entrada AL PRINCIPIO de esta lista (la primera es la actual).
     3. Copia la misma versión, título y cambios en version.json (raíz).
   Los jugadores que tengan el juego abierto verán el aviso en menos de un
   minuto después de que GitHub Pages termine de publicar.
   ===================================================================== */
const NOVEDADES = [
  {
    version: '1.3.2', fecha: '11 dic 2026', titulo: 'La cima de la Prueba',
    cambios: [
      'Arreglado el piso 20: ya no se queda la pantalla en negro y sale el Señor de las Cenizas.',
      'Al vencerlo se abre la Puerta de la Cumbre: arriba enciendes la última hoguera y vuelves al Claro con Villa Aurora abierta.',
      'Nuevo botón Novedades en el menú (Esc → Guía) con los cambios de cada versión.'
    ]
  },
  {
    version: '1.3.1', fecha: '11 dic 2026', titulo: 'La Torre, más amable',
    cambios: [
      'Los monstruos de la Torre tienen mucha menos vida: del piso 11 en adelante caen en unos pocos golpes.',
      'Pegan menos, atacan menos seguido, hay menos por piso y salen muchos menos élites.',
      'Ganas un 40 % más de experiencia y los jefes tienen bastante menos vida.'
    ]
  },
  {
    version: '1.3.0', fecha: '11 dic 2026', titulo: 'Siempre al día',
    cambios: [
      'Si sale una versión nueva mientras juegas, te avisamos al momento y puedes actualizar sin perder la partida.',
      'La pantalla de carga enseña las novedades de cada versión.',
      'Si un amigo entra a tu mundo con una versión más nueva, también te avisa.'
    ]
  },
  {
    version: '1.2.1', fecha: '11 dic 2026', titulo: 'Más llevadero',
    cambios: [
      'Los monstruos pegan bastante menos, sobre todo en los pisos altos de la Torre.',
      'Los jefes y sus ataques especiales hacen menos daño.',
      'En la Torre recuperas vida poco a poco cuando ningún monstruo te persigue.'
    ]
  },
  {
    version: '1.2.0', fecha: '11 dic 2026', titulo: 'Valdoria',
    cambios: [
      'El juego pasa a llamarse Valdoria: Ceniza y Alba.',
      'Nueva pantalla de carga: amanece sobre Valdoria.',
      'Arrastra los objetos del inventario para moverlos, equiparlos o tirarlos.'
    ]
  },
  {
    version: '1.1.0', fecha: '10 dic 2026', titulo: 'Mapas y triportales',
    cambios: [
      'Diario de misiones nuevo (J) con buscador y seguimiento.',
      'Minimapa y mapa de zona (M) con triportales para viajar al instante.',
      'Mapa del mundo pintado, con zoom.'
    ]
  },
  {
    version: '1.0.1', fecha: '10 dic 2026', titulo: 'Perfil e inventario',
    cambios: ['Perfil de personaje e inventario renovados (I y C).']
  },
  {
    version: '1.0.0', fecha: '9 dic 2026', titulo: 'Prólogo',
    cambios: [
      'Vista isométrica, arte remodelado y efectos nuevos.',
      'Las técnicas despiertan al nivel 3.',
      'Prólogo con 9 misiones de historia.'
    ]
  }
];
