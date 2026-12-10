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
  /* ---------------- Villa Aurora (zona principal) ---------------- */
  {
    id: 'alcaldesa', nombre: 'Alcaldesa Brisa', mapa: 'aurora', x: 18.5, y: 31.6, dir: 'derecha',
    apariencia: { piel: '#f6cba6', pelo: '#b03aa0', peinado: 'melena', ojos: '#3a3fd0', ropa: '#3e6fb0' },
    retrato: 'retrato_mujer_lila',
    frases: [
      'Bienvenido a Villa Aurora. Si estás aquí es que la hoguera del piso 20 ha vuelto a arder. Hacía mucho que no pasaba.',
      'De esta plaza salen los caminos de todo el reino. El Bosque al norte, la Costa al este, los Picos al oeste. Pronto se abrirán todos.',
      'La hoguera de la plaza te lleva a cualquier lugar que ya conozcas. Úsala para volver al Claro cuando lo necesites.'
    ],
    burbujas: ['Bienvenido a Aurora.', 'Hermoso día para un viaje.']
  },
  {
    id: 'guardia_norte', nombre: 'Guardia Tomás', mapa: 'aurora', x: 15.6, y: 3.9, dir: 'abajo',
    apariencia: { piel: '#f6cba6', pelo: '#5a4636', peinado: 'corto', ojos: '#6b8aa8', ropa: '#3e6fb0' },
    retrato: 'retrato_hombre',
    accesorios: ['casco'],
    frases: [
      'El camino al Bosque Susurrante está cerrado por orden de la alcaldesa. Hay cosas en los árboles que no salen en ningún bestiario.',
      'Hace una semana pasó por aquí una mujer con un mapa enorme. No me dejó pararla. Ni siquiera la vi moverse.'
    ],
    burbujas: ['Nadie pasa al bosque.', '...']
  },
  {
    id: 'nina_aurora', nombre: 'Lía', mapa: 'aurora', x: 26, y: 40, dir: 'abajo',
    apariencia: { piel: '#f6cba6', pelo: '#e0484f', peinado: 'coleta', ojos: '#3b2a20', ropa: '#5aa84a' },
    ruta: [[26, 40], [30, 40], [30, 43], [26, 43]],
    frases: [
      '¿Has visto el estanque? ¡Una vez vi un pez dorado! Mamá dice que fue un reflejo. Mamá no lo vio.',
      'Cuando sea mayor voy a subir la Torre como tú. Y luego la bajo. Eso es lo difícil, ¿no?'
    ],
    burbujas: ['¡La la la!', '¡Un pez dorado!']
  },
  /* ======================= GREMIO ======================= */
  {
    id: 'recepcionista', nombre: 'Mirella', mapa: 'gremio', x: 13, y: 4.3, dir: 'abajo',
    apariencia: { piel: '#f6cba6', pelo: '#241a16', peinado: 'melena', ojos: '#3e8f4f', ropa: '#3e6fb0' },
    retrato: 'retrato_mujer', dialogo: 'recepcionista', alcance: 18,
    burbujas: ['¡Siguiente!', 'Cuántos formularios...', 'Firma aquí. Y aquí.']
  },
  {
    id: 'garrick', nombre: 'Garrick', mapa: 'gremio', x: 20.5, y: 4.3, dir: 'abajo',
    apariencia: { piel: '#c58660', pelo: '#9a9aa6', peinado: 'rapado', ojos: '#3b2a20', ropa: '#5b4a3a' },
    accesorios: ['barba'], dialogo: 'garrick',
    burbujas: ['Piso 2...', 'Hmpf.', '...']
  },
  {
    id: 'borin', nombre: 'Borin', mapa: 'gremio', x: 2.5, y: 8.85, dir: 'derecha', sentado: true,
    apariencia: { piel: '#e2a87e', pelo: '#9b5530', peinado: 'rapado', ojos: '#3b2a20', ropa: '#7a6a55' },
    accesorios: ['barba'],
    frases: [
      'Los slimes del piso 1 parecen inofensivos. Hasta que se juntan diez y te rodean.',
      'En mis tiempos subíamos a la Torre sin pociones. Por eso quedamos tan pocos de mis tiempos.',
      'Una buena armadura vale más que una espada brillante. Apúntatelo en algún sitio que no se moje.'
    ],
    burbujas: ['¡Otra ronda!', '¡Ja, ja, ja!']
  },
  {
    id: 'sera', nombre: 'Sera', mapa: 'gremio', x: 5.5, y: 8.85, dir: 'izquierda', sentado: true,
    apariencia: { piel: '#ffe3cc', pelo: '#e8c068', peinado: 'coleta', ojos: '#3e8f4f', ropa: '#4d8a4a' },
    frases: [
      'Dicen que la Torre cambia de forma cada noche. Yo he subido tres veces al piso 1 y nunca era el mismo.',
      'Brann, el herrero, puede mejorar tu arma. Si falla, no la pierdes. Si sale bien, la oyes cantar.',
      'Las antorchas de la Puerta nunca se apagan. Nadie las enciende tampoco.'
    ]
  },
  {
    id: 'pim', nombre: 'Pim', mapa: 'gremio', x: 2.5, y: 13.85, dir: 'derecha', sentado: true,
    apariencia: { piel: '#f6cba6', pelo: '#6f8fd6', peinado: 'puntas', ojos: '#2f6db0', ropa: '#7c4fa3' },
    frases: [
      '¡Yo también soy nuevo! Rango F. Bueno, F de «Fuerte», digo yo.',
      'Estoy ahorrando para un bastón mejor. Los de Tobías crujen al lanzar hechizos.',
      'Me han dicho que el guardián del piso 10 no tiene cara. ¿Cómo come? ¿Come? ¿Necesita comer?'
    ],
    burbujas: ['¡Bola de fuego! ...uy.', 'F de Fuerte, F de Fuerte...']
  },
  {
    id: 'nyx', nombre: 'Nyx', mapa: 'gremio', x: 22.5, y: 8.85, dir: 'izquierda', sentado: true,
    apariencia: { piel: '#97623f', pelo: '#2a2135', peinado: 'melena', ojos: '#c23b3b', ropa: '#3a3f4b' },
    accesorios: ['capucha'],
    frases: [
      '...',
      'Quien sube sin preparar nada no vuelve. Quien prepara demasiado no llega a subir. Busca el punto medio.',
      'Alguien deja cartas sin remite en el buzón del Claro. No soy yo. Pero las leo.'
    ]
  },
  {
    id: 'rolf', nombre: 'Rolf', mapa: 'gremio', x: 19.5, y: 8.85, dir: 'derecha', sentado: true,
    apariencia: { piel: '#e2a87e', pelo: '#2a2135', peinado: 'corto', ojos: '#3b2a20', ropa: '#b8432f' },
    frases: [
      'Dormir en la posada te deja como nuevo. Diez monedas bien gastadas. Y la sopa de Marta resucita a cualquiera.',
      'Mira el buzón de vez en cuando. El Gremio manda pagas y avisos... y a veces otra cosa.',
      'Los pícaros envenenan, los magos queman, los arqueros no fallan y los guerreros aguantan. Elige tu manera de sobrevivir.'
    ]
  },
  {
    id: 'hilda', nombre: 'Hilda', mapa: 'gremio', x: 22.5, y: 13.85, dir: 'izquierda', sentado: true,
    apariencia: { piel: '#c58660', pelo: '#d6452b', peinado: 'largo', ojos: '#c9a227', ropa: '#2f7f86' },
    frases: [
      'Cada diez pisos hay un guardián. El del décimo es un caballero que entregó su cara a la Torre para no morir nunca.',
      'Si quieres técnicas nuevas, Kael te las enseña en el Claro. Grita mucho, pero sabe lo que hace.',
      '¡Brindo por el primero que pase del piso 2! Llevo once años con la jarra en alto. Me pesa el brazo.'
    ],
    burbujas: ['¡Salud!', '¡Por los que vuelven!']
  },

  /* ======================= EL CLARO ======================= */
  {
    id: 'guardia', nombre: 'Aldric', mapa: 'claro', x: 9.4, y: 8.9, dir: 'abajo',
    apariencia: { piel: '#e2a87e', pelo: '#5a3723', peinado: 'corto', ojos: '#3b2a20', ropa: '#5d6b85' },
    accesorios: ['casco'], dialogo: 'guardia',
    burbujas: ['Nadie pasa sin licencia.', '...', 'Once años sin incidentes.']
  },
  {
    id: 'mercader', nombre: 'Tobías', mapa: 'claro', x: 23.5, y: 12.9, dir: 'abajo',
    apariencia: { piel: '#f6cba6', pelo: '#9b5530', peinado: 'corto', ojos: '#3e8f4f', ropa: '#c9922e' },
    accesorios: ['barba'], dialogo: 'mercader',
    burbujas: ['¡Ofertas, ofertas!', '¡Pociones recién hechas!', '¡Espadas casi sin muescas!']
  },
  {
    id: 'herrero', nombre: 'Brann', mapa: 'claro', x: 25.6, y: 14.8, dir: 'derecha',
    apariencia: { piel: '#c58660', pelo: '#2a2135', peinado: 'rapado', ojos: '#3b2a20', ropa: '#8f4a2f' },
    accesorios: ['barba', 'gorro', 'delantal'], dialogo: 'herrero',
    burbujas: ['*clang* *clang*', 'Este acero canta.', 'Más fuego...']
  },
  {
    id: 'alquimista', nombre: 'Morgana', mapa: 'claro', x: 8.5, y: 13.9, dir: 'izquierda',
    apariencia: { piel: '#ffe3cc', pelo: '#8c5cc2', peinado: 'largo', ojos: '#8b3fa8', ropa: '#5e3a8a' },
    accesorios: ['sombrero'], dialogo: 'alquimista',
    burbujas: ['Una pizca más...', '¡Ups!', 'Burbujea bien.']
  },
  {
    id: 'posadera', nombre: 'Marta', mapa: 'posada', x: 3.5, y: 4.3, dir: 'abajo',
    apariencia: { piel: '#e2a87e', pelo: '#5a3723', peinado: 'mono', ojos: '#3b2a20', ropa: '#b8432f' },
    accesorios: ['delantal'], dialogo: 'posadera', alcance: 18,
    burbujas: ['¡Camas calientes!', '¡Hay sopa!']
  },
  {
    id: 'banquero', nombre: 'Don Ferrán', mapa: 'banco', x: 7, y: 4.3, dir: 'abajo',
    apariencia: { piel: '#f6cba6', pelo: '#efeae0', peinado: 'corto', ojos: '#6b7280', ropa: '#3a3f4b' },
    accesorios: ['gafas'], dialogo: 'banquero', alcance: 18
  },
  {
    id: 'entrenador', nombre: 'Kael', mapa: 'claro', x: 7.6, y: 17.7, dir: 'abajo',
    apariencia: { piel: '#97623f', pelo: '#2a2135', peinado: 'coleta', ojos: '#c9a227', ropa: '#b8432f' },
    dialogo: 'entrenador',
    burbujas: ['¡Pies firmes!', '¡Uno, dos!', '¡Respira!']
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
      '¡De mayor voy a ser aventurera de rango S! El primer rango S de verdad.',
      'Mi madre dice que no me acerque a la Torre. ¿Tú vas a entrar? ¿Me traes algo?',
      '¡La fuente tiene monedas en el fondo! Pero si las coges, la Torre se enfada.'
    ],
    burbujas: ['¡Ji, ji!', '¡No me pillas!', '¡Rango S!']
  },
  {
    id: 'lino', nombre: 'Lino el bardo', mapa: 'claro', x: 3, y: 16.9, dir: 'derecha',
    apariencia: { piel: '#f6cba6', pelo: '#d6652b', peinado: 'melena', ojos: '#3e8f4f', ropa: '#4a7a4a' },
    retrato: 'retrato_pelirrojo',
    ruta: [[3, 16.9], [10, 16.9]],
    frases: [
      '♪ Cien pisos tiene la Torre, y ninguno sabe a miel... ♪',
      'Busco una historia para mi próxima balada. Una con final feliz, para variar. ¿Te ofreces?',
      'Dicen que en el último piso te espera un deseo. Yo creo que te espera una escalera más. Pero rima peor.'
    ],
    burbujas: ['♪ La-la-lá ♪', '♪ Cien pisos... ♪']
  },
  {
    id: 'dax', nombre: 'Dax', mapa: 'claro', x: 8.6, y: 10.5, dir: 'abajo',
    apariencia: { piel: '#c58660', pelo: '#2a2135', peinado: 'puntas', ojos: '#3b2a20', ropa: '#3e6fb0' },
    ruta: [[8.6, 10.5], [8.6, 12.8]],
    frases: [
      'Rango E desde ayer. ¡Rango E! El piso 1 está chupado... casi.',
      'Consejo de colega: si te quedan pociones, no huyas. Si no te quedan, huye. Es muy sencillo.',
      'Llevo tres días delante de la Puerta. Estoy... calentando. Sí. Calentando.'
    ],
    burbujas: ['¿Hoy? ¿Mañana?', 'Venga, venga...']
  }
];
