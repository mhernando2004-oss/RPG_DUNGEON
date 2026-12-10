# Créditos de arte

El juego dibuja casi todo con código. Algunos sprites salen de estos packs (todos permiten usarlos dentro de un juego,
pero **no** redistribuir los archivos sueltos; por eso van empaquetados dentro de `js/datos/atlas.js` y no como PNG):

| Pack | Autor | Qué se usa |
|---|---|---|
| 600+ RPG/Adventure Items Asset Pack | Snakerser — https://snakerser.itch.io/ | Iconos de armas, armaduras, joyas, pociones, gemas y materiales |
| Fantasy RPG Character Pack: Portraits & 32x32 Sprites (demo) | Snakerser — https://snakerser.itch.io/ | Retratos de Mirella, la alcaldesa Brisa, el guardia Tomás y Lino |
| Potions & Alchemy Vol 1 (free) | Torchlit Pixels | Ilustraciones de pociones en los tooltips, caldero y mortero |
| ROLEWORLD Cleric (free) | ROLEWORLD | Templo de Villa Aurora, cerezos, pinos y plantas, estatuas, candelabros, cama, y el Rábano mágico |
| Crystals and Ore 24x24 | (pack gratuito) | Cristales y menas de la Torre y algunos materiales |
| Monster Pack (Free) | Admurin | Fotogramas de tajo (Character_Attack_FX), recoloreados para los golpes y habilidades |

**Desde la v1.0.0 ningún sprite se usa tal cual:** todos pasan por un remodelado propio (escalado Scale2x,
paleta del juego, contorno selectivo, biselado, halos y recoloreados por elemento). Los objetos que no existían
en los packs (guantes, huevos de mascota, pergaminos, insignias, alas, colmillos...) están dibujados a mano.

## Tipografías (licencia SIL Open Font License 1.1)

Incluidas en `fuentes/` (obtenidas de Fontsource): **Jacquard 24** (títulos), **Pixelify Sans** (texto),
**Jersey 10** (cifras), **Press Start 2P** y **Silkscreen**. La licencia OFL permite incluirlas en el juego.

El atlas se genera con una herramienta aparte; si cambias los packs hay que volver a generarlo.
