# SD GUNDAM · Asalto urbano

[简体中文](README.md) · [English](README.en.md) · **Español**

Sobrevuela la ciudad lunar con el ν Gundam y deja que sus seis Fin Funnels flanqueen al enemigo. O transforma el Zeta Gundam en Wave Rider y recorre la avenida principal a ras de suelo.

![El ν Gundam bajo fuego en SELENE](docs/validation/selene-performance/combat.png)

| SELENE desde el aire en primera persona | Hangar · selección de una versión anterior |
| :---: | :---: |
| ![Vuelo en primera persona sobre SELENE](docs/validation/selene/flight.png) | ![Unidades SD en el hangar](docs/validation/nu-gallery.png) |

## Tu primera misión

Los menús están en chino. Elige **RX-93** en **出击机体** (unidad), selecciona **SELENE** en **作战地图** (mapa) y pulsa **开始作战** (iniciar). Desde la plataforma 04, avanza unos 60 m por la avenida principal hasta encontrar al primer enemigo. Pulsa `F` para despegar y `T` para cambiar de cámara.

## Cómo jugar en tu equipo

Usa Chrome o Edge con aceleración gráfica, teclado y ratón. Instala **Node.js 22.12 o posterior** (se recomienda la versión 24). En Windows, haz doble clic en **start-game.cmd** y deja abierta la terminal. También puedes ejecutar estos comandos en la carpeta del proyecto.

```sh
npm ci
npm run dev
```

Abre la dirección local que aparece en la terminal. La primera instalación requiere conexión a Internet. Los mapas, los modelos y los sonidos se cargan desde tu equipo. No funciona si abres `index.html` directamente. Para detener el servidor, pulsa Ctrl+C en la terminal.

## Preparación de la misión

| Menú | Opciones |
| --- | --- |
| 作战地图 | Combate entre cráteres y edificios blindados en el frente del Mar de la Tranquilidad o vuela entre las torres de SELENE (ciudad de Von Braun). |
| 任务类型 | **标准战役** te enfrenta a tres oleadas. **夏亚单挑** es un duelo contra el Zaku rojo de Char. |
| 推进规则 | **标准模式** consume energía de propulsión. **无限推进** da energía ilimitada a ambos bandos para desplazarse. |
| 敌方 AI | **经典 AI** es la opción predeterminada. **增强 AI** anticipa tus movimientos y esquiva disparos. |
| 机体整备库 | En el hangar puedes girar los modelos, probar distintas armas y salir a combatir con una unidad pilotable. |

## Controles

| Tecla o botón | Acción |
| --- | --- |
| W A S D / Ratón | Moverse / girar la cámara |
| T | Alternar entre primera y tercera persona |
| Botón izquierdo / derecho | Disparar o atacar cuerpo a cuerpo / apuntar con precisión |
| 1 / 2 / 3 | Arma principal / arma cuerpo a cuerpo / ametralladora (solo RX-78-2 y GM) |
| Mantener Shift | Acelerar en tierra o en vuelo |
| Espacio | Saltar en tierra o ascender en vuelo |
| F / Ctrl | Despegar o aterrizar / descender en vuelo |
| Esc | Pausar y liberar el cursor |

En vuelo, W te lleva hacia donde apunta la mira. Mira hacia arriba para subir o hacia abajo para volar en picado. Suelta las teclas de movimiento para mantenerte en el aire. Despegar requiere 20 puntos de energía y consume 8. Descansa en una azotea o en tierra para recargar.

## Elige tu unidad

- **RX-78-2 Gundam y RGM-79 GM** — Cambia a la ametralladora mientras se enfría el arma de rayos.
- **RX-93 ν Gundam** — Los seis Fin Funnels autónomos dan prioridad a los blancos visibles cerca de la mira. Cada uno tiene 48 puntos de vida. Al volver solo recuperan energía. Si pierdes uno, no lo recuperarás hasta la próxima misión.
- **MS-09 Dom** — Apunta cerca del enemigo para que el cohete de la bazuca gigante lo siga. Si el blanco se oculta tras un edificio, el cohete sigue en línea recta. Usa el sable térmico a corta distancia.
- **MSZ-006 Zeta Gundam** — Con el rifle equipado, pulsa F para transformarte. En vuelo, pulsa 2 para sacar el sable y 1 para volver al modo Wave Rider. En el hangar, **下载 GLB** exporta la configuración elegida del Zeta.

Una flecha ámbar hueca indica una amenaza fuera de pantalla. Una flecha roja sólida avisa de que un cohete te persigue. Busca cobertura y sal de su trayectoria.

## Desarrollo

Ejecuta `npm test`, `npm run typecheck` y luego `npm run build`. Sirve la carpeta `dist/` por HTTP o usa `npm run preview`. Añade `?debug=1` a la URL y ejecuta `sdDiagnostics()` en la consola del navegador para consultar el estado de la misión y del renderizado.

[Guía completa en chino](README.md) · [Arquitectura](docs/ARCHITECTURE.md) · [Recursos y licencias](docs/ASSETS.md) · [Pruebas](docs/QA.md)
