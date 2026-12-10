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
  /* ============================ PRINCIPALES ============================
     PRÓLOGO · «LA PRUEBA DE LA TORRE»
     Once años después de la tragedia del piso 2, alguien vuelve a subir.
     Hilo oculto: Iria y Tobal, los dos compañeros que Garrick perdió.
     ===================================================================== */
  p1_primer_paso: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'El primer paso', dador: 'recepcionista', entregar: 'recepcionista',
    descripcion: 'Mirella necesita saber que sabes volver. Sube al piso 1 de la Torre y regresa al Gremio con vida.',
    objetivos: [{ tipo: 'piso', piso: 1, texto: 'Llega al piso 1 de la Torre' }],
    recompensa: { oro: 60, xp: 80, puntos: 12, objetos: [['pocion_pequena', 3]] },
    textos: {
      oferta: ['Tu primer encargo no es matar nada. Es volver.', 'Sube al piso 1, mira a tu alrededor y baja. Si algo sale mal, el portal azul de la sala te trae de vuelta. Úsalo sin vergüenza.'],
      progreso: 'La Puerta está al norte del Claro. Piso 1, y de vuelta.',
      completar: ['Has vuelto. Entero, además.', 'No te rías: la mitad de los que se inscriben no pasa de este encargo. Toma. El Gremio paga lo que promete.']
    }
  },
  p2_record: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'Once años', dador: 'recepcionista', entregar: 'garrick', requiere: { mision: 'p1_primer_paso' },
    descripcion: 'Nadie ha pasado del piso 2 desde que Garrick perdió a su grupo. Llega al piso 3 y díselo tú mismo.',
    objetivos: [{ tipo: 'piso', piso: 3, texto: 'Llega al piso 3 (supera el récord del Gremio)' }],
    recompensa: { oro: 180, xp: 300, puntos: 30, objetos: [['elixir_fuerza', 1], ['pocion', 2]] },
    textos: {
      oferta: ['Te lo pido en serio: supera el récord. Llega al piso 3.', 'Y cuando vuelvas, no vengas a contármelo a mí. Ve a la barra y díselo a Garrick. Lleva once años esperando a que alguien lo haga.'],
      progreso: 'El récord sigue en el piso 2. Te toca cambiarlo.',
      completar: ['...El piso 3.', 'Once años mirando esa placa, novato. Once años diciéndome que era imposible para no tener que pensar que lo hice mal.', 'Toma. Y siéntate un momento. Te invito a algo. No se lo digas a nadie.']
    }
  },
  p3_insignias: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'Insignias de los muertos', dador: 'garrick', entregar: 'garrick', requiere: { mision: 'p2_record' },
    descripcion: 'Los esqueletos de las criptas llevan insignias del Gremio. Garrick busca una en concreto: una torre con un ala, la de su grupo.',
    objetivos: [
      { tipo: 'piso', piso: 5, texto: 'Llega al piso 5 (Criptas olvidadas)' },
      { tipo: 'recolectar', objeto: 'insignia_alada', cantidad: 1, texto: 'Encuentra la insignia alada (esqueletos, pisos 4-6)' }
    ],
    botin: { enemigo: 'esqueleto', objeto: 'insignia_alada', prob: 0.35 },
    recompensa: { oro: 300, xp: 600, puntos: 40, objetos: [['zafiro', 1], ['pocion', 3]] },
    textos: {
      oferta: ['Escucha. Más arriba hay criptas, y en las criptas hay muertos que todavía llevan insignias del Gremio.', 'Mi grupo llevaba una propia: una torre con un ala. Iria la dibujó. Si alguno de esos esqueletos la tiene... tráemela.', 'No me preguntes por qué. Todavía no.'],
      progreso: 'Una torre con un ala. Plata vieja. La reconocerás.',
      completar: ['...Es la de Iria. Tiene su arañazo en el borde.', 'No puede ser. Iria cayó en el piso 2. Esto estaba en el 5. Tres pisos más arriba.', 'Alguien la subió. O ella subió. Necesito pensar. Toma esto y sigue adelante.']
    }
  },
  p4_cartas: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'Cartas sin remite', dador: 'recepcionista', entregar: 'recepcionista', requiere: { mision: 'p3_insignias' },
    descripcion: 'Alguien te escribe desde dentro de la Torre. Mirella quiere saber quién. Sube hasta el piso 8 y abre bien los ojos.',
    objetivos: [{ tipo: 'piso', piso: 8, texto: 'Llega al piso 8 (Salones sombríos)' }],
    recompensa: { oro: 450, xp: 1200, puntos: 60, objetos: [['topacio', 1], ['elixir_suerte', 1]] },
    textos: {
      oferta: ['Garrick me ha contado lo de la insignia. Y hay algo más.', 'Desde que subes, llegan cartas al buzón del Claro sin sello ni remite. El cartero jura que no las trae él.', 'Sube hasta el piso 8. Si lo que escribe está ahí dentro, quiero saberlo.'],
      progreso: 'El piso 8. Y no hagas caso de todo lo que lean tus ojos.',
      completar: ['He comparado la letra de esas cartas con el registro del Gremio.', 'Es la de Iria Valcorta. La misma firma que tengo en su hoja de inscripción, de hace once años.', 'No se lo he dicho a Garrick. No sé cómo. Sigue subiendo, {nombre}: el guardián del piso 10 te espera.']
    }
  },
  p5_guardian: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'El Caballero sin Rostro', dador: 'recepcionista', entregar: 'recepcionista', requiere: { mision: 'p4_cartas' },
    descripcion: 'El primer guardián bloquea la escalera del piso 10. Nadie lo ha visto y ha vuelto para contarlo.',
    objetivos: [{ tipo: 'jefe', piso: 10, texto: 'Derrota al guardián del piso 10' }],
    recompensa: { oro: 1000, xp: 1500, puntos: 120, objetos: [['polvo_estelar', 3], ['diamante', 1]] },
    textos: {
      oferta: ['Ha llegado el momento. El Caballero sin Rostro guarda la escalera del piso 10.', 'Cambia tres veces mientras pelea, cada vez más rápido. Y antes de su golpe más fuerte, la oscuridad se le acumula en la hoja: cuando la veas, apártate.'],
      progreso: 'El guardián del piso 10 sigue en pie.',
      completar: ['...Lo has hecho. Has derribado a un guardián de la Torre.', 'Grabaré tu nombre en la placa con letras de oro. Y, entre tú y yo: Garrick ha llorado. Si se lo cuentas, lo negaré.']
    }
  },
  p6_forja: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'La forja que no se apaga', dador: 'herrero', entregar: 'herrero', requiere: { mision: 'p5_guardian' },
    descripcion: 'Por encima del décimo piso hay una forja abandonada que sigue ardiendo. Brann quiere saber quién la mantiene encendida.',
    objetivos: [{ tipo: 'piso', piso: 13, texto: 'Llega al piso 13 (Forja abandonada)' }],
    recompensa: { oro: 600, xp: 2200, puntos: 70, objetos: [['mineral_plata', 4], ['rubi', 1]] },
    textos: {
      oferta: ['Los que han pasado del décimo dicen que hay una forja allí arriba. Con las brasas vivas.', 'Una forja no arde sola cien años. Alguien la alimenta. Ve al piso 13 y mírala bien. Tú no sabes de metal, pero sabes mirar.'],
      progreso: 'Piso 13. Fíjate en las marcas de los yunques.',
      completar: ['¿Una espada a medio forjar con el filo todavía al rojo? ¿Y una marca de dos llamas cruzadas?', '...Esa es la marca de Tobal Brasa. Le enseñé yo a ponerla, cuando era aprendiz en esta misma forja.', 'Si Tobal está forjando ahí arriba... Ve con Garrick. Tiene que saberlo de tu boca.']
    }
  },
  p7_verdad: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'Lo que pasó en el piso 2', dador: 'garrick', entregar: 'garrick', requiere: { mision: 'p6_forja' },
    descripcion: 'Garrick por fin está dispuesto a hablar. Pero antes quiere que veas las Galerías de obsidiana con tus propios ojos.',
    objetivos: [{ tipo: 'piso', piso: 17, texto: 'Llega al piso 17 (Salones de ceniza)' }],
    recompensa: { oro: 800, xp: 3200, puntos: 90, objetos: [['amatista', 1], ['elixir_hierro', 2]] },
    textos: {
      oferta: ['La marca de Tobal. Claro que sí.', 'Hace once años, en el piso 2, el suelo se abrió. Iria cayó al pozo. Tobal saltó detrás de ella. Yo me quedé en el borde con los otros dos... y elegí sacarlos de allí.', 'Sube al piso 17. Si ellos siguieron subiendo, ahí es donde la ceniza empieza. Luego vuelve y te contaré el resto.'],
      progreso: 'El piso 17. Donde todo huele a ceniza.',
      completar: ['Ceniza en las paredes, en el aire, en la boca. Sí. Así olía Tobal cuando se enfadaba.', 'Te diré lo que nunca le he dicho a nadie: oí a Tobal gritar desde el fondo del pozo. Gritaba que subiéramos. No que bajáramos a por ellos. Que subiéramos.', 'Yo no supe entenderlo. Tú sí. Termina esto, {nombre}.']
    }
  },
  p8_cenizas: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'El Señor de las Cenizas', dador: 'recepcionista', entregar: 'garrick', requiere: { mision: 'p7_verdad' },
    descripcion: 'En el piso 20 espera el último guardián de la Prueba, junto a la hoguera apagada que abre el camino al mundo.',
    objetivos: [{ tipo: 'jefe', piso: 20, texto: 'Derrota al guardián del piso 20 y enciende la hoguera' }],
    recompensa: { oro: 2000, xp: 5000, puntos: 150, objetos: [['nucleo_guardian', 1], ['diamante', 1]] },
    textos: {
      oferta: ['El último guardián de la Prueba. Los archivos lo llaman el Señor de las Cenizas.', 'Garrick cree saber quién es. Yo prefiero no pensarlo.', 'Vence, enciende la hoguera y vuelve. Esta vez la carta que escriba será de las buenas.'],
      progreso: 'El piso 20. La hoguera sigue apagada.',
      completar: ['Era él, ¿verdad? Tobal.', '«Dile a Garrick que no fue culpa suya.» ...Lo dijo así, ¿no? Con esa voz de yunque.', 'Once años creyendo que los dejé morir. Y él estaba allí arriba, guardando la salida para que nadie más se perdiera.', 'Ve a Villa Aurora, {nombre}. Si Iria sigue viva, el rastro empieza fuera de esta Torre.']
    }
  },
  p9_aurora: {
    tipo: 'principal', capitulo: 'Prólogo', nombre: 'Donde empieza el camino', dador: 'garrick', entregar: 'alcaldesa', requiere: { mision: 'p8_cenizas' },
    descripcion: 'La hoguera arde de nuevo. Viaja a Villa Aurora y preséntate ante la alcaldesa Brisa.',
    objetivos: [{ tipo: 'visitar', mapa: 'aurora', texto: 'Viaja a Villa Aurora (hoguera o camino del sur del Claro)' }],
    recompensa: { oro: 500, xp: 2000, puntos: 60, objetos: [['pergamino_retorno', 3], ['elixir_suerte', 1]] },
    textos: {
      oferta: ['La hoguera te llevará a Villa Aurora. Es el primer pueblo de verdad al otro lado de la Prueba.', 'Habla con la alcaldesa Brisa. Si una mujer con un mapa enorme ha pasado por allí, Brisa lo sabrá.', 'Y, {nombre}... gracias. Por subir.'],
      progreso: 'Viaja a Villa Aurora y habla con la alcaldesa.',
      completar: ['Así que tú eres quien ha encendido la hoguera. En Aurora la vimos brillar desde la plaza, como un faro.', '¿Una mujer con un mapa? Iria, dices... Sí. Pasó hace una semana. No durmió ni comió: preguntó por el Bosque Susurrante y se fue antes del alba.', 'El camino del bosque está cerrado, pero no por mucho tiempo. Quédate en Aurora, {nombre}. El reino va a necesitar a alguien que sepa volver.', '— FIN DEL PRÓLOGO —']
    }
  },

  /* ============================ SECUNDARIAS ============================ */
  s_colgante: {
    tipo: 'secundaria', nombre: 'El colgante perdido', dador: 'gregor', entregar: 'gregor',
    descripcion: 'La nieta de Gregor perdió el colgante de su madre en el primer piso. Gregor está seguro de que se lo tragó un slime.',
    objetivos: [{ tipo: 'recolectar', objeto: 'colgante_plata', cantidad: 1, texto: 'Encuentra el colgante de plata (slimes, pisos 1-3)' }],
    botin: { enemigo: 'slime', objeto: 'colgante_plata', prob: 0.4 },
    recompensa: { oro: 80, xp: 120, puntos: 10, objetos: [['esmeralda', 1]] },
    textos: {
      oferta: ['Ay... ¿eres del Gremio? Menos mal.', 'Mi nieta subió al piso 1 a escondidas. Volvió, gracias a los dioses. El colgante de su madre, no.', 'Seguro que se lo tragó un slime. Esos bichos se lo tragan todo. ¿Me ayudarías?'],
      progreso: 'Plata, con una piedrecita azul. Algún slime lo llevará en la tripa...',
      completar: ['¡Es este! El de mi hija. Huele a slime, pero es este.', 'No tengo gran cosa. Toma esta piedra: la encontré en mis tiempos de aventurero. Mis tiempos duraron una tarde.']
    }
  },
  s_mermelada: {
    tipo: 'secundaria', nombre: 'Mermelada del bosque', dador: 'rosa', entregar: 'rosa',
    descripcion: 'Rosa hace conservas con gelatina de slime. Necesita cinco.',
    objetivos: [{ tipo: 'recolectar', objeto: 'gelatina', cantidad: 5, texto: 'Consigue 5 gelatinas de slime' }],
    recompensa: { oro: 50, xp: 80, puntos: 8, objetos: [['pocion_pequena', 3]] },
    textos: {
      oferta: ['¿Sabes lo que vende más que las pociones en este pueblo? La mermelada de slime.', 'No pongas esa cara. Con azúcar y paciencia está riquísima. ¿Me traes cinco gelatinas?'],
      progreso: 'Cinco gelatinas, cielo. Los slimes del piso 1 van sobrados.',
      completar: ['¡Perfectas! Esta noche hay mermelada.', 'Toma unas pociones caseras. Saben un poco a slime, pero curan igual.']
    }
  },
  s_brann: {
    tipo: 'secundaria', nombre: 'Manos a la forja', dador: 'herrero', entregar: 'herrero',
    descripcion: 'Brann quiere comprobar que sabes usar un martillo. Forja cualquier objeto.',
    objetivos: [{ tipo: 'forjar', cantidad: 1, texto: 'Forja un objeto en la forja' }],
    recompensa: { oro: 40, xp: 60, puntos: 8, objetos: [['mineral_hierro', 4]] },
    textos: {
      oferta: ['¿Sabes por qué muere la gente en la Torre? Por el equipo. Siempre el equipo.', 'Trae materiales y forja algo tú mismo. Quiero ver cómo coges el martillo.'],
      progreso: 'Forja algo. Lo que sea. Hasta una daga torcida me vale.',
      completar: ['Hmm. Lo coges como una sartén, pero el resultado no está mal.', 'Toma minerales. Con práctica, de esta forja saldrán piezas épicas.']
    }
  },
  s_kael: {
    tipo: 'secundaria', nombre: 'Primera lección', dador: 'entrenador', entregar: 'entrenador',
    descripcion: 'Kael quiere que aprendas tu primera técnica (necesitas nivel 2).',
    objetivos: [{ tipo: 'habilidad', cantidad: 1, texto: 'Aprende una habilidad con Kael' }],
    recompensa: { oro: 40, xp: 80, puntos: 8, objetos: [['pocion_mana', 2]] },
    textos: {
      oferta: ['Dar golpes a lo loco te lleva hasta el piso 1. Del 2 en adelante hace falta técnica.', 'Cuando llegues a nivel 2, ven y te enseño la primera.'],
      progreso: 'Sube de nivel y vuelve conmigo.',
      completar: ['¡Eso es! Ahora tienes una técnica de verdad.', 'Cada técnica tiene tres niveles. En el tercero despierta y hace algo nuevo. Ya lo verás.']
    }
  },
  s_dax: {
    tipo: 'secundaria', nombre: 'Cosas que vuelan', dador: 'dax', entregar: 'dax',
    descripcion: 'Dax odia los murciélagos. Elimina seis.',
    objetivos: [{ tipo: 'matar', enemigo: 'murcielago', cantidad: 6, texto: 'Derrota 6 murciélagos' }],
    recompensa: { oro: 60, xp: 100, puntos: 10, objetos: [['anillo_cobre', 1, 'pococomun']] },
    textos: {
      oferta: ['Oye. ¿Te dan miedo los murciélagos? A mí no. Nada. En absoluto.', '...Vale, un poco. ¿Me quitas unos cuantos de en medio? Por ciencia.'],
      progreso: 'Seis murciélagos. Yo vigilo la Puerta desde aquí. Por si acaso.',
      completar: ['¡Genial! Ahora sí que subo. Mañana. O pasado. Este mes, seguro.', 'Toma, encontré este anillo. A mí me aprieta.']
    }
  },
  s_morgana: {
    tipo: 'secundaria', nombre: 'Ingrediente espectral', dador: 'alquimista', entregar: 'alquimista', requiere: { piso: 5 },
    descripcion: 'Morgana necesita ectoplasma de las almas en pena que vagan a partir del piso 6.',
    objetivos: [{ tipo: 'recolectar', objeto: 'ectoplasma', cantidad: 3, texto: 'Consigue 3 ectoplasmas' }],
    recompensa: { oro: 150, xp: 300, puntos: 15, objetos: [['elixir_suerte', 2]] },
    textos: {
      oferta: ['Ahora que subes más alto... ¿has visto almas en pena?', 'Su ectoplasma es la base del elixir de la suerte. Tráeme tres. Frescos, si puede ser: el ectoplasma rancio grita.'],
      progreso: 'Tres ectoplasmas. Las almas en pena aparecen a partir del piso 6.',
      completar: ['¡Fresquísimo! Todavía susurra.', 'Dos elixires de la suerte. Bébelos antes del guardián, no después.']
    }
  },
  s_lino: {
    tipo: 'secundaria', nombre: 'Una balada con final feliz', dador: 'lino', entregar: 'lino', requiere: { mision: 'p2_record' },
    descripcion: 'Lino, el bardo, quiere componer la balada de quien batió el récord. Necesita material: cuéntale tu historia a la gente.',
    objetivos: [{ tipo: 'hablar', cantidad: 6, texto: 'Habla con 6 vecinos o aventureros' }],
    recompensa: { oro: 120, xp: 260, puntos: 12, objetos: [['amuleto_madera', 1, 'raro']] },
    textos: {
      oferta: ['¡Tú! ¡El del récord! Por fin una historia que no acaba en funeral.', 'Necesito saber qué dice la gente de ti. Ve, habla con unos cuantos y vuelve. Yo pongo la música.'],
      progreso: 'Habla con la gente del Claro y del Gremio. Una balada necesita testigos.',
      completar: ['♪ Subió donde nadie subía, y bajó cantando... ♪ No, espera, eso es mentira. Tú no cantas.', 'Da igual. Es la mejor balada que he escrito. Toma este amuleto: me lo dio un público agradecido. Uno.']
    }
  },
  s_garrick_munyeco: {
    tipo: 'secundaria', nombre: 'Golpes con nombre', dador: 'entrenador', entregar: 'entrenador', requiere: { mision: 'p3_insignias' },
    descripcion: 'Kael dice que Garrick bordó su propio nombre en el muñeco de entrenamiento. Quiere que practiques tus técnicas con él… o con lo que encuentres en la Torre.',
    objetivos: [{ tipo: 'usarHabilidad', cantidad: 15, texto: 'Usa 15 habilidades en combate' }],
    recompensa: { oro: 160, xp: 400, puntos: 14, objetos: [['pocion_mana', 3]] },
    textos: {
      oferta: ['¿Ves el muñeco? Lo bordó Garrick hace años. Dice que así se pega con más ganas.', 'Usa tus técnicas, muchas veces. Hasta que salgan sin pensar.'],
      progreso: 'Quince técnicas. Sin pensar. ¡Respira!',
      completar: ['Mejor. Mucho mejor. Ya no pones esa cara de concentración que da pena.', 'Toma, para el maná. Y llega a nivel 3 en alguna técnica: el despertar merece la pena.']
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
