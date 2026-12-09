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
        texto: ['¡Buenas! Te damos la bienvenida al Gremio de Aventureros de Valdoria.', '¿Vienes a registrarte? Hoy no hay mucha cola... bueno, nunca la hay.'],
        opciones: [
          { texto: 'Sí, quiero ser aventurero.', ir: 'hoja' },
          { texto: '¿Qué es exactamente el Gremio?', ir: 'gremio' }
        ]
      },
      gremio: {
        texto: ['Somos la casa de todos los aventureros del reino. Repartimos misiones, pagamos recompensas y llevamos el registro de quién sube a la Torre.', 'Y sobre todo, de quién vuelve.', 'Entonces, ¿te registro?'],
        opciones: [{ texto: 'Sí, adelante.', ir: 'hoja' }]
      },
      hoja: {
        texto: ['Perfecto. Veamos tu hoja...', 'Nombre: {nombre}. Clase: {clase}. Experiencia en la Torre: ninguna.', 'Firma aquí, aquí... y aquí. ¡Listo!'],
        ir: 'rango'
      },
      rango: {
        texto: ['Desde hoy eres aventurero de rango F. Es el más bajo, pero todo el mundo empieza igual.', 'Completa misiones y tu rango irá subiendo: F, E, D, C, B, A... y S, que solo tienen las leyendas.'],
        ir: 'record'
      },
      record: {
        texto: ['Una cosa más. La Torre tiene cien pisos y cada diez hay un guardián.', 'El récord del gremio es el piso {recordGremio}. Desde hace once años.', 'No te pido que lo superes. Te pido que vuelvas.'],
        opciones: [
          { texto: 'Llegaré a la cima.', ir: 'cima' },
          { texto: 'Volveré, lo prometo.', ir: 'volver' }
        ]
      },
      cima: { texto: ['Je. Eso dice todo el mundo el primer día. Ojalá tengas razón.'], ir: 'final' },
      volver: { texto: ['Así me gusta. La gente prudente es la que llega lejos.'], ir: 'final' },
      final: {
        texto: ['Aquí tienes tu licencia. Saliendo por la puerta está el Claro: la forja, la tienda, la posada... y la entrada a la Torre.', 'Habla con los demás aventureros antes de salir. Algunos saben más de lo que parece. ¡Mucha suerte, {nombre}!'],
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
        texto: ['¡Hola, {nombre}! ¿En qué puedo ayudarte?'],
        opciones: [
          { texto: 'Mi rango de aventurero', ir: 'rango' },
          { texto: 'Misiones principales', ir: 'misiones' },
          { texto: 'Háblame de la Torre', ir: 'torre' },
          { texto: 'Nada, gracias', fin: true }
        ]
      },
      rango: {
        texto: ['Ahora mismo eres rango {rango} ({nombreRango}).', 'Cada misión completada suma puntos de gremio. Cuando tengas suficientes te subiré de rango y te llegará una carta al buzón.'],
        ir: 'inicio'
      },
      misiones: {
        texto: ['{misionPrincipal}'],
        ir: 'inicio'
      },
      torre: {
        texto: ['Nadie sabe quién la construyó. Apareció hace siglos, en una sola noche, en el centro del reino.', 'Cada piso es distinto. Los monstruos son más fuertes cuanto más subes, y cada diez pisos un guardián bloquea la escalera.', 'Garrick, el que está junto a la placa de récords, llegó al piso 2. Pregúntale, aunque no le gusta hablar de ello.'],
        ir: 'inicio'
      }
    }
  },

  garrick: {
    hablante: 'garrick',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['¿Qué miras? Sí, soy yo. El de la placa.'],
        opciones: [
          { texto: '¿Cómo era el piso 2?', ir: 'piso2' },
          { texto: '¿Algún consejo?', ir: 'consejo' },
          { texto: 'Nada, perdona.', fin: true }
        ]
      },
      piso2: { texto: ['Oscuro. Húmedo. Y lleno de cosas que no deberían estar vivas.', 'Subimos cinco. Bajamos tres. No pienso volver, novato.'], ir: 'inicio' },
      consejo: { texto: ['Lleva pociones. Más de las que creas.', 'Y si una puerta te parece demasiado fácil de abrir... no la abras.'], ir: 'inicio' }
    }
  },

  tablon: {
    hablante: { nombre: 'Tablón de misiones', icono: 'pergamino' },
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: [
          'Hay varios papeles clavados con chinchetas:',
          '· «Se buscan cazadores de slimes. Piso 1. Recompensa: 30 de oro.»\n· «Perdí un colgante en el piso 1. Lo quiero de vuelta. —G.»\n· «SE PROHÍBE dar de comer a los mímicos.»'
        ],
        opciones: [
          { texto: 'Aceptar una misión', accion: 'proximamente', param: 'El tablón de misiones llega en la Fase 5', fin: true },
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
        texto: ['RÉCORD DEL GREMIO: PISO {recordGremio}\nGarrick Mano de Hierro y su grupo — hace 11 años.', 'TU RÉCORD PERSONAL: PISO {recordPersonal}'],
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
        texto: ['Alto. Esta es la entrada a la Torre de los Cien Pisos.', 'Veo tu licencia de rango {rango}. Todo en orden.'],
        opciones: [
          { texto: 'Quiero entrar.', ir: 'entrar' },
          { texto: '¿Sube mucha gente?', ir: 'gente' },
          { texto: 'Adiós.', fin: true }
        ]
      },
      entrar: {
        texto: ['Adelante. Recuerda: dentro de cada sala hay un portal azul para volver. Úsalo si las cosas se ponen feas.'],
        accion: 'menuTorre', fin: true
      },
      gente: {
        texto: ['Cada semana suben unos cuantos. La mayoría baja por su propio pie desde el piso 1.', 'Los que no bajan... bueno, el gremio escribe a sus familias.'],
        ir: 'inicio'
      }
    }
  },

  entradaTorre: {
    hablante: { nombre: 'Puerta de la Torre', icono: 'estrella' },
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Un arco de piedra negra. Al otro lado, una escalera sube hacia la oscuridad.\nTu récord: piso {recordPersonal}. Récord del gremio: piso {recordGremio}.'],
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
        texto: ['¡Pasa, pasa! Tobías, comerciante honrado. Casi siempre.'],
        opciones: [
          { texto: 'Quiero comerciar', accion: 'abrirTienda', param: 'mercader', fin: true },
          { texto: '¿Qué vendes?', ir: 'vende' },
          { texto: 'Adiós', fin: true }
        ]
      },
      vende: {
        texto: ['Espadas, escudos, botas, pociones... y sobre todo lo que la gente me vende al volver de la Torre.', 'Si traes botín, te lo compro. Si no vuelves, tu botín lo compra otro. Así es el negocio.'],
        ir: 'inicio'
      }
    }
  },

  herrero: {
    hablante: 'herrero',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['*clang* *clang* ¿Eh? Perdona, no te había oído. Soy Brann, el herrero.'],
        opciones: [
          { texto: 'Usar la forja', accion: 'abrirForja', fin: true },
          { texto: '¿Qué puedes hacer?', ir: 'puede' },
          { texto: 'Adiós', fin: true }
        ]
      },
      puede: {
        texto: ['Forjo armas y armaduras con los materiales que traigas de la Torre. La calidad... depende un poco de la suerte.', 'También mejoro equipo hasta +10. A partir de +5 puede fallar, pero no te preocupes: nunca rompo un objeto. Solo se pierden los materiales.', 'Y si algo no te sirve, lo desmonto y te devuelvo materiales.'],
        ir: 'inicio'
      }
    }
  },

  alquimista: {
    hablante: 'alquimista',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Hmm... huele a aventurero nuevo. Soy Morgana. Pociones, elixires y alguna que otra explosión.'],
        opciones: [
          { texto: 'Ver pociones', accion: 'abrirTienda', param: 'alquimista', fin: true },
          { texto: '¿Qué hacen los elixires?', ir: 'elixir' },
          { texto: 'Adiós', fin: true }
        ]
      },
      elixir: {
        texto: ['Las pociones curan al momento. Los elixires dan bonificaciones durante un rato: más fuerza, más defensa, más suerte...', 'No mezcles dos elixires iguales. El último que lo hizo todavía brilla por las noches.'],
        ir: 'inicio'
      }
    }
  },

  posadera: {
    hablante: 'posadera',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['¡Hola, cielo! Esto es la posada El Último Escalón. ¿Una cama caliente? Son {precioPosada} monedas.'],
        opciones: [
          { texto: 'Descansar ({precioPosada} oro)', accion: 'descansar', fin: true },
          { texto: '¿Por qué ese nombre?', ir: 'nombre' },
          { texto: 'Ahora no', fin: true }
        ]
      },
      nombre: {
        texto: ['Porque para muchos aventureros fue el último sitio donde durmieron antes de subir a la Torre.', '...Lo sé, lo sé. Mi marido dice que es un nombre fatal para el negocio.'],
        ir: 'inicio'
      }
    }
  },

  banquero: {
    hablante: 'banquero',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['Don Ferrán, banquero y guardián del almacén. Lo que dejas aquí, aquí se queda. Pase lo que pase en la Torre.'],
        opciones: [
          { texto: 'Abrir almacén', accion: 'abrirBanco', fin: true },
          { texto: '¿Cuánto cuesta?', ir: 'coste' },
          { texto: 'Adiós', fin: true }
        ]
      },
      coste: { texto: ['Para los miembros del Gremio guardar es gratis. Paga el Gremio.', 'Ampliar el espacio... eso ya es otra historia.'], ir: 'inicio' }
    }
  },

  entrenador: {
    hablante: 'entrenador',
    inicio: 'inicio',
    nodos: {
      inicio: {
        texto: ['¡Postura! ¡Respira! ...Ah, una cara nueva. Soy Kael, entrenador del Gremio.'],
        opciones: [
          { texto: 'Aprender habilidades', accion: 'abrirEntrenador', fin: true },
          { texto: '¿Algún consejo de combate?', ir: 'consejo' },
          { texto: 'Adiós', fin: true }
        ]
      },
      consejo: {
        texto: ['En la Torre no hay turnos: los monstruos no esperan. Ataca con el clic o con Espacio y encadena golpes.', 'Cuando un monstruo brille en rojo, va a atacar. ¡Esquiva con Shift en el último momento y no te tocará!', 'Las habilidades (1-4) gastan maná y tardan en recargarse. Y lleva pociones: Q para la vida, R para el maná.'],
        ir: 'inicio'
      }
    }
  },

  gregor: {
    hablante: 'gregor',
    inicio: 'inicio',
    nodos: { inicio: { texto: ['¡Gracias otra vez! Mi hija lleva el colgante todos los días.', 'Cuando era joven yo también subía a la Torre... hasta el piso 1, claro.'], fin: true } }
  },

  rosa: {
    hablante: 'rosa',
    inicio: 'inicio',
    nodos: { inicio: { texto: ['La mermelada de slime se vende sola. ¡Gracias a ti!'], fin: true } }
  },

  escaleraSellada: {
    hablante: { nombre: 'Escalera al piso 11', icono: 'estrella' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Una barrera de luz blanca sella la escalera. Al tocarla oyes una voz: «Todavía no».', '(Los pisos 11 a 100 llegarán en próximas actualizaciones.)'], fin: true } }
  },

  /* ---------- Objetos del Claro ---------- */
  fuente: {
    hablante: { nombre: 'Fuente', icono: 'gota' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['El agua cae con un murmullo tranquilo. En el fondo brillan algunas monedas.', 'Una inscripción en el borde dice: «Para quienes subieron y no bajaron».'], fin: true } }
  },
  buzon: {
    hablante: { nombre: 'Buzón', icono: 'sobre' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['El buzón está vacío. Aquí te llegarán cartas del gremio, de los vecinos y la recompensa diaria.'], accion: 'proximamente', param: 'El buzón se activa en la Fase 2', fin: true } }
  },
  muneco: {
    hablante: { nombre: 'Muñeco de entrenamiento', icono: 'espada' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['¡Pum! El muñeco de paja se balancea... y vuelve a su sitio, impasible.', 'Tiene más remiendos que paja.'], fin: true } }
  },
  hoguera: {
    hablante: { nombre: 'Hoguera', icono: 'corazon' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Te calientas las manos junto al fuego. Huele a leña de pino.'], accion: 'calentarse', fin: true } }
  },
  cartel: {
    hablante: { nombre: 'Cartel', icono: 'pergamino' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['↑ TORRE DE LOS CIEN PISOS\n← GREMIO · ALQUIMIA · BANCO · ENTRENADOR\n→ TIENDA · FORJA\n↓ POSADA'], fin: true } }
  },
  munecoNieve: {
    hablante: { nombre: 'Muñeco de nieve', icono: 'estrella' },
    inicio: 'inicio',
    nodos: { inicio: { texto: ['Un muñeco de nieve con una zanahoria por nariz y un cubo por casco.', 'Alguien le ha colgado un cartelito: «Rango S». Al menos uno lo ha conseguido.'], fin: true } }
  }
};
