# Valdoria: Ceniza y Alba · v1.3.2

*(antes «La Torre de los Cien Pisos»: la Torre es ahora solo el prólogo del juego)*

RPG de acción en HTML, CSS y JavaScript (Canvas 2D), sin librerías ni imágenes:
todo el pixel art, los iconos, la música y los sonidos se generan con código.
Incluye un **mundo en línea compartido sin servidor** (hasta 8 jugadores): se publica en GitHub Pages y todos los que abren el enlace juegan juntos.

## Cómo jugar
- **Solo:** abre `index.html` en el navegador (doble clic).
- **Con amigos:** publica el juego en GitHub Pages (guía paso a paso en `PUBLICAR-EN-GITHUB.md`) y pásales la dirección.
  Al abrirla entran solos en tu mismo mundo; sin salas ni códigos.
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
| Bomba de fuego (hacia el ratón) / Antídoto | F / G | — |
| Hablar, abrir, avanzar diálogos | E o Intro (Espacio fuera de la Torre) | Botón A / tocar la caja |
| Inventario · Personaje · Habilidades · Misiones · Bestiario | I · C · K · J · B | Botones del HUD |
| Mascotas | N | Botón del HUD |
| Menú de juego (y mapa del mundo) | Esc | Botón «Menú» |
| Mundo en línea (quién hay, «Ir con él», jugar sin conexión) | O | Botón del HUD |
| Mapa de la zona y del mundo (triportales) · Pausa | M · Esc | Tocar el minimapa · ⚙ |

## Qué hay en el juego
- **v1.3.2 · La cima de la Prueba:** arreglado el piso 20, que se quedaba en negro (la hoguera estaba en media
  casilla y la vista isométrica fallaba al construir el mapa; además el fundido ya nunca se queda en negro si una zona
  falla: te devuelve al Claro). Nuevo final de la Torre: el Señor de las Cenizas guarda la **Puerta de la Cumbre**
  (sellada con un sello rojo); al vencerlo se abre con luz dorada, la cruzas y llegas a **La Cumbre de la Torre**, donde
  enciendes la última hoguera: te cura, completa la Prueba y te devuelve al Claro con **Villa Aurora desbloqueada**.
  Si sales antes de encenderla, el guardián no vuelve a salir. Menú (Esc) → Guía → **Novedades** con todas las
  versiones. Los que jugaban antes de la v1.3.0 también ven «¡NUEVO!» en la pantalla de carga.
- **v1.3.1 · La Torre, más amable:** rebaja grande de la Torre, que a partir del piso 11 era casi imposible
  (hacían falta ~60 golpes por monstruo). Vida de los monstruos ×1,6 en vez de ×3,2 y +6 % por piso en vez de +38 %;
  defensa +5 % por piso; daño ×0,85 y +3 % por piso; atacan y corren a velocidad normal; menos grupos y más pequeños;
  élites desde el piso 3, mucho menos frecuentes y con ×1,8 de vida; jefes con ×1,7 de vida (antes ×4,5);
  +40 % de experiencia (`COMBATE.MULT_XP`). Ahora en el piso 11 un monstruo cae en ~5–7 golpes y el piso entero en
  menos de un minuto.
- **v1.3.0 · Siempre al día:** abajo a la izquierda de la pantalla de carga salen las novedades de la versión
  (o de todas las que te has perdido, con «¡NUEVO!»); si vienes de una versión anterior, la carga espera a que pulses
  una tecla para que dé tiempo a leerlas. Si se publica una versión nueva mientras alguien juega, en menos de un minuto
  le sale arriba «¡Valdoria se ha actualizado!» con lo que ha cambiado y el botón **Actualizar ahora** (guarda la
  partida, descarga la versión nueva saltándose la caché y recarga) o **Más tarde** (queda una pastilla arriba).
  Si un amigo entra al mundo con una versión más nueva, también avisa. Ver «Publicar una versión nueva».
- **v1.2.1 · Dificultad rebajada:** los monstruos hacen la mitad de daño base y su ataque ya no sube un 38 %
  por piso, sino un 6 % (sigue subiendo porque los monstruos de arriba son más fuertes). Jefes con la mitad de
  daño y el ataque especial un 20 % más flojo, élites algo más suaves, los monstruos atacan menos seguido,
  más invulnerabilidad tras recibir un golpe (0,7 s), veneno/quemadura/sangrado un 40 % más flojos y la vida se
  regenera poco a poco en la Torre cuando ningún monstruo te persigue. Todo se ajusta en `js/datos/combate.js`
  (`DANO_ENEMIGOS`, `DANO_JEFES`…) y `js/datos/torre.js` (`escaladoDanoPorPiso`).
- **v1.2.0 · Nuevo nombre y más:** el juego pasa a llamarse **Valdoria: Ceniza y Alba**. Pantalla de carga
  nueva (amanecer sobre Valdoria: hoguera en un acantilado, el mar, Villa Aurora y la Torre a lo lejos, con
  brasas, pájaros y rayos de sol animados). En el inventario los objetos se **arrastran**: a otra casilla (se
  intercambian si está ocupada), a un hueco del equipo para ponértelos, del equipo a la mochila para quitártelos,
  o fuera de la ventana para tirarlos (pide confirmación). Cada objeto recuerda su casilla.
- **v1.1.0 · Diario, mapas y triportales estilo Lost Ark:**
  - **Diario de misiones (J):** pestañas En curso / Guía / Completadas, buscador, grupos plegables con contador
    (Prólogo, encargos, tablón, diarias) y ficha con descripción, objetivos con barra, recompensas con iconos y
    botones Seguir / Ver en el mapa / Abandonar. El tablón del Gremio usa la misma ventana, agrupado por rango.
  - **Minimapa:** el mapa de la zona en pergamino sobre pizarra, en la misma vista isométrica que el juego,
    centrado en ti, con flecha y cono de visión, servicios, misiones (! ?), salidas, enemigos y zoom (+ −).
  - **Mapa (M):** pestaña Zona con nombres de lugares, leyenda y **triportales**; pestaña Mapa del mundo pintado
    (mares, relieve, regiones y caminos) con zoom (rueda o + −) y arrastre.
  - **Triportales:** piedras azules en el Claro (3) y en Villa Aurora (5). Se activan al acercarte; luego, desde el
    mapa, te llevan al instante a cualquier triportal activado de una zona abierta (no funcionan dentro de la Torre).
- **v1.0.1 · Perfil e inventario estilo Lost Ark:** las teclas I y C abren dos ventanas flotantes, una al lado
  de la otra y sin oscurecer el mundo. **Perfil de personaje** (pestañas Equipo, Atributos y Títulos): ficha con
  emblema de clase, huecos de equipo alrededor del personaje (se gira arrastrando), nivel de objeto equipado y
  conseguido, y atributos básicos y de combate. **Inventario**: filtros con iconos, rejilla compacta con huecos
  bloqueados, ordenar/ampliar y el oro abajo. Clic derecho equipa, usa o desequipa; clic izquierdo abre un menú.
- **Gran actualización v1.0.0 «Prólogo»:**
  - **Vista isométrica** estilo Lost Ark: suelos, muros, casas, la Torre y el templo se construyen en 3D
    isométrico (`js/graficos/iso.js`, `escena-iso.js`, `objetos-iso.js`); los edificios se vuelven
    transparentes cuando te tapan. La lógica, las colisiones y el modo en línea siguen en coordenadas del mundo.
  - **Arte remodelado y original:** los sprites de los packs pasan por un remodelado propio (Scale2x, paleta
    del juego con sombras violetas y luces doradas, contorno selectivo, biselado y halos de encantamiento por
    familia de objeto). Los objetos que faltaban (guantes, huevos, pergaminos, insignias...) están dibujados a mano.
  - **Inventario nuevo:** ficha con nivel de equipo y poder, personaje sobre pedestal que se puede girar,
    casillas con fondo por rareza, flecha verde ▲ si un objeto te mejora, etiqueta NUEVO, barra de capacidad,
    doble clic para equipar o usar, y tooltips con cabecera de rareza, nivel de objeto y barra de mejora.
  - **Habilidades mejoradas:** tajos con fotogramas de efecto (del Monster Pack, recoloreados por elemento),
    estrellas de impacto, destellos, columnas de luz, runas giratorias, grietas y quemaduras en el suelo.
    Cada técnica activa **despierta** al nivel 3 y gana un efecto nuevo (onda de choque, supernova, cruz de sombras...).
  - **Historia reescrita:** el Prólogo «La Prueba de la Torre» con 9 misiones principales (Mirella, Garrick, Brann
    y la alcaldesa Brisa), cartas sin remite que guían al jugador, últimas palabras de los guardianes y un final
    que lleva a Villa Aurora. Diálogos de todos los personajes revisados y nuevas misiones secundarias.
  - **Interfaz estilo «Crimson»:** paneles oscuros con filetes de bronce y oro y gemas carmesí, tipografías pixel
    incluidas (Jacquard 24, Pixelify Sans, Jersey 10), diálogos cinematográficos con bandas negras, cartel de
    zona al llegar, seguimiento de misión con capítulo, avisos importantes en estandarte y registro lateral de botín.
- **Arte nuevo (v0.5.0):** iconos dibujados a mano para casi todo el equipo, pociones y materiales; retratos pintados
  en los diálogos; Templo de la Aurora, cerezos y pinos en Villa Aurora; estatuas y candelabros en el Gremio; cama
  nueva en tu habitación; cristales que brillan en los pisos altos de la Torre; y un monstruo nuevo animado, el
  **Rábano mágico** (pisos 1-4). Créditos en `CREDITOS.md`; todo va en un atlas (`js/datos/atlas.js`).
- **La Torre (20 pisos) es el TUTORIAL:** guardianes en el piso 10 (Caballero sin Rostro) y en el 20 (Señor de las Cenizas).
  Al vencer al del 20 se enciende una **hoguera** que abre el **mapa del mundo**.
- **Mundo abierto por zonas (estilo Pokémon):** el mapa del mundo (`js/datos/mundo.js` y `js/ui/mapa-mundo.js`) muestra
  las regiones unidas por caminos. La **zona principal es Villa Aurora**, donde empieza la aventura. Desde cualquier
  hoguera se viaja a las zonas abiertas, y las zonas también se unen a pie por los bordes del mapa (el sur de Villa
  Aurora lleva al Claro). Bosque Susurrante, Costa de Sal, Picos Helados, Dunas de Ámbar y Ciudadela Real: próximamente.
- **Interfaz estilo Lost Ark:** barra superior con hora, avisos, monedas y zona; panel central con vida | orbe | maná y
  habilidades | objetos; barra inferior con nivel de combate y accesos con nombre. **Esc** abre el **Menú de juego**
  (Expedición, Personaje, Aventura, Guía y Comunidad).
- **Muy difícil (v0.3.0):** los monstruos pegan mucho más (`DANO_ENEMIGOS` 2,4), subir de nivel cuesta mucho más,
  solo das 1 punto de habilidad cada 2 niveles y cada rango de habilidad cuesta más puntos. El equipo cae poco y
  la tienda y la forja son caras, pero **los objetos importan**: las estadísticas del equipo valen ×1,8
  (`ECONOMIA` en `js/datos/items.js`).
- **Mascotas (tecla N):** Lobezno, Slimito, Búho sabio y Dragoncito. Te siguen, suman estadísticas, luchan en la
  Torre (y algunas curan o dan maná), suben de nivel con cada monstruo y tus amigos las ven en línea.
  Se consiguen con **huevos**: Slimito y Búho en la tienda de Tobías; Lobezno muy raro de lobos y élites; Dragoncito
  de los jefes. Datos en `js/datos/mascotas.js`.
- **Banco y posada con interior:** en el banco abres la **caja fuerte** directamente (sin hablar con Don Ferrán).
  En la posada puedes **comprar tu habitación** (600 oro, pago único): cama gratis para recuperarte y baúl privado.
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
- **4 clases** (Guerrero, Mago, Pícaro y Arquero), cada una con su árbol de 6 habilidades. Se empieza con la primera
  habilidad aprendida y las demás se aprenden con la tecla K al subir de nivel (barra 1-4 con candado y nivel necesario).
- **La Torre es difícil:** muchos más monstruos por piso, más vida y daño, IA más agresiva, monstruos **élite** con aura
  roja (×2,5 vida, ×1,5 daño, mejor botín) y pociones con 3 s de espera. Todo se ajusta en `COMBATE` (`js/datos/combate.js`)
  y `TORRE` (`js/datos/torre.js`).
- **Equipo:**
  - Iconos pintados y marcos por rareza: común gris, poco común verde, raro azul, épico morado, legendario dorado (con brillo) y mítico rojo.
  - Inventario con el muñeco del personaje, sets y gemas, y la forja con mejoras de +1 a +10.
- **La Torre:** pisos 1-20 (5 monstruos nuevos en la segunda mitad), botín que cae al suelo y se recoge al acercarse, cofres (y mímicos), y una escalera que se abre al despejar el piso.
- **Gremio y Claro:** NPCs, tiendas, alquimista, banco, posada, buzón, misiones con rango de F a S, bestiario y 27 logros con títulos.
- **En línea:**
  - Mundo compartido automático (P2P con PeerJS, funciona desde GitHub Pages); si el anfitrión se va, otro toma el relevo.
  - Botón «Ir con él» para viajar con un compañero.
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
| Mapas (también banco, posada y habitación), NPCs y diálogos | `mapas.js`, `npcs.js`, `dialogos.js` |
| Mascotas (bonificaciones, ataques, sprites) | `mascotas.js` |

## Ajustes rápidos
- Zoom (cuánto mundo se ve): `VISTA_ANCHO` y `VISTA_ALTO` en `js/nucleo/config.js`.
- Versión que sale en la pantalla de carga: `VERSION_JUEGO` en `js/nucleo/config.js` (ver abajo).

## Publicar una versión nueva (con aviso a quien esté jugando)
1. Sube `VERSION_JUEGO` en `js/nucleo/config.js` (por ejemplo de `1.3.0` a `1.4.0`).
2. Añade la versión **al principio** de la lista `NOVEDADES` en `js/datos/novedades.js`: versión, fecha,
   título y 2–3 cambios cortos, escritos para los jugadores.
3. Pon esa misma versión, título y cambios en **`version.json`** (en la raíz, junto a `index.html`).
   Es el archivo que el juego consulta cada minuto: si su versión es mayor que la que tiene cargada un jugador,
   le sale el aviso de actualización. Las tres cosas tienen que coincidir.
4. Commit + Push. Cuando GitHub Pages termina de publicar (el ✓ verde en *Actions*), los que estén jugando
   ven el aviso en menos de un minuto. Ya no hace falta pedirles que pulsen Ctrl+F5.
- Abriendo `index.html` con doble clic (`file://`) no se comprueba nada: el aviso solo funciona desde la web.
- Dificultad del combate (vida y daño de los monstruos, regeneración, esquiva): `COMBATE` en `js/datos/combate.js`.
- Quitar la nieve: `ESCARCHA: false` en `js/nucleo/config.js`.
