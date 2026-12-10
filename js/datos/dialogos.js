/* =====================================================================
   DATOS: DIÁLOGOS
   ---------------------------------------------------------------------
   Cada diálogo tiene nodos. Un nodo tiene:
     texto:    lista de páginas (se muestran una tras otra)
     opciones: respuestas a elegir → { texto, ir, accion, param, fin }
     ir:       nodo al que saltar al terminar (si no hay opciones)
     accion:   acción a ejecutar al terminar (ver mundo/acciones.js)
     fin:      cierra el diálogo
   hablante: id de un NPC (usa su nombre y retrato) o { nombre, icono }.
   Variables disponibles en los textos: {nombre} {clase} {rango}
   {nombreRango} {oro} {recordGremio} {recordPersonal} {precioPosada}
   ===================================================================== */
const DIALOGOS = {
  /* ---------- Registro inicial (escena de lore) ---------- */
  registro: {
    hablante: 'recepcionista',
    inicio: 'saludo',
    nodos: {
      saludo: {
        texto: ['Cierra, que entra el frío.', '...Bienvenido al Gremio de Aventureros de Valdoria. Soy Mirella. Llevo el registro, las misiones y, cuando hace falta, las cartas a las familias.', '¿Vienes a inscribirte?'],
        opciones: [
          { texto: 'Sí. Quiero subir a la Torre.', ir: 'hoja' },
          { texto: '¿Qué es exactamente el Gremio?', ir: 'gremio' },
          { texto: '¿Cartas a las familias?', ir: 'cartas' }
        ]
      },
      gremio: {
        texto: ['Somos lo que queda entre el reino y la Torre. Damos trabajo, pagamos recompensas y apuntamos quién sube.', 'Y, sobre todo, quién baja.', '¿Te inscribo?'],
        opciones: [{ texto: 'Adelante.', ir: 'hoja' }]
      },
      cartas: {
        texto: ['La Torre no siempre devuelve a la gente. Cuando no lo hace, alguien tiene que contarlo bien.', 'Prefiero que no tenga que escribir la tuya. ¿Te inscribo?'],
        opciones: [{ texto: 'Adelante.', ir: 'hoja' }]
      },
      hoja: {
        texto: ['Nombre: {nombre}. Oficio: {clase}. Experiencia en la Torre: ninguna. Como todos.', 'Firma aquí. Y aquí. Esta es la renuncia: el Gremio no responde de lo que te pase dentro.', 'Listo. Ya eres de los nuestros.'],
        ir: 'rango'
      },
      rango: {
        texto: ['Empiezas en rango F. Cada misión cumplida suma puntos y, con ellos, el rango sube: E, D, C, B, A.', 'El rango S no lo tiene nadie vivo. Tómatelo como un objetivo, no como una promesa.'],
        ir: 'record'
      },
      record: {
        texto: ['Ahora lo importante. Los veinte primeros pisos de la Torre son la Prueba: el tutorial del Gremio.', 'Cada diez pisos hay un guardián. En el veinte arde una hoguera apagada; quien la enciende gana el derecho a salir a los caminos del reino.', 'Y que no te engañe la palabra «tutorial»: también mata. El récord del Gremio sigue en el piso {recordGremio}. Lo puso Garrick, el de la barra, hace once años.'],
        opciones: [
          { texto: 'Lo superaré.', ir: 'cima' },
          { texto: 'Volveré. Lo prometo.', ir: 'volver' }
        ]
      },
      cima: { texto: ['Todos lo dicen el primer día. Ojalá seas el primero que lo cumple.'], ir: 'final' },
      volver: { texto: ['Esa es la única promesa que me importa. Guárdala.'], ir: 'final' },
      final: {
        texto: ['Tu licencia. Fuera está el Claro: forja, tienda, posada... y al norte, la puerta de la Torre.', 'Habla con la gente de la sala antes de salir. Aquí cada consejo lo ha pagado alguien. Suerte, {nombre}.'],
        accion: 'registroCompleto', fin: true
      }
    }
  },

  /* ---------- Gremio ---------- */
  recepcionista: {
    hablante: 'recepcionista',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['{nombre}. ¿Qué necesitas?'],
        opciones: [
          { texto: 'Mi rango de aventurero', ir: 'rango' },
          { texto: 'Misiones principales', ir: 'misiones' },
          { texto: 'Háblame de la Torre', ir: 'torre' },
          { texto: 'Háblame de Garrick', ir: 'garrick' },
          { texto: 'Nada, gracias', fin: true }
        ]
      },
      rango: {
        texto: ['Rango {rango} ({nombreRango}).', 'Cada encargo cumplido suma puntos de Gremio. Cuando llegues al siguiente rango te lo comunicaré por carta, como manda el reglamento.'],
        ir: 'inicio'
      },
      misiones: {
        texto: ['{misionPrincipal}'],
        ir: 'inicio'
      },
      torre: {
        texto: ['Apareció en una sola noche, hace siglos. No hay crónica que diga quién la levantó ni para qué.', 'Cada piso es distinto y cada uno es peor que el anterior. Lo único que se repite son los guardianes: uno cada diez pisos.', 'Los sabios del reino dicen que la Torre «elige». Yo solo sé que nunca devuelve a nadie igual que entró.'],
        ir: 'inicio'
      },
      garrick: {
        texto: ['Garrick Mano de Hierro. Rango A, retirado. Hace once años guió a cinco aventureros hasta el piso 2.', 'Volvieron tres. Iria y Tobal se quedaron dentro. Garrick nunca ha querido contar cómo.', 'Desde entonces viene cada mañana, se sienta frente a la placa de récords y no se marcha hasta que cierro.'],
        ir: 'inicio'
      }
    }
  },

  garrick: {
    hablante: 'garrick',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['¿Qué miras? Sí. Soy el de la placa.'],
        opciones: [
          { texto: '¿Cómo era el piso 2?', ir: 'piso2' },
          { texto: '¿Algún consejo?', ir: 'consejo' },
          { texto: '¿Quiénes eran Iria y Tobal?', ir: 'nombres' },
          { texto: 'Nada. Perdona.', fin: true }
        ]
      },
      piso2: { texto: ['Oscuro. Húmedo. Con un pozo en el centro que no tiene fondo.', 'Subimos cinco. Bajamos tres. No me pidas más, novato.'], ir: 'inicio' },
      consejo: { texto: ['Lleva más pociones de las que creas necesitar.', 'Cuando algo brille en rojo, apártate. No pienses: apártate.', 'Y si una puerta parece demasiado fácil de abrir... no la abras.'], ir: 'inicio' },
      nombres: { texto: ['...', 'Iria leía mapas mejor que nadie. Tobal llevaba una espada que ardía cuando se enfadaba. Se enfadaba a menudo.', 'Eran mi responsabilidad. Con eso basta.'], ir: 'inicio' }
    }
  },

  tablon: {
    hablante: { nombre: 'Tablón de misiones', icono: 'pergamino' },
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: [
          'Papeles clavados unos encima de otros, algunos tan viejos que la tinta se ha vuelto marrón.',
          '· «Se buscan cazadores de slimes. Piso 1.»\n· «Perdí un colgante en el piso 1. Lo quiero de vuelta. —G.»\n· «SE PROHÍBE dar de comer a los mímicos.»'
        ],
        opciones: [
          { texto: 'Ver encargos', accion: 'abrirTablon', fin: true },
          { texto: 'Dejarlo', fin: true }
        ]
      }
    }
  },

  placaRecords: {
    hablante: { nombre: 'Placa de récords', icono: 'estrella' },
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['RÉCORD DEL GREMIO: PISO {recordGremio}\nGarrick Mano de Hierro, Iria Valcorta, Tobal Brasa, Edda y Ruy — hace 11 años.', 'Debajo, alguien ha rascado una línea con la punta de un cuchillo: «Volved».', 'TU RÉCORD PERSONAL: PISO {recordPersonal}'],
        fin: true
      }
    }
  },

  /* ---------- El Claro ---------- */
  guardia: {
    hablante: 'guardia',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Alto. Esta es la Puerta de la Torre.', 'Licencia de rango {rango}. En regla.'],
        opciones: [
          { texto: 'Quiero entrar.', ir: 'entrar' },
          { texto: '¿Sube mucha gente?', ir: 'gente' },
          { texto: '¿Por qué hay guardia en la puerta?', ir: 'guardia' },
          { texto: 'Adiós.', fin: true }
        ]
      },
      entrar: {
        texto: ['Adelante. En cada sala hay un portal azul que te devuelve aquí. Úsalo antes de que sea tarde, no después.'],
        accion: 'menuTorre', fin: true
      },
      gente: {
        texto: ['Unos cuantos cada semana. La mayoría baja por su propio pie desde el piso 1, con la cara blanca.', 'Los que no bajan... Mirella escribe las cartas. Yo apunto los nombres.'],
        ir: 'inicio'
      },
      guardia: {
        texto: ['No es para que no entre nadie. Es para que no salga nada.', 'Once años sin incidentes. Me gustaría jubilarme con esa cifra.'],
        ir: 'inicio'
      }
    }
  },

  entradaTorre: {
    hablante: { nombre: 'Puerta de la Torre', icono: 'estrella' },
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Un arco de piedra negra, tibia al tacto, como si respirara. Al otro lado, una escalera sube hacia la oscuridad.\nTu récord: piso {recordPersonal}. Récord del Gremio: piso {recordGremio}.'],
        opciones: [
          { texto: 'Subir al piso 1', accion: 'entrarTorre', param: '1', fin: true },
          { texto: 'Continuar en el piso {pisoContinuar}', accion: 'entrarTorre', param: 'continuar', condicion: 'puedeContinuarTorre', fin: true },
          { texto: 'Ahora no', fin: true }
        ]
      }
    }
  },

  mercader: {
    hablante: 'mercader',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['¡Pasa, pasa! Tobías, comerciante honrado. Casi siempre. Los martes, seguro.'],
        opciones: [
          { texto: 'Quiero comerciar', accion: 'abrirTienda', param: 'mercader', fin: true },
          { texto: '¿De dónde sacas la mercancía?', ir: 'vende' },
          { texto: 'Adiós', fin: true }
        ]
      },
      vende: {
        texto: ['De la Torre, como todo en este pueblo. Lo que los aventureros bajan, yo lo vendo a los que van a subir.', 'Si traes botín, te lo compro. Si no vuelves, tu botín me lo vende otro. Es un negocio triste, pero redondo.'],
        ir: 'inicio'
      }
    }
  },

  herrero: {
    hablante: 'herrero',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['*clang* *clang* ...¿Eh? No te había oído. Brann. Herrero.'],
        opciones: [
          { texto: 'Usar la forja', accion: 'abrirForja', fin: true },
          { texto: '¿Qué puedes hacer por mí?', ir: 'puede' },
          { texto: 'Adiós', fin: true }
        ]
      },
      puede: {
        texto: ['Forjo armas y armaduras con lo que traigas de la Torre. El metal de ahí dentro tiene memoria: a veces sale mejor de lo que debería.', 'Mejoro piezas hasta +10. Pasado el +5 el metal se resiste y puede fallar. Tranquilo: nunca rompo nada. Solo pierdes los materiales.', 'Y lo que no te sirva lo desmonto. Aquí no se tira nada.'],
        ir: 'inicio'
      }
    }
  },

  alquimista: {
    hablante: 'alquimista',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Hmm. Hueles a miedo y a jabón barato. Aventurero nuevo. Morgana, alquimista.'],
        opciones: [
          { texto: 'Ver pociones', accion: 'abrirTienda', param: 'alquimista', fin: true },
          { texto: '¿Qué hacen los elixires?', ir: 'elixir' },
          { texto: 'Adiós', fin: true }
        ]
      },
      elixir: {
        texto: ['Las pociones curan al momento. Los elixires te cambian un rato: más fuerza, más aguante, más suerte...', 'No mezcles dos iguales. El último que lo hizo todavía brilla por las noches. Le va bien, en realidad: ahorra en velas.'],
        ir: 'inicio'
      }
    }
  },

  posadera: {
    hablante: 'posadera',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Bienvenido a El Último Escalón, cielo. Cama caliente y sopa espesa por {precioPosada} monedas.'],
        opciones: [
          { texto: 'Descansar ({precioPosada} oro)', accion: 'descansar', fin: true },
          { texto: 'Comprar habitación propia', accion: 'entrarHabitacion', fin: true },
          { texto: '¿Por qué ese nombre?', ir: 'nombre' },
          { texto: 'Ahora no', fin: true }
        ]
      },
      nombre: {
        texto: ['Porque para muchos fue el último sitio donde durmieron antes de subir.', 'Mi marido dice que es un nombre fatal para el negocio. Yo digo que aquí nadie se va sin cenar. Que suban con el estómago lleno, al menos.'],
        ir: 'inicio'
      }
    }
  },

  banquero: {
    hablante: 'banquero',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Don Ferrán, banquero y custodio del almacén. Lo que se guarda aquí, aquí se queda. Pase lo que pase ahí arriba.', 'No hace falta que hables conmigo cada vez: la caja fuerte de la pared te reconoce.'],
        opciones: [
          { texto: 'Abrir almacén', accion: 'abrirBanco', fin: true },
          { texto: '¿Cuánto cuesta?', ir: 'coste' },
          { texto: 'Adiós', fin: true }
        ]
      },
      coste: { texto: ['Para los miembros del Gremio, nada. Paga el Gremio.', 'Tengo cajas a nombre de gente que lleva años sin venir. No las abro. Uno nunca sabe quién va a volver.'], ir: 'inicio' }
    }
  },

  entrenador: {
    hablante: 'entrenador',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['¡Pies firmes! ¡Respira! ...Una cara nueva. Kael, instructor del Gremio.'],
        opciones: [
          { texto: 'Aprender habilidades', accion: 'abrirEntrenador', fin: true },
          { texto: '¿Algún consejo de combate?', ir: 'consejo' },
          { texto: '¿Qué es el despertar?', ir: 'despertar' },
          { texto: 'Adiós', fin: true }
        ]
      },
      consejo: {
        texto: ['Ahí dentro nada espera su turno. Ataca con clic o Espacio y encadena golpes: el último del combo pega más.', 'Cuando un monstruo brille en rojo va a atacar. Esquiva con Shift en el último instante y no te tocará.', 'Las técnicas (1-4) gastan maná y tardan en recargar. Y bebe a tiempo: Q para la vida, R para el maná.'],
        ir: 'inicio'
      },
      despertar: {
        texto: ['Cuando dominas una técnica hasta su tercer nivel, despierta: cambia y hace algo más de lo que te enseñé.', 'No me preguntes cómo funciona. A mí me pasó con un puñetazo y desde entonces no puedo dar palmadas sin romper algo.'],
        ir: 'inicio'
      }
    }
  },

  gregor: {
    hablante: 'gregor',
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Mi nieta lleva el colgante todos los días. Dice que huele a slime. Yo digo que huele a suerte.', 'Yo también subí a la Torre de joven. Hasta el piso 1. Bajé corriendo, pero bajé. Eso también cuenta.'], fin: true } }
  },

  rosa: {
    hablante: 'rosa',
    inicio: 'inicio',
    nodos: { inicio: { texto: ['La mermelada de slime se vende sola. No preguntes por la receta. Ni por el color.'], fin: true } }
  },

  escaleraSellada: {
    hablante: { nombre: 'Escalera sellada', icono: 'estrella' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Una barrera de luz blanca cubre la escalera. Al tocarla, una voz suena dentro de tu cabeza: «Aún no».', '(Los pisos superiores de la Torre llegarán en próximas actualizaciones.)'], fin: true } }
  },

  /* ---------- Objetos del Claro ---------- */
  fuente: {
    hablante: { nombre: 'Fuente', icono: 'gota' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['El agua cae con un murmullo tranquilo. En el fondo brillan monedas de todas las épocas.', 'Una inscripción rodea el borde: «Por quienes subieron y no bajaron».'], fin: true } }
  },
  buzon: {
    hablante: { nombre: 'Buzón', icono: 'sobre' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Aquí llegan las cartas del Gremio, de los vecinos... y de vez en cuando alguna que no debería llegar.'], accion: 'abrirCorreo', fin: true } }
  },
  muneco: {
    hablante: { nombre: 'Muñeco de entrenamiento', icono: 'espada' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['¡Pum! El muñeco de paja se balancea... y vuelve a su sitio, impasible.', 'Tiene más remiendos que paja. Alguien le ha bordado un nombre en el pecho: «GARRICK».'], fin: true } }
  },
  hoguera: {
    hablante: { nombre: 'Hoguera', icono: 'corazon' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Te calientas las manos. El fuego huele a pino y a resina, y por un momento la Torre parece muy lejos.'], accion: 'calentarse', fin: true } }
  },
  cartel: {
    hablante: { nombre: 'Cartel', icono: 'pergamino' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['↑ PUERTA DE LA TORRE\n← GREMIO · ALQUIMIA · BANCO · INSTRUCTOR\n→ TIENDA · FORJA\n↓ POSADA · CAMINO A VILLA AURORA'], fin: true } }
  },
  templo: {
    hablante: { nombre: 'Templo de la Aurora', icono: 'estrella' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Las puertas del templo están cerradas. Una nota clavada en la madera: «He salido a bendecir los caminos. Volveré cuando se abran. —Hermana Alba».', '(El interior del templo llegará en una próxima actualización.)'], fin: true } }
  },
  cartelAurora: {
    hablante: { nombre: 'Cartel', icono: 'pergamino' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['VILLA AURORA — «Donde empieza el camino»\n↑ Bosque Susurrante · → Costa de Sal · ← Picos Helados · ↓ El Claro y la Torre'], fin: true } }
  },
  cartelRutaNorte: { hablante: { nombre: 'Cartel', icono: 'pergamino' }, inicio: 'inicio', nodos: { inicio: { texto: ['↑ RUTA 1 · BOSQUE SUSURRANTE\nCamino cerrado por orden de la alcaldía. (Próximamente)'], fin: true } } },
  cartelRutaEste: { hablante: { nombre: 'Cartel', icono: 'pergamino' }, inicio: 'inicio', nodos: { inicio: { texto: ['→ RUTA 2 · COSTA DE SAL\nPuente en reparación. (Próximamente)'], fin: true } } },
  cartelRutaOeste: { hablante: { nombre: 'Cartel', icono: 'pergamino' }, inicio: 'inicio', nodos: { inicio: { texto: ['← RUTA 3 · PICOS HELADOS\nPaso cubierto de nieve. (Próximamente)'], fin: true } } },
  cartelRutaSur: { hablante: { nombre: 'Cartel', icono: 'pergamino' }, inicio: 'inicio', nodos: { inicio: { texto: ['↓ EL CLARO Y LA TORRE DEL GREMIO'], fin: true } } },
  cartelClaroSur: { hablante: { nombre: 'Cartel', icono: 'pergamino' }, inicio: 'inicio', nodos: { inicio: { texto: ['↓ CAMINO A VILLA AURORA\nSolo para quien haya encendido la hoguera del piso 20.'], fin: true } } },
  munecoNieve: {
    hablante: { nombre: 'Muñeco de nieve', icono: 'estrella' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Un muñeco de nieve con una zanahoria por nariz y un cubo por casco.', 'Alguien le ha colgado un cartelito: «Rango S». Al menos uno lo ha conseguido.'], fin: true } }
  }
};
