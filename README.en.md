# SD GUNDAM · City Assault

[简体中文](README.md) · **English** · [Español](README.es.md)

Take the ν Gundam above the rooftops of a lunar city and let six Fin Funnels flank your target. Or transform the Zeta Gundam into its Wave Rider form and skim the main avenue.

![The ν Gundam under fire in SELENE](docs/validation/selene-performance/combat.png)

| Over SELENE in first person | Hangar · earlier lineup |
| :---: | :---: |
| ![First-person flight over SELENE](docs/validation/selene/flight.png) | ![SD mobile suits in the hangar](docs/validation/nu-gallery.png) |

## Your first sortie

The menus are in Chinese. Pick **RX-93** under **出击机体** (mobile suit), choose **SELENE** under **作战地图** (map), then click **开始作战** (start). Follow the main avenue from pad 04 for about 60 m to meet the first enemy. Press `F` to take off and `T` to switch views.

## Run locally

Use a desktop browser with hardware acceleration (Chrome or Edge), a keyboard and a mouse. Install **Node.js 22.12+** (24 recommended). On Windows, double-click **start-game.cmd** and leave the terminal open. Alternatively, run these commands in the project folder.

```sh
npm ci
npm run dev
```

Open the local URL printed in the terminal. The first install needs internet access. Maps, models and sounds load locally. Opening `index.html` directly will not work. Press Ctrl+C in the terminal to stop the server.

## Mission setup

| Menu | Options |
| --- | --- |
| 作战地图 | Fight among craters and reinforced buildings on the Sea of Tranquility front, or fly through the towers of SELENE (Von Braun City). |
| 任务类型 | **标准战役** pits you against three waves. **夏亚单挑** is a duel with Char’s red Zaku. |
| 推进规则 | **标准模式** uses boost energy. **无限推进** gives both sides unlimited movement energy. |
| 敌方 AI | **经典 AI** is the default. **增强 AI** leads moving targets and dodges incoming fire. |
| 机体整备库 | Rotate models, preview weapons and launch with a playable suit. |

## Controls

| Input | Action |
| --- | --- |
| W A S D / Mouse | Move / look around |
| T | Toggle first- and third-person views |
| Left / right mouse | Fire or swing / aim precisely |
| 1 / 2 / 3 | Primary / melee / machine gun (RX-78-2 and GM only) |
| Hold Shift | Boost on the ground or in flight |
| Space | Jump on the ground or ascend in flight |
| F / Ctrl | Take off or land / descend in flight |
| Esc | Pause and release the pointer |

In flight, W follows the crosshair. Look up to climb or down to dive. Release movement keys to hover. Takeoff requires 20 energy and spends 8. Rest on a roof or on the ground to recharge.

## Choose your suit

- **RX-78-2 Gundam and RGM-79 GM** — Switch to the machine gun while your beam weapon cools.
- **RX-93 ν Gundam** — Six autonomous Fin Funnels prioritize visible targets near the crosshair. Each has 48 HP. Docking restores energy only. Destroyed units stay lost for the rest of the sortie.
- **MS-09 Dom** — Fire the Giant Bazooka near the target to lock on. If a target ducks behind a building, the rocket continues straight. Use the heat saber up close.
- **MSZ-006 Zeta Gundam** — Press F with the rifle equipped to transform. In flight, press 2 to draw the saber, then 1 to return to Wave Rider form. In the hangar, **下载 GLB** exports the selected Zeta configuration.

An amber outline warns of an off-screen threat. A solid red arrow means a rocket is tracking you. Break line of sight and move away from its last trajectory.

## Development

Run `npm test`, `npm run typecheck`, then `npm run build`. Serve `dist/` over HTTP or use `npm run preview`. With `?debug=1`, call `sdDiagnostics()` in the browser console to inspect rendering and mission state.

[Full guide in Chinese](README.md) · [Architecture](docs/ARCHITECTURE.md) · [Assets and licenses](docs/ASSETS.md) · [QA](docs/QA.md)
