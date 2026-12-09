# La Torre de los Cien Pisos · v0.1.1

RPG de acción en HTML, CSS y JavaScript (Canvas 2D), sin librerías ni imágenes:
todo el pixel art, los iconos, la música y los sonidos se generan con código.
Incluye modo en línea para hasta 4 jugadores **sin servidor**: se publica en GitHub Pages y se pasa un enlace.

## Cómo jugar
- **Solo:** abre `index.html` en el navegador (doble clic).
- **Con amigos:** publica el juego en GitHub Pages (guía paso a paso en `PUBLICAR-EN-GITHUB.md`),
  pulsa **O → Crear sala → Copiar enlace** y pásaselo. Tu amigo entra y aparece donde estés tú.
- Opcional: servidor propio con Node.js en la carpeta `servidor/` (mira `servidor/LEEME.md`).

Al abrir sale la pantalla de carga. La primera vez se crea el personaje y se aparece en el Gremio;
después se entra directamente donde lo dejaste. La partida se guarda sola en `localStorage`.

| Acción | PC | Móvil |
|---|---|---|
| Moverse | WASD / flechas | Joystick |
| Atacar (mantén para seguir) | Clic izquierdo o Espacio · el ratón apunta | Botón grande de espada |
| Esquivar (invulnerable un instante) | Shift o clic derecho | Botón » |
| Habilidades | 1 · 2 · 3 · 4 | 4 botones redondos |
| Poción de vida / maná | Q / R | Botón de poción |
| Hablar, abrir, avanzar diálogos | E o Intro (Espacio fuera de la Torre) | Botón A / tocar la caja |
| Inventario · Personaje · Habilidades · Misiones · Bestiario | I · C · K · J · B | Botones del HUD |
| Jugar en línea | O | Botón del HUD |
| Minimapa grande · Pausa | M · Esc | Tocar el minimapa · ⚙ |

## Qué hay en el juego
- **Combate en tiempo real:** cada clase lucha distinto.
  - Guerrero: combo de 3 tajos; el tercero empuja.
  - Pícaro: 4 cuchilladas rápidas.
  - Mago: proyectiles mágicos.
  - Arquero: flechas.
  - Además: habilidades con maná y enfriamiento en segundos, esquiva con invulnerabilidad, números de daño, destello, retroceso, temblor de cámara y parón al golpear.
- **Monstruos con IA propia:**
  - Slimes que saltan, murciélagos que se lanzan en picado y arañas y fantasmas que disparan.
  - Lobos y mímicos que embisten, y golems con golpes de área avisados en el suelo.
  - Los monstruos brillan en rojo justo antes de atacar.
- **Jefe del piso 10:** el Caballero sin Rostro, con barra propia, tres fases, embestidas, el Tajo del Vacío (zona avisada) y anillos de orbes.
- **4 clases** (Guerrero, Mago, Pícaro y Arquero), cada una con su árbol de 6 habilidades.
- **Equipo:**
  - Iconos pintados y marcos por rareza: común gris, poco común verde, raro azul, épico morado, legendario dorado (con brillo) y mítico rojo.
  - Inventario con el muñeco del personaje, sets y gemas, y la forja con mejoras de +1 a +10.
- **La Torre:** pisos 1-10, botín que cae al suelo y se recoge al acercarse, cofres (y mímicos), y una escalera que se abre al despejar el piso.
- **Gremio y Claro:** NPCs, tiendas, alquimista, banco, posada, buzón, misiones con rango de F a S, bestiario y 27 logros con títulos.
- **En línea:**
  - Salas de 4 jugadores con código o enlace (P2P con PeerJS, funciona desde GitHub Pages).
  - Al entrar por el enlace apareces junto al anfitrión. Botón «Ir con él» para viajar con un compañero.
  - Se ven los compañeros con su nombre y su vida; monstruos y daño sincronizados; cada jugador se lleva su propio botín.

## Estructura
```
index.html
css/style.css          ← paleta y tema en variables CSS (interfaz, mundo y rarezas)
js/nucleo/             ← configuración, utilidades, entrada (teclado, ratón, táctil), guardado, eventos, audio
js/datos/              ← TODO el contenido editable (ver abajo)
js/graficos/           ← pixel art procedural, iconos pintados, luces, partículas y capa de números de daño
js/sistemas/           ← lógica: accion.js (combate en tiempo real), objetos, inventario, forja, torre, misiones...
js/mundo/              ← mapa, entidades (jugador, NPC), enemigos (IA), cámara, gestor del mundo
js/ui/                 ← HUD, pantalla de carga, ventanas (inventario, tiendas, forja, en línea...)
js/red/                ← modo en línea: red.js (sincronización), p2p.js (salas sin servidor), vendor/peerjs.min.js
js/juego.js            ← bucle principal y flujo: carga → creación → Gremio
servidor/              ← servidor propio opcional, Node.js + Socket.IO (ver servidor/LEEME.md)
```

## Añadir contenido sin tocar la lógica (todo en `js/datos/`)
| Quiero añadir o cambiar... | Archivo |
|---|---|
| Objetos, rarezas y colores de rareza, sets, equipo inicial | `items.js` |
| Cómo ataca cada clase, proyectiles, habilidades en tiempo real, IA de cada monstruo | `combate.js` |
| Tiendas, cartas del buzón, recetas, costes de mejora | `comercio.js` |
| Clases y atributos | `clases.js` |
| Habilidades (daño, maná, estados) | `habilidades.js` |
| Enemigos y jefes (con su sprite en texto) | `enemigos.js` |
| Pisos, plantillas de salas, temas y jefes por piso | `torre.js` |
| Misiones, logros, música y sonidos | `misiones.js`, `logros.js`, `musica.js` |
| Mapas, NPCs y diálogos | `mapas.js`, `npcs.js`, `dialogos.js` |

## Ajustes rápidos
- Zoom (cuánto mundo se ve): `VISTA_ANCHO` y `VISTA_ALTO` en `js/nucleo/config.js`.
- Versión que sale en la pantalla de carga: `VERSION_JUEGO` en `js/nucleo/config.js`.
- Dificultad del combate (vida y daño de los monstruos, regeneración, esquiva): `COMBATE` en `js/datos/combate.js`.
- Quitar la nieve: `ESCARCHA: false` en `js/nucleo/config.js`.
