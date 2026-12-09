/* =====================================================================
   DATOS: LOGROS Y TÍTULOS
   cond.tipo: piso · nivel · oro · stat (contador de estadísticas)
              bestiario (enemigo, cantidad) · rango · rareza · set
              bestiarioCompleto · misiones
   titulo: título que se desbloquea (se elige en Personaje → Títulos)
   ===================================================================== */
const LOGROS = [
  { id: 'piso1', nombre: 'El primer paso', desc: 'Llega al piso 1 de la Torre.', cond: { tipo: 'piso', valor: 1 }, titulo: 'Escalador novato' },
  { id: 'record', nombre: 'Rompe récords', desc: 'Pasa del piso 2 y bate el récord del gremio.', cond: { tipo: 'piso', valor: 3 }, titulo: 'Rompe Récords' },
  { id: 'piso5', nombre: 'Explorador de criptas', desc: 'Llega al piso 5.', cond: { tipo: 'piso', valor: 5 }, titulo: 'Explorador de Criptas' },
  { id: 'piso8', nombre: 'Entre sombras', desc: 'Llega al piso 8.', cond: { tipo: 'piso', valor: 8 }, titulo: 'Caminante de Sombras' },
  { id: 'jefe10', nombre: 'Matacaballeros', desc: 'Derrota al Caballero sin Rostro.', cond: { tipo: 'stat', clave: 'jefeDerrotado', valor: 1 }, titulo: 'Matacaballeros' },
  { id: 'primera', nombre: 'Primera sangre', desc: 'Gana tu primer combate.', cond: { tipo: 'stat', clave: 'combateGanado', valor: 1 } },
  { id: 'cazador', nombre: 'Cazador de monstruos', desc: 'Derrota 100 enemigos.', cond: { tipo: 'stat', clave: 'enemigoDerrotado', valor: 100 }, titulo: 'Cazador de Monstruos' },
  { id: 'slimes', nombre: 'Azote de los slimes', desc: 'Derrota 30 slimes.', cond: { tipo: 'bestiario', enemigo: 'slime', valor: 30 }, titulo: 'Azote de los Slimes' },
  { id: 'mimico', nombre: 'No era un cofre', desc: 'Derrota a un mímico.', cond: { tipo: 'bestiario', enemigo: 'mimico', valor: 1 }, titulo: 'Desconfiado' },
  { id: 'nivel5', nombre: 'Curtido', desc: 'Llega a nivel 5.', cond: { tipo: 'nivel', valor: 5 } },
  { id: 'nivel10', nombre: 'Veterano', desc: 'Llega a nivel 10.', cond: { tipo: 'nivel', valor: 10 }, titulo: 'Veterano' },
  { id: 'forja1', nombre: 'Aprendiz de herrero', desc: 'Forja tu primer objeto.', cond: { tipo: 'stat', clave: 'objetoForjado', valor: 1 } },
  { id: 'forja10', nombre: 'Martillo incansable', desc: 'Forja 10 objetos.', cond: { tipo: 'stat', clave: 'objetoForjado', valor: 10 }, titulo: 'Martillo Incansable' },
  { id: 'mejora5', nombre: 'Buen pulso', desc: 'Mejora un objeto hasta +5.', cond: { tipo: 'stat', clave: 'mejoraMaxima', valor: 5 } },
  { id: 'mejora10', nombre: 'Maestro forjador', desc: 'Mejora un objeto hasta +10.', cond: { tipo: 'stat', clave: 'mejoraMaxima', valor: 10 }, titulo: 'Maestro Forjador' },
  { id: 'epico', nombre: '¡Épico!', desc: 'Consigue un objeto Épico.', cond: { tipo: 'rareza', valor: 3 } },
  { id: 'legendario', nombre: 'De leyenda', desc: 'Consigue un objeto Legendario.', cond: { tipo: 'rareza', valor: 4 }, titulo: 'Cazatesoros' },
  { id: 'mitico', nombre: 'Elegido por la fortuna', desc: 'Consigue un objeto Mítico.', cond: { tipo: 'rareza', valor: 5 }, titulo: 'Elegido por la Fortuna' },
  { id: 'set', nombre: 'Conjuntado', desc: 'Lleva puestas 4 piezas del mismo set.', cond: { tipo: 'set', valor: 4 }, titulo: 'Conjuntado' },
  { id: 'gemas', nombre: 'Joyero', desc: 'Engarza 3 gemas.', cond: { tipo: 'stat', clave: 'gemaEngarzada', valor: 3 } },
  { id: 'rico', nombre: 'Bolsillos llenos', desc: 'Ten 1000 de oro a la vez.', cond: { tipo: 'oro', valor: 1000 }, titulo: 'Bolsillos Llenos' },
  { id: 'rangoD', nombre: 'Aventurero de verdad', desc: 'Alcanza el rango D.', cond: { tipo: 'rango', valor: 'D' } },
  { id: 'rangoB', nombre: 'Experto del gremio', desc: 'Alcanza el rango B.', cond: { tipo: 'rango', valor: 'B' }, titulo: 'Experto del Gremio' },
  { id: 'rangoS', nombre: 'Leyenda', desc: 'Alcanza el rango S.', cond: { tipo: 'rango', valor: 'S' }, titulo: 'Leyenda del Gremio' },
  { id: 'misiones10', nombre: 'Servicial', desc: 'Completa 10 misiones.', cond: { tipo: 'stat', clave: 'misionCompletada', valor: 10 }, titulo: 'Servicial' },
  { id: 'fenix', nombre: 'Ave fénix', desc: 'Cae en la Torre y vuelve a intentarlo.', cond: { tipo: 'stat', clave: 'muerte', valor: 1 }, titulo: 'Ave Fénix' },
  { id: 'naturalista', nombre: 'Naturalista', desc: 'Derrota a todos los tipos de enemigo de los pisos 1-10.', cond: { tipo: 'bestiarioCompleto' }, titulo: 'Naturalista' }
];
