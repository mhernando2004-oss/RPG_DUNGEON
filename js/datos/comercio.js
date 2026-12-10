/* =====================================================================
   DATOS: TIENDAS, CARTAS DEL BUZÓN Y RECETAS DE LA FORJA
   ===================================================================== */

/* ---------------------------- TIENDAS ----------------------------
   stock: objetos a la venta. 'piso' = récord personal mínimo para que
   aparezcan (la tienda mejora a medida que subes la Torre). */
const TIENDAS = {
  mercader: {
    nombre: 'Tienda de Tobías', npc: 'mercader',
    saludo: '¡Todo de primera mano! Bueno, de segunda. Bueno...',
    stock: [
      { id: 'pocion_pequena' }, { id: 'pocion' , piso: 3 }, { id: 'pocion_mana' }, { id: 'pergamino_retorno' },
      { id: 'espada_hierro' }, { id: 'baston_roble' }, { id: 'daga_hierro' }, { id: 'arco_cazador' },
      { id: 'casco_cuero' }, { id: 'armadura_cuero' }, { id: 'guantes_cuero' }, { id: 'botas_cuero' },
      { id: 'anillo_cobre' }, { id: 'amuleto_madera' },
      { id: 'espada_acero', piso: 3 }, { id: 'baston_cristal', piso: 3 }, { id: 'daga_acero', piso: 3 }, { id: 'arco_compuesto', piso: 3 },
      { id: 'casco_hierro', piso: 4 }, { id: 'armadura_hierro', piso: 4 }, { id: 'guantes_hierro', piso: 4 }, { id: 'botas_hierro', piso: 4 },
      { id: 'anillo_plata', piso: 4 }, { id: 'amuleto_luna', piso: 5 },
      { id: 'espada_plata', piso: 6 }, { id: 'baston_lunar', piso: 6 }, { id: 'daga_sombria', piso: 7 }, { id: 'arco_elfico', piso: 7 },
      { id: 'anillo_rubi', piso: 7 },
      { id: 'huevo_slimito', piso: 3 }, { id: 'huevo_buho', piso: 5 }
    ]
  },
  alquimista: {
    nombre: 'Laboratorio de Morgana', npc: 'alquimista',
    saludo: 'No toques nada que burbujee sin preguntar.',
    stock: [
      { id: 'pocion_pequena' }, { id: 'pocion' }, { id: 'pocion_mana' }, { id: 'antidoto' },
      { id: 'bomba_fuego', piso: 2 }, { id: 'elixir_fuerza' }, { id: 'elixir_hierro' },
      { id: 'elixir_rapidez', piso: 3 }, { id: 'elixir_suerte', piso: 5 }
    ]
  }
};

/* ---------------------------- CARTAS ----------------------------
   unica: solo se envía una vez. condicion.piso: se envía al llegar a ese piso.
   adjuntos: { oro, objetos: [[id, cantidad, rareza?]] } */
const CARTAS = {
  bienvenida: {
    unica: true, remitente: 'Gremio de Aventureros', asunto: 'Bienvenida al Gremio',
    texto: 'Estimado aventurero {nombre}:\n\nEl Gremio te da la bienvenida. Adjuntamos un pequeño equipo de supervivencia: pociones, un pergamino de retorno y algo de oro.\n\nRecuerda: el buzón del Claro recibe cada día una recompensa por presentarte al servicio.\n\n— Mirella, recepción',
    adjuntos: { oro: 30, objetos: [['pocion_pequena', 2], ['pergamino_retorno', 1]] }
  },
  diaria: {
    remitente: 'Gremio de Aventureros', asunto: 'Recompensa diaria',
    texto: 'Gracias por presentarte hoy al servicio, {nombre}. Aquí tienes tu asignación diaria. ¡Vuelve mañana!',
    adjuntos: { oro: 40, objetos: [['pocion_pequena', 1], ['mineral_hierro', 1]] }
  },
  lore_piso1: {
    unica: true, condicion: { piso: 1 }, remitente: 'Archivo del Gremio', asunto: 'Diario de un explorador (I)',
    texto: '«Día 1. La puerta se abrió sola, como si nos esperara. Dentro, el aire huele a lluvia aunque no llueve. Los slimes nos miran... ¿se puede decir que miran?»\n\nFragmento hallado en el piso 1. Autor desconocido. Archivado por orden de Mirella.'
  },
  lore_piso3: {
    unica: true, condicion: { piso: 3 }, remitente: 'Mirella, recepción', asunto: 'Has batido el récord del Gremio',
    texto: '{nombre}:\n\nEl piso 3. Once años sin que nadie pasara del segundo, y llegas tú con tu licencia todavía oliendo a tinta.\n\nHe tenido que repintar la placa. Garrick no ha dicho nada, pero se ha quedado mirándola un buen rato.\n\nAdjunto la gratificación del Gremio. Te la has ganado.',
    adjuntos: { oro: 150, objetos: [['rubi', 1], ['pocion', 2]] }
  },
  lore_piso5: {
    unica: true, condicion: { piso: 5 }, remitente: 'Archivo del Gremio', asunto: 'Diario de un explorador (II)',
    texto: '«Día 6. Los esqueletos llevan insignias del Gremio. Insignias de hace cien años. Uno de ellos sostenía un mapa en blanco, como si esperase a que alguien lo dibujara.»'
  },
  lore_piso8: {
    unica: true, condicion: { piso: 8 }, remitente: 'Sin remite', asunto: '(sin asunto)',
    texto: 'Sube.\nSube más.\n\nEl caballero del décimo piso no tiene rostro porque se lo dio a la Torre a cambio de no morir. Tú todavía tienes el tuyo. Cuídalo.\n\nNo le digas a Garrick que te escribo. Todavía no.'
  },
  lore_piso12: {
    unica: true, condicion: { piso: 12 }, remitente: 'Sin remite', asunto: '(sin asunto)',
    texto: 'La forja sigue encendida porque alguien no deja que se apague.\nNo le tengas miedo al fuego. Él tampoco eligió quedarse.\n\nSi Brann pregunta, dile que la marca sigue siendo la misma.'
  },
  lore_piso16: {
    unica: true, condicion: { piso: 16 }, remitente: 'Sin remite', asunto: 'Mapa',
    texto: 'Te dibujo lo que recuerdo:\n\nPiso 17: ceniza.\nPiso 18: ceniza y voces.\nPiso 19: su espada clavada en la puerta.\nPiso 20: la hoguera. Y él, delante.\n\nCuando caiga, no lo mires a la cara. Mírale las manos. Las manos no cambian.\n\n— I.'
  },
  lore_jefe10: {
    unica: true, remitente: 'Archivo del Gremio', asunto: 'Diario de un explorador (III)',
    texto: '«Último día. El caballero ha caído y detrás había una escalera hacia una luz roja. Diez pisos más arriba, dicen, arde una hoguera que lleva al mundo de fuera. Si alguien encuentra este diario: no subáis solos.»',
    adjuntos: { objetos: [['polvo_estelar', 2]] }
  },
  lore_jefe20: {
    unica: true, remitente: 'Iria Valcorta', asunto: 'Gracias',
    texto: '{nombre}:\n\nLo has liberado. Once años guardando esa hoguera para que nadie cruzara antes de estar preparado. Así era Tobal: terco hasta para cuidar de los demás.\n\nYo salí antes. La Torre me dejó pasar porque él se quedó. No me lo perdonaré nunca.\n\nVoy hacia el Bosque Susurrante. Allí hay otra torre, más pequeña y más antigua, y creo que es la raíz de esta. Si quieres respuestas, sígueme. Si quieres vivir tranquilo, quédate en Aurora. Las dos cosas son de valientes.\n\nDile a Garrick que lo siento. Que nunca le culpé.\n\n— Iria',
    adjuntos: { objetos: [['mapa_iria', 1]] }
  },
  rango: {
    remitente: 'Mirella, recepción', asunto: 'Ascenso a rango {rango}',
    texto: '¡Enhorabuena, {nombre}!\n\nPor tus servicios al Gremio has ascendido a rango {rango} ({nombreRango}). Pásate por recepción cuando quieras: las misiones del tablón de tu nuevo rango ya están disponibles.\n\nAdjuntamos tu gratificación.'
  },
  forja_brann: {
    unica: true, remitente: 'Brann, herrero', asunto: 'Tu primera pieza',
    texto: 'Has forjado tu primera pieza. Ni tan mal para unas manos de aventurero. Te mando unos minerales: practica.\n\n— Brann',
    adjuntos: { objetos: [['mineral_hierro', 3]] }
  }
};

/* ---------------------------- RECETAS DE LA FORJA ---------------------------- */
const RECETAS = [
  // Nivel 1
  { resultado: 'espada_hierro', materiales: [['mineral_hierro', 2]], oro: 30 },
  { resultado: 'baston_roble', materiales: [['mineral_hierro', 1], ['gelatina', 3]], oro: 30 },
  { resultado: 'daga_hierro', materiales: [['mineral_hierro', 2]], oro: 30 },
  { resultado: 'arco_cazador', materiales: [['cuero', 1], ['seda_arana', 1], ['ala_murcielago', 2]], oro: 30 },
  { resultado: 'casco_cuero', materiales: [['cuero', 2], ['ala_murcielago', 1]], oro: 25 },
  { resultado: 'armadura_cuero', materiales: [['cuero', 3], ['gelatina', 2]], oro: 40 },
  { resultado: 'guantes_cuero', materiales: [['cuero', 2]], oro: 20 },
  { resultado: 'botas_cuero', materiales: [['cuero', 2], ['ala_murcielago', 1]], oro: 20 },
  { resultado: 'anillo_cobre', materiales: [['mineral_hierro', 1], ['colmillo', 1]], oro: 30 },
  { resultado: 'amuleto_madera', materiales: [['hueso', 1], ['gelatina', 2]], oro: 25 },
  // Nivel 4
  { resultado: 'espada_acero', materiales: [['mineral_hierro', 4], ['colmillo', 2]], oro: 110 },
  { resultado: 'baston_cristal', materiales: [['mineral_hierro', 2], ['seda_arana', 2], ['gelatina', 3]], oro: 110 },
  { resultado: 'daga_acero', materiales: [['mineral_hierro', 3], ['colmillo', 2]], oro: 110 },
  { resultado: 'arco_compuesto', materiales: [['mineral_hierro', 2], ['hueso', 2], ['seda_arana', 2]], oro: 110 },
  { resultado: 'casco_hierro', materiales: [['mineral_hierro', 3], ['hueso', 2]], oro: 90 },
  { resultado: 'armadura_hierro', materiales: [['mineral_hierro', 5], ['cuero', 2]], oro: 140 },
  { resultado: 'guantes_hierro', materiales: [['mineral_hierro', 2], ['cuero', 2]], oro: 80 },
  { resultado: 'botas_hierro', materiales: [['mineral_hierro', 2], ['hueso', 2]], oro: 80 },
  { resultado: 'anillo_plata', materiales: [['mineral_plata', 1], ['seda_arana', 1]], oro: 100 },
  { resultado: 'amuleto_luna', materiales: [['mineral_plata', 1], ['ectoplasma', 2]], oro: 130 },
  // Nivel 7
  { resultado: 'espada_plata', materiales: [['mineral_plata', 3], ['esencia_oscura', 1]], oro: 240 },
  { resultado: 'baston_lunar', materiales: [['mineral_plata', 2], ['ectoplasma', 3], ['esencia_oscura', 1]], oro: 240 },
  { resultado: 'daga_sombria', materiales: [['mineral_plata', 2], ['esencia_oscura', 2]], oro: 240 },
  { resultado: 'arco_elfico', materiales: [['seda_arana', 4], ['mineral_plata', 1], ['esencia_oscura', 1]], oro: 240 },
  { resultado: 'casco_abismo', materiales: [['esencia_oscura', 2], ['seda_arana', 2]], oro: 200 },
  { resultado: 'armadura_abismo', materiales: [['esencia_oscura', 3], ['seda_arana', 3], ['ectoplasma', 2]], oro: 300 },
  { resultado: 'guantes_abismo', materiales: [['esencia_oscura', 2], ['colmillo', 3]], oro: 190 },
  { resultado: 'botas_abismo', materiales: [['esencia_oscura', 2], ['cuero', 3]], oro: 190 },
  { resultado: 'anillo_rubi', materiales: [['mineral_plata', 2], ['rubi', 1]], oro: 250 },
  // Nivel 9-10
  { resultado: 'espada_runica', materiales: [['mineral_plata', 4], ['fragmento_piedra', 3], ['esencia_oscura', 2]], oro: 420 },
  { resultado: 'baston_arcano', materiales: [['mineral_plata', 3], ['ectoplasma', 4], ['esencia_oscura', 3]], oro: 420 },
  { resultado: 'daga_colmillo', materiales: [['colmillo', 6], ['mineral_plata', 3], ['esencia_oscura', 2]], oro: 420 },
  { resultado: 'arco_runico', materiales: [['mineral_plata', 3], ['fragmento_piedra', 2], ['seda_arana', 4]], oro: 420 },
  { resultado: 'amuleto_guardian', materiales: [['fragmento_piedra', 4], ['polvo_estelar', 1]], oro: 380 },
  { resultado: 'espada_vacio', materiales: [['nucleo_guardian', 1], ['esencia_oscura', 4], ['polvo_estelar', 2]], oro: 800 },
  { resultado: 'baston_vacio', materiales: [['nucleo_guardian', 1], ['esencia_oscura', 4], ['polvo_estelar', 2]], oro: 800 },
  { resultado: 'daga_vacio', materiales: [['nucleo_guardian', 1], ['esencia_oscura', 4], ['polvo_estelar', 2]], oro: 800 },
  { resultado: 'arco_vacio', materiales: [['nucleo_guardian', 1], ['esencia_oscura', 4], ['polvo_estelar', 2]], oro: 800 },
  { resultado: 'casco_sinrostro', materiales: [['nucleo_guardian', 1], ['fragmento_piedra', 4], ['polvo_estelar', 1]], oro: 700 },
  { resultado: 'armadura_sinrostro', materiales: [['nucleo_guardian', 1], ['fragmento_piedra', 6], ['polvo_estelar', 2]], oro: 900 }
];

/* ---------------------------- MEJORAS (+1 a +10) ---------------------------- */
const MEJORA = {
  maximo: 10,
  /** Probabilidad de éxito (%) para pasar de +n a +n+1 (índice = mejora actual) */
  exito: [100, 100, 100, 100, 100, 85, 70, 55, 40, 28],
  /** Coste: sube con el nivel de mejora y con el nivel del objeto */
  coste(mejora, nivelObjeto) {
    const oro = Math.round(40 * Math.pow(mejora + 1, 1.6) * (1 + nivelObjeto / 5));
    const materiales = [['mineral_hierro', 1 + Math.floor(mejora / 2)]];
    if (mejora >= 3) materiales.push(['mineral_plata', mejora - 2 > 3 ? 3 : mejora - 2]);
    if (mejora >= 5) materiales.push(['esencia_oscura', mejora - 4]);
    return { oro, materiales };
  }
};

/** Lo que se obtiene al desmontar según la rareza */
const DESMONTAR = {
  comun:      [['mineral_hierro', 1]],
  pococomun:  [['mineral_hierro', 2]],
  raro:       [['mineral_hierro', 2], ['esencia_oscura', 1]],
  epico:      [['mineral_plata', 2], ['esencia_oscura', 1], ['polvo_estelar', 1]],
  legendario: [['mineral_plata', 3], ['esencia_oscura', 2], ['polvo_estelar', 2]],
  mitico:     [['mineral_plata', 4], ['esencia_oscura', 3], ['polvo_estelar', 4]]
};
const PRECIO_EXTRAER_GEMA = 80;

/* Dificultad: forjar cuesta más oro y más materiales (ver ECONOMIA en items.js) */
for (const r of RECETAS) {
  r.oro = Math.round(r.oro * ECONOMIA.MULT_FORJA_ORO);
  r.materiales = r.materiales.map(([id, n]) => [id, Math.ceil(n * ECONOMIA.MULT_FORJA_MATERIALES)]);
}
