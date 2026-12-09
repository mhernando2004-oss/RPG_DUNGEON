/* =====================================================================
   DATOS: CLASES INICIALES
   Para añadir una clase nueva basta con añadir una entrada aquí.
   - stats: estadísticas base a nivel 1
   - accesorio: detalle visual que dibuja el sprite (ver graficos/personaje.js)
   - icono: clave de ICONOS para la tarjeta de selección
   - crecimiento: lo que suben las estadísticas base en cada nivel
   - escalado: lo que da cada punto de atributo (fuerza, agilidad,
     inteligencia, vitalidad) a esta clase
   ===================================================================== */
const CLASES = {
  guerrero: {
    id: 'guerrero',
    nombre: 'Guerrero',
    icono: 'espada',
    accesorio: 'guerrero',
    descripcion: 'Veterano del acero. Aguanta golpes que tumbarían a cualquiera y protege a los suyos en primera línea. Ideal para empezar.',
    stats: { vida: 130, ataque: 14, defensa: 12, velocidad: 6, mana: 30, critico: 5 },
    crecimiento: { vida: 14, ataque: 2.2, defensa: 1.6, velocidad: 0.3, mana: 3, critico: 0.2 },
    escalado: {
      fuerza: { ataque: 2, defensa: 0.3 }, agilidad: { velocidad: 0.8, critico: 0.5 },
      inteligencia: { mana: 5, ataque: 0.5 }, vitalidad: { vida: 12, defensa: 0.6 }
    }
  },
  mago: {
    id: 'mago',
    nombre: 'Mago',
    icono: 'baston',
    accesorio: 'mago',
    descripcion: 'Estudioso de las artes arcanas. Frágil, pero sus hechizos golpean fuerte y a varios enemigos. Vive y muere por su maná.',
    stats: { vida: 80, ataque: 17, defensa: 5, velocidad: 7, mana: 110, critico: 7 },
    crecimiento: { vida: 9, ataque: 2.4, defensa: 0.9, velocidad: 0.4, mana: 10, critico: 0.3 },
    escalado: {
      fuerza: { ataque: 0.7 }, agilidad: { velocidad: 0.8, critico: 0.4 },
      inteligencia: { mana: 8, ataque: 2 }, vitalidad: { vida: 10, defensa: 0.4 }
    }
  },
  picaro: {
    id: 'picaro',
    nombre: 'Pícaro',
    icono: 'daga',
    accesorio: 'picaro',
    descripcion: 'Rápido y escurridizo. Actúa antes que nadie y sus golpes críticos y venenos desangran a los monstruos más duros.',
    stats: { vida: 95, ataque: 12, defensa: 7, velocidad: 13, mana: 50, critico: 18 },
    crecimiento: { vida: 11, ataque: 2, defensa: 1.1, velocidad: 0.8, mana: 5, critico: 0.6 },
    escalado: {
      fuerza: { ataque: 1.5 }, agilidad: { velocidad: 1.2, critico: 1, ataque: 0.5 },
      inteligencia: { mana: 5 }, vitalidad: { vida: 11, defensa: 0.5 }
    }
  },
  arquero: {
    id: 'arquero',
    nombre: 'Arquero',
    icono: 'arco',
    accesorio: 'arquero',
    descripcion: 'Cazador de los bosques del Claro. Ataca desde lejos con flechas certeras y nunca deja que los monstruos se le acerquen.',
    stats: { vida: 95, ataque: 15, defensa: 6, velocidad: 10, mana: 60, critico: 12 },
    crecimiento: { vida: 10.5, ataque: 2.2, defensa: 1, velocidad: 0.6, mana: 5, critico: 0.5 },
    escalado: {
      fuerza: { ataque: 1 }, agilidad: { ataque: 1, velocidad: 1, critico: 0.8 },
      inteligencia: { mana: 6 }, vitalidad: { vida: 11, defensa: 0.5 }
    }
  }
};

/** Nombres visibles y máximos para dibujar las barras de la pantalla de creación */
const ESTADISTICAS = {
  vida:      { nombre: 'Vida',      maximo: 150 },
  ataque:    { nombre: 'Ataque',    maximo: 20 },
  defensa:   { nombre: 'Defensa',   maximo: 15 },
  velocidad: { nombre: 'Velocidad', maximo: 15 },
  mana:      { nombre: 'Maná',      maximo: 120 },
  critico:   { nombre: 'Crítico',   maximo: 25, sufijo: '%' }
};

/** Atributos que se reparten al subir de nivel */
const ATRIBUTOS = {
  fuerza:       { nombre: 'Fuerza',       desc: 'Más ataque físico.' },
  agilidad:     { nombre: 'Agilidad',     desc: 'Más velocidad y crítico.' },
  inteligencia: { nombre: 'Inteligencia', desc: 'Más maná (y poder mágico para el mago).' },
  vitalidad:    { nombre: 'Vitalidad',    desc: 'Más vida y algo de defensa.' }
};
const PUNTOS_ATRIBUTO_POR_NIVEL = 3;
const PUNTOS_HABILIDAD_POR_NIVEL = 1;
const NIVEL_MAXIMO = 50;
