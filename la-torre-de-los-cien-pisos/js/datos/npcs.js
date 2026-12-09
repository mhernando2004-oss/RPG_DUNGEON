/* =====================================================================
   DATOS: NPCs
   ---------------------------------------------------------------------
   - mapa: en qué zona aparece
   - x, y: posición de los pies en tiles (pueden tener decimales)
   - dir: hacia dónde mira ('abajo', 'arriba', 'izquierda', 'derecha')
   - apariencia: igual que la del jugador (colores + peinado)
   - accesorios: detalles extra del sprite (gafas, barba, gorro, delantal,
                 sombrero, casco, capucha)
   - dialogo: id en datos/dialogos.js   |  frases: líneas sueltas aleatorias
   - burbujas: frases cortas que dice en voz alta al pasear
   - ruta: puntos (en tiles) por los que pasea
   - sentado: se dibuja sentado (taburetes del gremio)
   - mision: muestra un "!" encima (da misiones secundarias)
   ===================================================================== */
const NPCS = [
  /* ======================= GREMIO ======================= */
  {
    id: 'recepcionista', nombre: 'Mirella', mapa: 'gremio', x: 13, y: 4.3, dir: 'abajo',
    apariencia: { piel: '#f6cba6', pelo: '#5a3723', peinado: 'mono', ojos: '#2f6db0', ropa: '#3e6fb0' },
    accesorios: ['gafas'], dialogo: 'recepcionista', alcance: 18,
    burbujas: ['¡Siguiente!', 'Cuántos formularios...', '¿Otra vez sin firmar?']
  },
  {
    id: 'garrick', nombre: 'Garrick', mapa: 'gremio', x: 20.5, y: 4.3, dir: 'abajo',
    apariencia: { piel: '#c58660', pelo: '#9a9aa6', peinado: 'rapado', ojos: '#3b2a20', ropa: '#5b4a3a' },
    accesorios: ['barba'], dialogo: 'garrick',
    burbujas: ['Piso 2... maldita sea.', 'Hmpf.']
  },
  {
    id: 'borin', nombre: 'Borin', mapa: 'gremio', x: 2.5, y: 8.85, dir: 'derecha', sentado: true,
    apariencia: { piel: '#e2a87e', pelo: '#9b5530', peinado: 'rapado', ojos: '#3b2a20', ropa: '#7a6a55' },
    accesorios: ['barba'],
    frases: [
      'Los slimes del piso 1 parecen inofensivos. Hasta que se juntan diez.',
      'En mis tiempos subíamos a la Torre sin pociones. Y así nos fue.',
      'Una buena armadura vale más que una espada brillante. Apúntatelo.'
    ],
    burbujas: ['¡Otra ronda!', 'Ja, ja, ja!']
  },
  {
    id: 'sera', nombre: 'Sera', mapa: 'gremio', x: 5.5, y: 8.85, dir: 'izquierda', sentado: true,
    apariencia: { piel: '#ffe3cc', pelo: '#e8c068', peinado: 'coleta', ojos: '#3e8f4f', ropa: '#4d8a4a' },
    frases: [
      'Dicen que la Torre cambia de forma cada noche. Yo no me lo creo... del todo.',
      'El herrero del Claro puede mejorar tu arma. Si falla, al menos no la pierdes.',
      '¿Has visto la puerta de la Torre de cerca? Las antorchas nunca se apagan.'
    ]
  },
  {
    id: 'pim', nombre: 'Pim', mapa: 'gremio', x: 2.5, y: 13.85, dir: 'derecha', sentado: true,
    apariencia: { piel: '#f6cba6', pelo: '#6f8fd6', peinado: 'puntas', ojos: '#2f6db0', ropa: '#7c4fa3' },
    frases: [
      '¡Yo también soy nuevo! Rango F, como tú. Bueno, como todo el mundo al principio.',
      'Estoy ahorrando para un bastón mejor. Los elixires de maná de la alquimista son carísimos.',
      'Me han dicho que el guardián del piso 10 tiene varias fases. ¡Varias!'
    ],
    burbujas: ['¡Bola de fuego! ...uy.', 'Rango F, rango F...']
  },
  {
    id: 'nyx', nombre: 'Nyx', mapa: 'gremio', x: 22.5, y: 8.85, dir: 'izquierda', sentado: true,
    apariencia: { piel: '#97623f', pelo: '#2a2135', peinado: 'melena', ojos: '#c23b3b', ropa: '#3a3f4b' },
    accesorios: ['capucha'],
    frases: [
      '...',
      'Quien sube sin preparar nada no vuelve. Quien prepara demasiado, tampoco sube. Busca el equilibrio.',
      'El banquero guarda lo que no te cabe en la mochila. Útil, si piensas sobrevivir.'
    ]
  },
  {
    id: 'rolf', nombre: 'Rolf', mapa: 'gremio', x: 19.5, y: 8.85, dir: 'derecha', sentado: true,
    apariencia: { piel: '#e2a87e', pelo: '#2a2135', peinado: 'corto', ojos: '#3b2a20', ropa: '#b8432f' },
    frases: [
      'Si duermes en la posada recuperas fuerzas. Diez monedas bien gastadas.',
      'Mira el buzón de vez en cuando. El gremio manda recompensas y avisos.',
      'Los pícaros envenenan, los magos queman y los guerreros aguantan. Elige bien tu estilo.'
    ]
  },
  {
    id: 'hilda', nombre: 'Hilda', mapa: 'gremio', x: 22.5, y: 13.85, dir: 'izquierda', sentado: true,
    apariencia: { piel: '#c58660', pelo: '#d6452b', peinado: 'largo', ojos: '#c9a227', ropa: '#2f7f86' },
    frases: [
      'Cada diez pisos hay un guardián. Del décimo dicen que es un caballero sin rostro.',
      'Antes de subir, habla con el entrenador del Claro. Te enseñará habilidades nuevas.',
      '¡Brindo por la primera persona que pase del piso 2! Ojalá seas tú.'
    ],
    burbujas: ['¡Salud!']
  },

  /* ======================= EL CLARO ======================= */
  {
    id: 'guardia', nombre: 'Aldric', mapa: 'claro', x: 9.4, y: 8.9, dir: 'abajo',
    apariencia: { piel: '#e2a87e', pelo: '#5a3723', peinado: 'corto', ojos: '#3b2a20', ropa: '#5d6b85' },
    accesorios: ['casco'], dialogo: 'guardia',
    burbujas: ['Nadie pasa sin licencia.', '...']
  },
  {
    id: 'mercader', nombre: 'Tobías', mapa: 'claro', x: 23.5, y: 12.9, dir: 'abajo',
    apariencia: { piel: '#f6cba6', pelo: '#9b5530', peinado: 'corto', ojos: '#3e8f4f', ropa: '#c9922e' },
    accesorios: ['barba'], dialogo: 'mercader',
    burbujas: ['¡Ofertas, ofertas!', '¡Pociones frescas!', '¡Espadas casi nuevas!']
  },
  {
    id: 'herrero', nombre: 'Brann', mapa: 'claro', x: 25.6, y: 14.8, dir: 'derecha',
    apariencia: { piel: '#c58660', pelo: '#2a2135', peinado: 'rapado', ojos: '#3b2a20', ropa: '#8f4a2f' },
    accesorios: ['barba', 'gorro', 'delantal'], dialogo: 'herrero',
    burbujas: ['*clang* *clang*', 'Este acero canta.']
  },
  {
    id: 'alquimista', nombre: 'Morgana', mapa: 'claro', x: 8.5, y: 13.9, dir: 'izquierda',
    apariencia: { piel: '#ffe3cc', pelo: '#8c5cc2', peinado: 'largo', ojos: '#8b3fa8', ropa: '#5e3a8a' },
    accesorios: ['sombrero'], dialogo: 'alquimista',
    burbujas: ['Una pizca más...', '¡Ups!', 'Burbujea bien.']
  },
  {
    id: 'posadera', nombre: 'Marta', mapa: 'claro', x: 18.0, y: 24.5, dir: 'derecha',
    apariencia: { piel: '#e2a87e', pelo: '#5a3723', peinado: 'mono', ojos: '#3b2a20', ropa: '#b8432f' },
    accesorios: ['delantal'], dialogo: 'posadera',
    burbujas: ['¡Camas calientes!', '¡Hay sopa!']
  },
  {
    id: 'banquero', nombre: 'Don Ferrán', mapa: 'claro', x: 9.4, y: 24.8, dir: 'derecha',
    apariencia: { piel: '#f6cba6', pelo: '#efeae0', peinado: 'corto', ojos: '#6b7280', ropa: '#3a3f4b' },
    accesorios: ['gafas'], dialogo: 'banquero'
  },
  {
    id: 'entrenador', nombre: 'Kael', mapa: 'claro', x: 7.6, y: 17.7, dir: 'abajo',
    apariencia: { piel: '#97623f', pelo: '#2a2135', peinado: 'coleta', ojos: '#c9a227', ropa: '#b8432f' },
    dialogo: 'entrenador',
    burbujas: ['¡Postura!', '¡Uno, dos!']
  },
  {
    id: 'gregor', nombre: 'Abuelo Gregor', mapa: 'claro', x: 26.2, y: 20.4, dir: 'derecha',
    apariencia: { piel: '#e2a87e', pelo: '#efeae0', peinado: 'rapado', ojos: '#3b2a20', ropa: '#6d5a44' },
    accesorios: ['barba'], dialogo: 'gregor', mision: true
  },
  {
    id: 'rosa', nombre: 'Rosa', mapa: 'claro', x: 20, y: 16.9, dir: 'derecha',
    apariencia: { piel: '#f6cba6', pelo: '#9b5530', peinado: 'coleta', ojos: '#3e8f4f', ropa: '#4d8a4a' },
    dialogo: 'rosa', mision: true,
    ruta: [[20, 16.9], [29, 16.9]],
    burbujas: ['Gelatina, gelatina...']
  },
  {
    id: 'lina', nombre: 'Lina', mapa: 'claro', x: 12.5, y: 14.8, dir: 'abajo',
    apariencia: { piel: '#ffe3cc', pelo: '#e8c068', peinado: 'coleta', ojos: '#2f6db0', ropa: '#e2789b' },
    ruta: [[12.5, 14.8], [18.5, 14.8], [18.5, 20.6], [12.5, 20.6]],
    frases: [
      '¡De mayor voy a ser aventurera de rango S!',
      'Mi madre dice que no me acerque a la Torre. ¿Tú vas a entrar?',
      '¡La fuente tiene monedas en el fondo! Pero si las coges, da mala suerte.'
    ],
    burbujas: ['¡Ji, ji!', '¡No me pillas!', '¡Rango S!']
  },
  {
    id: 'lino', nombre: 'Lino el bardo', mapa: 'claro', x: 3, y: 16.9, dir: 'derecha',
    apariencia: { piel: '#f6cba6', pelo: '#d6452b', peinado: 'melena', ojos: '#3e8f4f', ropa: '#2f7f86' },
    ruta: [[3, 16.9], [10, 16.9]],
    frases: [
      '♪ Cien pisos tiene la torre, y ninguno sabe a miel... ♪',
      'Busco una gran historia para mi próxima balada. ¿Te apetece protagonizarla?',
      'Dicen que en el piso 100 te espera un deseo. ¡Menudo final para una canción!'
    ],
    burbujas: ['♪ La-la-lá ♪', '♪ Cien pisos... ♪']
  },
  {
    id: 'dax', nombre: 'Dax', mapa: 'claro', x: 8.6, y: 10.5, dir: 'abajo',
    apariencia: { piel: '#c58660', pelo: '#2a2135', peinado: 'puntas', ojos: '#3b2a20', ropa: '#3e6fb0' },
    ruta: [[8.6, 10.5], [8.6, 12.8]],
    frases: [
      'Rango E desde ayer. ¡Rango E! El piso 1 está chupado... casi.',
      'Consejo de colega: no huyas de un combate si todavía te quedan pociones.',
      'Estoy esperando a que quiten la barrera de la Torre. Llevo tres días aquí plantado.'
    ],
    burbujas: ['¿Cuándo abren?', 'Venga, venga...']
  }
];
