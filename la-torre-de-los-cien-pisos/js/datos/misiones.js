/* =====================================================================
   DATOS: MISIONES Y RANGOS
   ---------------------------------------------------------------------
   tipo: principal | secundaria | tablon | diaria
   dador / entregar: id del NPC ('tablon' = tablón del gremio)
   requiere: { mision, rango, piso, nivel }
   objetivos (cada uno con 'texto'):
     piso {piso}                 → llegar a ese piso de la Torre
     jefe {piso}                 → derrotar al guardián de ese piso
     matar {enemigo, cantidad}   · matarCualquiera {cantidad}
     recolectar {objeto, cantidad} (se entrega al completar)
     forjar · mejorarOForjar · habilidad · despejar · posada · cofre
     usarHabilidad · hablar      (todos con {cantidad})
   botin: objeto de misión que sueltan ciertos enemigos mientras está activa
   recompensa: { oro, xp, puntos (de gremio), objetos: [[id, n, rareza]] }
   ===================================================================== */
const MISIONES = {
  /* ============================ PRINCIPALES ============================ */
  p1_primer_paso: {
    tipo: 'principal', nombre: 'El primer paso', dador: 'recepcionista', entregar: 'recepcionista',
    descripcion: 'Mirella quiere comprobar que sabes volver de la Torre. Sube al piso 1 y regresa al gremio.',
    objetivos: [{ tipo: 'piso', piso: 1, texto: 'Llega al piso 1 de la Torre' }],
    recompensa: { oro: 60, xp: 80, puntos: 12, objetos: [['pocion_pequena', 3]] },
    textos: {
      oferta: ['Tu primera misión oficial: sube al piso 1 de la Torre y vuelve con vida.', 'La entrada está al norte del Claro. Si las cosas se ponen feas, usa el portal azul de la sala para salir.'],
      progreso: 'La Torre está al norte del Claro. Sube al piso 1 y vuelve.',
      completar: ['¡Has vuelto! Y de una pieza. Eso ya es más de lo que hacen muchos.', 'Aquí tienes tu recompensa. El gremio empieza a fijarse en ti.']
    }
  },
  p2_record: {
    tipo: 'principal', nombre: 'Más allá del récord', dador: 'recepcionista', entregar: 'recepcionista', requiere: { mision: 'p1_primer_paso' },
    descripcion: 'Nadie ha pasado del piso 2 en once años. Llega al piso 3 y haz historia.',
    objetivos: [{ tipo: 'piso', piso: 3, texto: 'Llega al piso 3 (supera el récord del gremio)' }],
    recompensa: { oro: 180, xp: 300, puntos: 30, objetos: [['elixir_fuerza', 1], ['pocion', 2]] },
    textos: {
      oferta: ['Te lo voy a pedir en serio: supera el récord. Llega al piso 3.', 'Prepárate bien. Forja, compra pociones y entrena con Kael antes de subir.'],
      progreso: 'El récord sigue en el piso 2. Te toca a ti cambiarlo.',
      completar: ['¡Piso 3! He tenido que repintar la placa de récords. ¡Con tu nombre!', 'Garrick ha invitado a una ronda. Eso no había pasado nunca.']
    }
  },
  p3_criptas: {
    tipo: 'principal', nombre: 'Las criptas olvidadas', dador: 'recepcionista', entregar: 'recepcionista', requiere: { mision: 'p2_record' },
    descripcion: 'Los pisos 4 a 6 parecen una cripta antigua. Explora hasta el piso 5 e informa.',
    objetivos: [{ tipo: 'piso', piso: 5, texto: 'Llega al piso 5' }],
    recompensa: { oro: 300, xp: 600, puntos: 40, objetos: [['zafiro', 1], ['pocion', 3]] },
    textos: {
      oferta: ['Los archivos hablan de criptas a partir del piso 4. Queremos saber qué hay. Llega al piso 5.'],
      progreso: 'Llega al piso 5 y vuelve a contármelo.',
      completar: ['Esqueletos con insignias del gremio... Esto va a necesitar una investigación.', 'Toma, te lo has ganado.']
    }
  },
  p4_sombras: {
    tipo: 'principal', nombre: 'Salones sombríos', dador: 'recepcionista', entregar: 'recepcionista', requiere: { mision: 'p3_criptas' },
    descripcion: 'Algo te escribe cartas desde la Torre. Sube hasta el piso 8.',
    objetivos: [{ tipo: 'piso', piso: 8, texto: 'Llega al piso 8' }],
    recompensa: { oro: 450, xp: 1200, puntos: 60, objetos: [['topacio', 1], ['elixir_suerte', 1]] },
    textos: {
      oferta: ['¿Una carta sin remitente que habla del décimo piso? No me gusta nada.', 'Sube hasta el piso 8. Con cuidado.'],
      progreso: 'El piso 8. Y no hagas caso de cartas raras.',
      completar: ['Has llegado al piso 8. Ya solo quedan dos para el guardián.', 'Todo el gremio está pendiente de ti.']
    }
  },
  p5_guardian: {
    tipo: 'principal', nombre: 'El Caballero sin Rostro', dador: 'recepcionista', entregar: 'recepcionista', requiere: { mision: 'p4_sombras' },
    descripcion: 'El guardián del piso 10 bloquea el ascenso. Derrótalo.',
    objetivos: [{ tipo: 'jefe', piso: 10, texto: 'Derrota al guardián del piso 10' }],
    recompensa: { oro: 1000, xp: 1500, puntos: 120, objetos: [['polvo_estelar', 3], ['diamante', 1]] },
    textos: {
      oferta: ['Ha llegado el momento. El Caballero sin Rostro espera en el piso 10.', 'Tiene varias fases y un ataque devastador que avisa antes de lanzarlo. Cuando lo veas venir, cúrate.'],
      progreso: 'El guardián del piso 10 sigue en pie.',
      completar: ['...lo has conseguido. Has derrotado a un guardián de la Torre.', 'Escribiré tu nombre en la placa con letras de oro. Y el gremio entero te debe una.']
    }
  },

  /* ============================ SECUNDARIAS ============================ */
  s_colgante: {
    tipo: 'secundaria', nombre: 'El colgante perdido', dador: 'gregor', entregar: 'gregor',
    descripcion: 'El nieto de Gregor perdió el colgante de su madre en los primeros pisos. Seguro que se lo ha tragado un slime.',
    objetivos: [{ tipo: 'recolectar', objeto: 'colgante_plata', cantidad: 1, texto: 'Encuentra el colgante de plata (slimes, pisos 1-3)' }],
    botin: { enemigo: 'slime', objeto: 'colgante_plata', prob: 0.4 },
    recompensa: { oro: 80, xp: 120, puntos: 10, objetos: [['esmeralda', 1]] },
    textos: {
      oferta: ['Ay, ay... ¿Eres del Gremio? ¡Qué suerte!', 'Mi nieto subió al piso 1 y perdió el colgante de su madre. Él volvió. El colgante, no.', 'Seguro que se lo tragó uno de esos slimes. ¿Me ayudarías?'],
      progreso: 'Un colgante de plata con una piedra azul. Algún slime lo tendrá...',
      completar: ['¡Es este! ¡El colgante de mi hija!', 'No tengo mucho, pero toma esto. Era de mi época de aventurero.']
    }
  },
  s_mermelada: {
    tipo: 'secundaria', nombre: 'Mermelada del bosque', dador: 'rosa', entregar: 'rosa',
    descripcion: 'Rosa hace conservas con gelatina de slime. Necesita cinco.',
    objetivos: [{ tipo: 'recolectar', objeto: 'gelatina', cantidad: 5, texto: 'Consigue 5 gelatinas de slime' }],
    recompensa: { oro: 50, xp: 80, puntos: 8, objetos: [['pocion_pequena', 3]] },
    textos: {
      oferta: ['¡Uf! ¿Sabes qué necesito? Gelatina de slime. Para las conservas.', 'No pongas esa cara: con un poco de azúcar está buenísima. ¿Me traes cinco?'],
      progreso: 'Cinco gelatinas, cielo. Los slimes del piso 1 tienen de sobra.',
      completar: ['¡Perfecto! Esta tarde hago mermelada.', 'Toma, unas pociones caseras. Saben un poco a slime, pero curan.']
    }
  },
  s_brann: {
    tipo: 'secundaria', nombre: 'Manos a la forja', dador: 'herrero', entregar: 'herrero',
    descripcion: 'Brann quiere ver si sabes usar un martillo. Forja cualquier objeto.',
    objetivos: [{ tipo: 'forjar', cantidad: 1, texto: 'Forja un objeto en la forja' }],
    recompensa: { oro: 40, xp: 60, puntos: 8, objetos: [['mineral_hierro', 4]] },
    textos: {
      oferta: ['¿Sabes por qué los aventureros mueren en la Torre? Equipo malo.', 'Tráeme materiales y forja algo tú mismo. Quiero verlo.'],
      progreso: 'Venga, forja algo. Lo que sea. Hasta una daga torcida vale.',
      completar: ['Hmm. No está mal. Nada mal.', 'Toma minerales. Con práctica, sacarás piezas épicas.']
    }
  },
  s_kael: {
    tipo: 'secundaria', nombre: 'Primera lección', dador: 'entrenador', entregar: 'entrenador',
    descripcion: 'Kael quiere que aprendas tu primera habilidad (necesitas nivel 2).',
    objetivos: [{ tipo: 'habilidad', cantidad: 1, texto: 'Aprende una habilidad con Kael' }],
    recompensa: { oro: 40, xp: 80, puntos: 8, objetos: [['pocion_mana', 2]] },
    textos: {
      oferta: ['Golpear a lo loco solo te lleva hasta el piso 1.', 'Cuando subas a nivel 2, ven y te enseñaré tu primera técnica.'],
      progreso: 'Sube de nivel y ven a aprender tu primera habilidad.',
      completar: ['¡Eso es! Ya tienes una técnica de verdad.', 'Recuerda: las habilidades gastan maná y tardan en recargarse.']
    }
  },
  s_dax: {
    tipo: 'secundaria', nombre: 'Cosas que vuelan', dador: 'dax', entregar: 'dax',
    descripcion: 'Dax odia los murciélagos. Elimina seis.',
    objetivos: [{ tipo: 'matar', enemigo: 'murcielago', cantidad: 6, texto: 'Derrota 6 murciélagos' }],
    recompensa: { oro: 60, xp: 100, puntos: 10, objetos: [['anillo_cobre', 1, 'pococomun']] },
    textos: {
      oferta: ['Oye, tú. ¿Te dan miedo los murciélagos? A mí no. Nada. Para nada.', '...Vale, un poco. ¿Me haces el favor de quitar unos cuantos de en medio?'],
      progreso: 'Seis murciélagos. Me quedo aquí vigilando la puerta, ¿eh?',
      completar: ['¡Genial! Ahora sí que subo. Mañana. O pasado.', 'Toma, encontré este anillo. A mí me queda pequeño.']
    }
  },
  s_morgana: {
    tipo: 'secundaria', nombre: 'Ingrediente espectral', dador: 'alquimista', entregar: 'alquimista', requiere: { piso: 5 },
    descripcion: 'Morgana necesita ectoplasma de las almas en pena de los pisos 6 a 10.',
    objetivos: [{ tipo: 'recolectar', objeto: 'ectoplasma', cantidad: 3, texto: 'Consigue 3 ectoplasmas' }],
    recompensa: { oro: 150, xp: 300, puntos: 15, objetos: [['elixir_suerte', 2]] },
    textos: {
      oferta: ['Ahora que subes más alto... ¿has visto almas en pena?', 'Su ectoplasma es perfecto para el elixir de la suerte. Tráeme tres.'],
      progreso: 'Tres ectoplasmas. Las almas en pena aparecen a partir del piso 6.',
      completar: ['¡Fresquísimo! Brilla y todo.', 'Toma dos elixires de la suerte. Úsalos antes del guardián.']
    }
  },

  /* ============================ TABLÓN ============================ */
  t_slimes: { tipo: 'tablon', nombre: 'Cazadores de slimes', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'F' },
    descripcion: 'Los slimes del piso 1 se reproducen sin control.', objetivos: [{ tipo: 'matar', enemigo: 'slime', cantidad: 5, texto: 'Derrota 5 slimes' }],
    recompensa: { oro: 30, xp: 50, puntos: 6 } },
  t_ratas: { tipo: 'tablon', nombre: 'Plaga de ratas', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'F' },
    descripcion: 'Las ratas gigantes roban la comida de los aventureros.', objetivos: [{ tipo: 'matar', enemigo: 'rata', cantidad: 4, texto: 'Derrota 4 ratas gigantes' }],
    recompensa: { oro: 35, xp: 55, puntos: 6 } },
  t_huesos: { tipo: 'tablon', nombre: 'Huesos para el archivo', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'E' },
    descripcion: 'El archivo del gremio estudia a los esqueletos.', objetivos: [{ tipo: 'recolectar', objeto: 'hueso', cantidad: 4, texto: 'Entrega 4 huesos' }],
    recompensa: { oro: 90, xp: 150, puntos: 10 } },
  t_trasgos: { tipo: 'tablon', nombre: 'Ladrones verdes', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'E' },
    descripcion: 'Los trasgos saquean a los aventureros heridos.', objetivos: [{ tipo: 'matar', enemigo: 'trasgo', cantidad: 5, texto: 'Derrota 5 trasgos' }],
    recompensa: { oro: 100, xp: 180, puntos: 10 } },
  t_esqueletos: { tipo: 'tablon', nombre: 'Descanso eterno', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'D' },
    descripcion: 'Devuelve el descanso a los antiguos aventureros.', objetivos: [{ tipo: 'matar', enemigo: 'esqueleto', cantidad: 6, texto: 'Derrota 6 esqueletos' }],
    recompensa: { oro: 160, xp: 320, puntos: 14 } },
  t_aranas: { tipo: 'tablon', nombre: 'Telarañas por todas partes', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'D' },
    descripcion: 'Las arañas bloquean los pasillos de las criptas.', objetivos: [{ tipo: 'matar', enemigo: 'arana', cantidad: 5, texto: 'Derrota 5 arañas' }],
    recompensa: { oro: 150, xp: 300, puntos: 14, objetos: [['antidoto', 2]] } },
  t_mimico: { tipo: 'tablon', nombre: 'Cofres con dientes', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'D' },
    descripcion: 'Alguien tiene que ocuparse de los mímicos.', objetivos: [{ tipo: 'matar', enemigo: 'mimico', cantidad: 1, texto: 'Derrota 1 mímico' }],
    recompensa: { oro: 200, xp: 250, puntos: 15 } },
  t_fantasmas: { tipo: 'tablon', nombre: 'Lamentos nocturnos', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'C' },
    descripcion: 'Los lamentos de las almas en pena se oyen desde el Claro.', objetivos: [{ tipo: 'matar', enemigo: 'fantasma', cantidad: 5, texto: 'Derrota 5 almas en pena' }],
    recompensa: { oro: 260, xp: 600, puntos: 20 } },
  t_golems: { tipo: 'tablon', nombre: 'Rompepiedras', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'C' },
    descripcion: 'Los golems de los pisos altos destrozan el camino.', objetivos: [{ tipo: 'matar', enemigo: 'golem', cantidad: 3, texto: 'Derrota 3 golems' }],
    recompensa: { oro: 280, xp: 650, puntos: 20, objetos: [['mineral_plata', 2]] } },
  t_lobos: { tipo: 'tablon', nombre: 'La manada sombría', dador: 'tablon', entregar: 'tablon', repetible: true, requiere: { rango: 'B' },
    descripcion: 'Una manada de lobos sombríos acecha en los pisos 7 a 10.', objetivos: [{ tipo: 'matar', enemigo: 'lobo', cantidad: 6, texto: 'Derrota 6 lobos sombríos' }],
    recompensa: { oro: 350, xp: 800, puntos: 25 } }
};

/** Misiones diarias: cada día se eligen 3 al azar */
const DIARIAS = [
  { id: 'd_enemigos', nombre: 'Limpieza diaria', objetivos: [{ tipo: 'matarCualquiera', cantidad: 10, texto: 'Derrota 10 enemigos' }], recompensa: { oro: 70, xp: 120, puntos: 3 } },
  { id: 'd_piso', nombre: 'Ascenso diario', objetivos: [{ tipo: 'despejar', cantidad: 1, texto: 'Despeja un piso de la Torre' }], recompensa: { oro: 80, xp: 100, puntos: 3 } },
  { id: 'd_forja', nombre: 'Trabajo de forja', objetivos: [{ tipo: 'mejorarOForjar', cantidad: 1, texto: 'Forja o mejora un objeto' }], recompensa: { oro: 50, xp: 60, puntos: 3, objetos: [['mineral_hierro', 2]] } },
  { id: 'd_posada', nombre: 'Descanso merecido', objetivos: [{ tipo: 'posada', cantidad: 1, texto: 'Descansa en la posada' }], recompensa: { oro: 30, xp: 40, puntos: 2 } },
  { id: 'd_cofres', nombre: 'Cazatesoros', objetivos: [{ tipo: 'cofre', cantidad: 2, texto: 'Abre 2 cofres en la Torre' }], recompensa: { oro: 80, xp: 80, puntos: 3 } },
  { id: 'd_habilidades', nombre: 'Práctica de combate', objetivos: [{ tipo: 'usarHabilidad', cantidad: 5, texto: 'Usa 5 habilidades en combate' }], recompensa: { oro: 60, xp: 100, puntos: 3 } },
  { id: 'd_hablar', nombre: 'Vida de barrio', objetivos: [{ tipo: 'hablar', cantidad: 5, texto: 'Habla con 5 vecinos o aventureros' }], recompensa: { oro: 40, xp: 50, puntos: 2 } }
];
const DIARIAS_POR_DIA = 3;

/** Puntos de gremio necesarios para cada rango */
const PUNTOS_RANGO = { F: 0, E: 30, D: 80, C: 160, B: 300, A: 500, S: 800 };
