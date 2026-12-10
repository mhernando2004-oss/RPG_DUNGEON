/* =====================================================================
   DATOS: ENEMIGOS (bestiario)
   ---------------------------------------------------------------------
   - stats: valores en el piso 1 (suben un 20% por piso, ver TORRE)
   - pisos: [mínimo, máximo] en los que aparece · peso: frecuencia
   - botin: [id, probabilidad, cantidad]
   - habilidades: ataques especiales { nombre, prob, mult, estado, todos }
   - sprite: MITAD IZQUIERDA del dibujo (se refleja para la derecha).
     Letras → colores de 'paleta'. '.' = transparente.
   ===================================================================== */
const ENEMIGOS = {
  rabano: {
    nombre: 'Rábano mágico', descripcion: 'Un rábano que bebió de una fuente encantada. Da latigazos con sus hojas y huele a huerto.',
    stats: { vida: 26, ataque: 8, defensa: 1, velocidad: 6, critico: 4 }, xp: 46, oro: [3, 7], pisos: [1, 4], peso: 8,
    botin: [['gelatina', 0.3, 1], ['pocion_pequena', 0.08, 1]],
    habilidades: [{ nombre: 'Latigazo de hojas', prob: 0.3, mult: 1.2 }],
    paleta: { o: '#1b1d2b', a: '#5aa84a' },
    // Sprite animado del atlas (ROLEWORLD: Cleric Free)
    atlas: { idle: 'rabano_idle', ataque: 'rabano_attack', golpe: 'rabano_hurt', muerte: 'rabano_death', frames: { idle: 6, ataque: 6, golpe: 3, muerte: 6 } }
  },
  slime: {
    nombre: 'Slime', descripcion: 'Una gota de gelatina con hambre. Solo, inofensivo. En grupo, una molestia pegajosa.',
    stats: { vida: 32, ataque: 8, defensa: 2, velocidad: 4, critico: 3 }, xp: 50, oro: [4, 8], pisos: [1, 4], peso: 10,
    botin: [['gelatina', 0.7, 1], ['pocion_pequena', 0.06, 1]],
    habilidades: [{ nombre: 'Salpicón', prob: 0.2, mult: 1.3 }],
    paleta: { o: '#1b3a1e', a: '#6fcf5a', A: '#3f8a3a', b: '#a8f08a', w: '#ffffff', e: '#1b1d2b', m: '#2a5a2a' },
    sprite: [
      '........', '........', '........', '........', '......oo', '....oobb', '...obbaa', '..obwaaa',
      '..obaaaa', '.obaaoea', '.oaaaoea', '.oaaaaaa', '.oaaaaam', '.oAaaaaa', '..oAAAAA', '...ooooo'
    ]
  },
  murcielago: {
    nombre: 'Murciélago', descripcion: 'Vive en los techos de los primeros pisos. Rápido y difícil de acertar; su mordisco hace sangrar.',
    stats: { vida: 24, ataque: 9, defensa: 1, velocidad: 11, critico: 8 }, xp: 52, oro: [3, 7], pisos: [1, 5], peso: 8,
    botin: [['ala_murcielago', 0.65, 1]],
    habilidades: [{ nombre: 'Mordisco', prob: 0.3, mult: 1.0, estado: { id: 'sangrado', prob: 0.5, turnos: 2 } }],
    paleta: { o: '#140f1e', a: '#5a4a70', A: '#3a2d4a', e: '#ff4d4d', w: '#f4f1e8' },
    sprite: [
      '........', '........', '........', 'o....o..', 'oo..oao.', 'oao.oaao', 'oaaoaaaa', 'oaaaaeaa',
      'oaaaaaaa', 'oaAaaaaa', 'oA.oaawa', '.o..oaaa', '....oAAa', '.....ooo', '........', '........'
    ]
  },
  rata: {
    nombre: 'Rata gigante', descripcion: 'Del tamaño de un perro y con peores modales. Su mordisco infecta.',
    stats: { vida: 28, ataque: 10, defensa: 2, velocidad: 8, critico: 5 }, xp: 50, oro: [4, 8], pisos: [1, 4], peso: 8,
    botin: [['cuero', 0.5, 1], ['colmillo', 0.25, 1]],
    habilidades: [{ nombre: 'Mordisco infecto', prob: 0.3, mult: 1.1, estado: { id: 'veneno', prob: 0.6, turnos: 3 } }],
    paleta: { o: '#1b1d2b', a: '#8a7a6a', A: '#5a4c40', b: '#d8b0a8', n: '#e07a8a', e: '#1b1d2b' },
    sprite: [
      '........', '........', '........', '........', '..ooo...', '.obbo.oo', '.obbooaa', '..ooaaaa',
      '...oaeaa', '...oaaaa', '..oaaaab', '..oaaabn', '.oaaaaaa', '.oAaaaaa', '..oAAo..', '...oo...'
    ]
  },
  trasgo: {
    nombre: 'Trasgo', descripcion: 'Pequeño, verde y tramposo. Roba a los aventureros caídos y usa sus cuchillos oxidados.',
    stats: { vida: 45, ataque: 12, defensa: 4, velocidad: 7, critico: 6 }, xp: 60, oro: [8, 15], pisos: [3, 7], peso: 8,
    botin: [['mineral_hierro', 0.4, 1], ['cuero', 0.3, 1], ['colmillo', 0.2, 1], ['pocion_pequena', 0.08, 1]],
    habilidades: [{ nombre: 'Puñal sucio', prob: 0.3, mult: 1.2, estado: { id: 'sangrado', prob: 0.5, turnos: 3 } }],
    paleta: { o: '#132013', a: '#6aa84f', A: '#3f6e30', e: '#ff4d4d', w: '#f4f1e8', c: '#8a5a34', C: '#5c3820' },
    sprite: [
      '........', '........', '....oooo', '...oaaaa', 'o.oaaaaa', 'oaoaaaaa', '.oaaoeaa', '..oaaaaa',
      '...oaawa', '....oooo', '...occcc', '..oacccc', '..oaCccc', '...oCCcc', '...oaao.', '...ooo..'
    ]
  },
  esqueleto: {
    nombre: 'Esqueleto', descripcion: 'Aventureros de otra época que nunca bajaron. Algunos aún llevan la insignia del Gremio.',
    stats: { vida: 52, ataque: 13, defensa: 7, velocidad: 5, critico: 5 }, xp: 64, oro: [8, 14], pisos: [4, 13], peso: 9,
    botin: [['hueso', 0.7, 1], ['mineral_hierro', 0.3, 1]],
    habilidades: [{ nombre: 'Tajo oxidado', prob: 0.3, mult: 1.4 }],
    paleta: { o: '#1b1d2b', a: '#efe8d6', A: '#a89c80', k: '#2a2335', e: '#7dd3ff', w: '#ffffff' },
    sprite: [
      '........', '.....ooo', '....oaaa', '...oaaaa', '...oakea', '...oaaaa', '....oaka', '....oAwA',
      '.....ooo', '...ooaoa', '..oa.oaa', '..oaoaoa', '..o.oaaa', '.....oao', '....oa..', '....ooo.'
    ]
  },
  arana: {
    nombre: 'Araña de la cripta', descripcion: 'Teje en las esquinas oscuras. Su picadura envenena: lleva antídotos.',
    stats: { vida: 40, ataque: 12, defensa: 4, velocidad: 10, critico: 6 }, xp: 62, oro: [6, 12], pisos: [4, 12], peso: 7,
    botin: [['seda_arana', 0.6, 1], ['antidoto', 0.08, 1]],
    habilidades: [{ nombre: 'Picadura', prob: 0.4, mult: 1.0, estado: { id: 'veneno', prob: 0.8, turnos: 3 } }],
    paleta: { o: '#120c18', a: '#4a3a5a', A: '#2a2035', b: '#7a6a8a', e: '#ff4d4d', w: '#f4f1e8' },
    sprite: [
      '........', '........', '........', 'o.......', '.o...ooo', '..o.oaaa', 'o..oaaaa', '.ooaabaa',
      '...oaaaa', 'oo.oaeae', '..ooaaaa', '.o..oaaw', 'o..o.oo.', '..o.....', '.o......', '........'
    ]
  },
  slime_magma: {
    nombre: 'Slime de magma', descripcion: 'Un primo del slime que se ha bañado en lava. Su contacto quema.',
    stats: { vida: 50, ataque: 14, defensa: 5, velocidad: 5, critico: 5 }, xp: 66, oro: [8, 16], pisos: [5, 14], peso: 6,
    botin: [['gelatina', 0.5, 2], ['rubi', 0.05, 1]],
    habilidades: [{ nombre: 'Escupir lava', prob: 0.35, mult: 1.2, estado: { id: 'quemadura', prob: 0.7, turnos: 3 } }],
    paleta: { o: '#3a1208', a: '#f0702a', A: '#b0381c', b: '#ffd85a', w: '#fff3c4', e: '#1b1d2b', m: '#7a2010' },
    spriteDe: 'slime'
  },
  fantasma: {
    nombre: 'Alma en pena', descripcion: 'Restos de quienes la Torre se quedó. Su lamento paraliza de miedo.',
    stats: { vida: 46, ataque: 15, defensa: 3, velocidad: 9, critico: 8 }, xp: 70, oro: [10, 18], pisos: [6, 16], peso: 7,
    botin: [['ectoplasma', 0.6, 1], ['esencia_oscura', 0.15, 1]],
    habilidades: [{ nombre: 'Lamento', prob: 0.3, mult: 0.9, estado: { id: 'aturdimiento', prob: 0.45, turnos: 1 } }],
    paleta: { o: '#2a3456', a: '#cfe6ff', A: '#8fa8d6', b: '#ffffff', k: '#1b1d2b' },
    sprite: [
      '........', '........', '.....ooo', '....oaaa', '...oaaaa', '..obaaaa', '..oaakaa', '..oaakaa',
      '..oaaaaa', '.oaaaaak', '.oaaaaaa', '.oaaaaaa', '.oAaaaaa', '.oAAaAaa', '.oo.oAoA', '......o.'
    ]
  },
  lobo: {
    nombre: 'Lobo sombrío', descripcion: 'Caza en manada en los pisos altos. Sus colmillos desgarran la carne.',
    stats: { vida: 58, ataque: 16, defensa: 5, velocidad: 12, critico: 12 }, xp: 74, oro: [10, 18], pisos: [7, 15], peso: 7,
    botin: [['colmillo', 0.5, 1], ['cuero', 0.5, 1], ['esencia_oscura', 0.1, 1]],
    habilidades: [{ nombre: 'Desgarro', prob: 0.35, mult: 1.3, estado: { id: 'sangrado', prob: 0.6, turnos: 3 } }],
    paleta: { o: '#0e0a16', a: '#4a4060', A: '#2a2238', b: '#7a7090', n: '#1b1d2b', e: '#ff4d4d', w: '#f4f1e8' },
    sprite: [
      '........', '........', '..o.....', '..oo....', '..oao...', '..oaaooo', '...oaaaa', '...oaeaa',
      '...oaaaa', '....oabb', '....oabn', '...oaowo', '..oaaaoo', '.oAaao..', '.oaaao..', '.ooooo..'
    ]
  },
  golem: {
    nombre: 'Golem de piedra', descripcion: 'Un guardián de roca animado por runas. Lento, pero cada golpe hace temblar el suelo.',
    stats: { vida: 95, ataque: 15, defensa: 14, velocidad: 2, critico: 3 }, xp: 85, oro: [12, 22], pisos: [7, 19], peso: 5,
    botin: [['fragmento_piedra', 0.7, 1], ['mineral_plata', 0.35, 1], ['amatista', 0.05, 1], ['diamante', 0.03, 1]],
    habilidades: [{ nombre: 'Puñetazo sísmico', prob: 0.3, mult: 1.6, estado: { id: 'aturdimiento', prob: 0.3, turnos: 1 } }],
    paleta: { o: '#1b1d2b', a: '#8a8c9a', A: '#55576a', b: '#b8bac6', e: '#7dd3ff', c: '#7dd3ff' },
    sprite: [
      '........', '....oooo', '...oaaaa', '...oabaa', '...oaeaa', '...oAaaa', 'oooooooo', 'oaaoaaaa',
      'oabaaaca', 'oaaoaaaa', 'oAAoaaaa', '.oo.oAAA', '....oaaa', '...oaao.', '...oAAo.', '...oooo.'
    ]
  },
  mimico: {
    nombre: 'Mímico', descripcion: 'Parece un cofre. No es un cofre. Si te da tiempo a pensarlo, ya es tarde.',
    stats: { vida: 70, ataque: 17, defensa: 8, velocidad: 6, critico: 10 }, xp: 140, oro: [40, 80], pisos: [3, 20], peso: 1.5,
    botin: [['polvo_estelar', 0.3, 1], ['mineral_plata', 0.4, 1], ['topacio', 0.15, 1], ['rubi', 0.1, 1], ['zafiro', 0.1, 1], ['esmeralda', 0.1, 1]],
    probEquipo: 0.6,
    habilidades: [{ nombre: 'Mordisco voraz', prob: 0.35, mult: 1.7 }],
    paleta: { o: '#1b1d2b', a: '#9e6c43', A: '#6b4423', y: '#f2c14e', w: '#f4f1e8', k: '#2a0f14', r: '#e0484f' },
    sprite: [
      '........', '........', '........', '..oooooo', '.oaaaaaa', '.oayaaaa', '.owowowo', '.okkkkkk',
      '.okkkrrr', '.owowowo', '.oaaaaay', '.oaaaaay', '.oAaaaaa', '.oAAAAAA', '..oooooo', '........'
    ]
  },

  /* ============ PISOS 11-20 (segunda mitad del tutorial) ============ */
  esqueleto_veterano: {
    nombre: 'Esqueleto veterano', descripcion: 'Antiguos capitanes del Gremio. Su armadura oxidada aún para golpes.',
    stats: { vida: 78, ataque: 20, defensa: 12, velocidad: 6, critico: 7 }, xp: 96, oro: [14, 24], pisos: [11, 18], peso: 9,
    botin: [['hueso', 0.7, 2], ['mineral_plata', 0.3, 1], ['esencia_oscura', 0.12, 1]],
    habilidades: [{ nombre: 'Golpe de escudo', prob: 0.3, mult: 1.5, estado: { id: 'aturdimiento', prob: 0.3, turnos: 1 } }],
    paleta: { o: '#120c08', a: '#d8c9a8', A: '#8a7a5a', k: '#3a1a14', e: '#ff5a3a', w: '#ffe0c0' },
    spriteDe: 'esqueleto'
  },
  arana_ceniza: {
    nombre: 'Araña de ceniza', descripcion: 'Vive entre las brasas de los pisos altos. Su veneno arde.',
    stats: { vida: 62, ataque: 19, defensa: 7, velocidad: 12, critico: 9 }, xp: 90, oro: [12, 22], pisos: [11, 17], peso: 7,
    botin: [['seda_arana', 0.6, 2], ['antidoto', 0.1, 1], ['rubi', 0.04, 1]],
    habilidades: [{ nombre: 'Picadura ardiente', prob: 0.4, mult: 1.1, estado: { id: 'quemadura', prob: 0.7, turnos: 3 } }],
    paleta: { o: '#140806', a: '#5a3a2a', A: '#2e1a12', b: '#f0702a', e: '#ffd85a', w: '#fff3c4' },
    spriteDe: 'arana'
  },
  lobo_ceniza: {
    nombre: 'Lobo de ceniza', descripcion: 'Su pelaje humea. Caza en manada y embiste sin aviso.',
    stats: { vida: 84, ataque: 23, defensa: 8, velocidad: 14, critico: 14 }, xp: 104, oro: [14, 26], pisos: [12, 20], peso: 7,
    botin: [['colmillo', 0.6, 2], ['cuero', 0.5, 2], ['esencia_oscura', 0.15, 1]],
    habilidades: [{ nombre: 'Desgarro ígneo', prob: 0.35, mult: 1.4, estado: { id: 'sangrado', prob: 0.6, turnos: 3 } }],
    paleta: { o: '#120606', a: '#5a4a48', A: '#2e2222', b: '#9a8a80', n: '#1b1d2b', e: '#ffb02a', w: '#f4f1e8' },
    spriteDe: 'lobo'
  },
  espectro_igneo: {
    nombre: 'Espectro ígneo', descripcion: 'Un alma que ardió en la Torre. Dispara llamaradas a distancia.',
    stats: { vida: 70, ataque: 24, defensa: 6, velocidad: 10, critico: 10 }, xp: 110, oro: [16, 28], pisos: [13, 20], peso: 7,
    botin: [['ectoplasma', 0.6, 2], ['esencia_oscura', 0.2, 1], ['polvo_estelar', 0.05, 1]],
    habilidades: [{ nombre: 'Llamarada', prob: 0.35, mult: 1.2, estado: { id: 'quemadura', prob: 0.6, turnos: 3 } }],
    paleta: { o: '#3a1208', a: '#ffb070', A: '#e0582a', b: '#fff3c4', k: '#3a1208' },
    spriteDe: 'fantasma'
  },
  golem_obsidiana: {
    nombre: 'Golem de obsidiana', descripcion: 'Roca volcánica con un corazón de magma. Cada pisotón quema el suelo.',
    stats: { vida: 150, ataque: 24, defensa: 22, velocidad: 3, critico: 4 }, xp: 130, oro: [20, 34], pisos: [14, 20], peso: 5,
    botin: [['fragmento_piedra', 0.7, 2], ['mineral_plata', 0.4, 1], ['rubi', 0.06, 1], ['diamante', 0.04, 1]],
    habilidades: [{ nombre: 'Pisotón de magma', prob: 0.3, mult: 1.7, estado: { id: 'quemadura', prob: 0.5, turnos: 2 } }],
    paleta: { o: '#0a0608', a: '#3a3040', A: '#1e1822', b: '#5a5068', e: '#ff7a2a', c: '#ff7a2a' },
    spriteDe: 'golem'
  },

  /* ======================= JEFES ======================= */
  caballero_sin_rostro: {
    nombre: 'Caballero sin Rostro', jefe: true, tamano: 24,
    descripcion: 'Guardián del décimo piso. Dicen que entregó su rostro a la Torre a cambio de no morir jamás. Tiene tres fases y un ataque devastador.',
    stats: { vida: 1150, ataque: 54, defensa: 28, velocidad: 10, critico: 10 }, sinEscalado: true,
    xp: 1500, oro: [400, 500], pisos: [10, 10], peso: 0,
    botin: [['nucleo_guardian', 1, 1], ['esencia_oscura', 1, 3], ['polvo_estelar', 0.6, 2]],
    equipoGarantizado: ['casco_sinrostro', 'armadura_sinrostro', 'espada_vacio', 'baston_vacio', 'daga_vacio', 'arco_vacio'], rarezaMinima: 'raro',
    habilidades: [{ nombre: 'Estocada', prob: 0.25, mult: 1.3, estado: { id: 'sangrado', prob: 0.4, turnos: 3 } }],
    fases: [
      { umbral: 1.0, nombre: 'Primera fase', texto: 'El caballero desenvaina sin decir palabra.' },
      { umbral: 0.6, nombre: 'Furia', texto: 'La armadura se agrieta. Una luz violeta brota de las grietas: ¡el caballero se enfurece!', mods: { ataque: 1.3, velocidad: 1.2 }, tinte: '#7d5cff' },
      { umbral: 0.3, nombre: 'Desesperación', texto: '«...devuélveme... mi rostro...» El caballero ataca sin control.', mods: { ataque: 1.55, defensa: 0.8 }, tinte: '#e0484f' }
    ],
    despedida: ['La armadura se vacía como un cascarón. Del yelmo sale un susurro, casi aliviado:', '«Cien años... sin poder cerrar los ojos. Gracias, aventurero. Sube. Pero no le des a la Torre nada que no puedas perder.»'],
    especial: { nombre: 'Tajo del Vacío', cada: 4, aviso: 'El Caballero sin Rostro alza su espada. La oscuridad se concentra en la hoja...', mult: 2.4, ignoraDefensa: 0.5, estado: { id: 'aturdimiento', prob: 0.5, turnos: 1 } },
    paleta: { o: '#0b0812', a: '#4a4860', A: '#2a283a', b: '#7a789a', k: '#050308', e: '#b9a3ff', y: '#c9a24a', c: '#7a2430', C: '#4a1420' },
    sprite: [
      '............', '........oooo', '.......oaaaa', '......oabaaa', '......oaaaaa', '......oakkkk',
      '......oakkek', '......oakkkk', '.......oyyyy', '....oooooaaa', '...obbbaoaaa', '..obaaaaoaya',
      '..oaaaaaoaaa', '.ocoaaAoaaya', '.occoaoaaaaa', '.occoaoaaaya', '.occoAoaaaaa', '.occo.oAaaaa',
      '.occo.oAAoaa', '.occo.oaao.o', '.ooco.oaao..', '...o..oaao..', '......oAAo..', '......oooo..'
    ]
  },
  senor_cenizas: {
    nombre: 'Señor de las Cenizas', jefe: true, tamano: 24,
    descripcion: 'Guardián del piso 20 y último examen de la Prueba. Custodia la hoguera que abre el camino al mundo. Lleva una espada marcada con dos llamas cruzadas.',
    stats: { vida: 2400, ataque: 92, defensa: 44, velocidad: 12, critico: 14 }, sinEscalado: true,
    xp: 5000, oro: [1200, 1500], pisos: [20, 20], peso: 0,
    botin: [['nucleo_guardian', 1, 2], ['esencia_oscura', 1, 6], ['polvo_estelar', 1, 4]],
    equipoGarantizado: ['casco_sinrostro', 'armadura_sinrostro', 'espada_vacio', 'baston_vacio', 'daga_vacio', 'arco_vacio'], rarezaMinima: 'epico',
    habilidades: [{ nombre: 'Tajo de brasas', prob: 0.3, mult: 1.4, estado: { id: 'quemadura', prob: 0.6, turnos: 3 } }],
    fases: [
      { umbral: 1.0, nombre: 'Primera fase', texto: 'Las brasas forman una armadura alrededor de una espada. En la empuñadura, dos llamas cruzadas.' },
      { umbral: 0.6, nombre: 'Incendio', texto: '«¡Atrás! ¡Nadie cruza hasta estar preparado!» Las llamas se avivan y el guardián se vuelve más rápido.', mods: { ataque: 1.35, velocidad: 1.25 }, tinte: '#f08a24' },
      { umbral: 0.3, nombre: 'Último aliento', texto: '«...¿estás preparado? Entonces demuéstramelo.» El fuego lo devora todo.', mods: { ataque: 1.6, defensa: 0.8 }, tinte: '#e0484f' }
    ],
    despedida: ['Las brasas se apagan una a una. Dentro solo queda un hombre cansado, con manos de herrero.', '«Once años guardando esta puerta... para que nadie más se perdiera como nosotros.»', '«Dile a Garrick que no fue culpa suya. Y que suba alguna vez a calentarse las manos.»', 'La ceniza se lleva el resto. Al fondo de la sala, la hoguera se enciende sola.'],
    especial: { nombre: 'Erupción', cada: 3.5, aviso: 'El Señor de las Cenizas clava su espada en el suelo. ¡La tierra arde!', mult: 2.6, ignoraDefensa: 0.5, estado: { id: 'quemadura', prob: 0.8, turnos: 3 } },
    paleta: { o: '#120604', a: '#4a2a22', A: '#2a1410', b: '#8a4a30', k: '#050302', e: '#ffb02a', y: '#f08a24', c: '#e0484f', C: '#8f2430' },
    spriteDe: 'caballero_sin_rostro'
  }
};
