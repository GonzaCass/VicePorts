<p align="center">
  <img src="assets/icon.png" alt="Vice Ports" width="112" />
</p>

<h1 align="center">Vice Ports</h1>

<p align="center">
  <strong>Portable GTA VI Xbox-to-PC Port Launcher — Single-file Windows x64 executable</strong><br />
  <em>Launcher portable para ports de GTA VI (VODKA, Larp More Better, JiangChe Hustler, DARNER, DAGORHIR, GIMZZY, CNF / LarpCity) en un único ejecutable para Windows x64</em>
</p>

<p align="center">
  <a href="#english">English</a> · <a href="#español">Español</a>
</p>

---

<a id="english"></a>

## English

**Vice Ports** is a lightweight, single-file portable launcher written in Rust + WebView2 for managing and launching Xbox Series-to-PC compatibility ports (**VODKA**, **Larp More Better**, **JiangChe Hustler**, **DARNER**, **DAGORHIR**, **GIMZZY**, and **CNF / LarpCity**) right beside your `game_scarlett_master.exe`.

> **Disclaimer:** Vice Ports contains **no game files, assets, saves, or proprietary SDK binaries**. You must supply your own copy of the game.

### Features

- **Single Portable Executable:** Drop `VicePorts.exe` directly next to `game_scarlett_master.exe` — zero extra DLLs, zero installer, instant auto-detection.
- **Multiple compatibility ports:** Manage **VODKA** (first & default), **DARNER** (with experimental NVIDIA DLSS 5 & optimized Ray Reconstruction), **DAGORHIR** (automatic AMD Zen 5 vs Universal build selection for +74% 0.1% lows), **GIMZZY**, and **CNF / LarpCity** with independent profiles, data folders, and shader caches.
- **Complete In-Game F10 Settings Editor:** Browse, search, and modify ~85 in-game F10 settings (upscaling, DLSS/FSR/XeSS/DittoSR, Frame Generation, Ray Reconstruction, Reflex & Frame Warp, HDR10, First-Person FOV, Post-Processing toggles, Ray Tracing, Shadows, Global Illumination, Water, Foliage, Crowd/Traffic Density, Draw Scale, Textures & Engine flags) with **two-way sync** to `<Data>\7952987A\settings.ini`.
- **Automatic Display Detection:** Detects every connected monitor's physical resolution, refresh rate (Hz), and aspect ratio (including Ultrawide 21:9 / 32:9) and offers one-click native resolution selection.
- **Graphics Presets (Built-in & Custom):** Switch instantly between *Console Default*, *Max Performance (8 GB VRAM)*, *Balanced Sweet Spot*, *High Fidelity (12 GB+)*, *Ultra Showcase (16 GB+)*, *Crisp & Clean (No Post-FX)*, or save your own custom presets.
- **Visual Keyboard & Mouse Studio:** Interactive QWERTY keyboard and 5-button gaming mouse map color-coded by category, click-to-rebind primary & alternate keys/mouse buttons, sensitivity & driving controls, and live sync to `bindings.ini` (VODKA/GIMZZY) and `controls.ini` (Darner/Dagorhir/CNF).
- **Save Game Manager (Backup, Export, Import & Cross-Port Transfer):**
  - Automatic rolling pre-launch backups (optional).
  - Manual labeled backups with SHA-256 integrity verification (`saves`, `storage`, `settings.ini`).
  - Export and import `.zip` archives with automatic pre-import safety snapshots.
  - One-click save transfer between **VODKA**, **GIMZZY**, and **CNF**.
- **Automatic Port & Launcher Updates:**
  - Automatically checks GitHub / Gitea releases for all installed ports on startup, verifies SHA-256 checksums + Windows Defender scan, preserves saves and shader caches, and prepares VODKA runtimes.
  - Built-in launcher auto-updater checks `GonzaCass/VicePorts` releases, verifies SHA-256, and swaps the portable executable cleanly.
- **Bilingual Interface:** Instant live switch between **Spanish (ES)** and **English (EN)**.
- **Firewall Offline Toggle & F10 Restart Support:** Optional Windows Firewall outbound block for both the game and port executable, plus automatic relaunch on F10 Restart (`exit code 199`).

### JiangChe Hustler

Select **JiangChe Hustler**, then use **Download port** to install the Windows ZIP from [JiangChe Hustler releases](https://git.gtahub.st/NanJiangZhe/JiangChe-Hustler/releases). Follow the package README for first-time setup. Use **Open JiangChe Hustler** to configure and launch the port in its own launcher.

### Larp More Better

Select **Larp More Better** and use **Download port** to fetch the complete Windows ZIP from the [project releases](https://github.com/larp-more-better/larp-more-better/releases). **Open Larp More Better** opens the port's own launcher, where you can configure it or migrate an older install through **Tools → Import Saves & Settings**.

### Windows port support

| Port | Installation and settings |
| --- | --- |
| VIctory Bogdy | Vice Ports installs the upstream launcher. Use Play there for the engine, display, graphics, ray tracing, and frame generation. |
| Larp More Better | Vice Ports verifies and extracts the complete ZIP. Its own launcher manages graphics, controls, cache, and save migration. |
| Coroq | Vice Ports installs the portable ZIP. Add your game in Coroq's library and configure graphics per game or in F10. |
| Darner | Vice Ports downloads the standalone executable from GTA HUB. Use the shared controls in Vice Ports and Darner's F1 for extra settings. |
| VIctory Suspect | Vice Ports installs the official NVIDIA launcher. Install its engine there, and use the launcher or F10 for settings. |
| VODKA-RDNA | Vice Ports verifies its separate fork package. Prepare runtimes and use FSR on Radeon from its launcher or F10. |
| LarpCity | Vice Ports follows the stable Windows NVIDIA package from LarpCity's official site. Legacy direct-launch settings remain available. |
| JiangChe Hustler | Its own launcher manages graphics, controls, saves, and caches. |
| VODKA | Discontinued on December 24, 2026. Existing installations can launch. [Project status](https://portwatch-6.com/guides/vodka-launcher/) |
| GIMZZY and DAGORHIR | Existing installations and saves are kept available. These ports are out of the new-install catalog. |

The Windows selection follows the [PortWatch VI Lab](https://portwatch-vi.xyz/#race). PengVIn's upstream release targets Linux. Port cards show the GPU audience and the December 25 PortWatch Lab reference FPS with ray tracing enabled and frame generation off. When a separate FG result is available, its version, GPU, resolution and rendered/displayed FPS are identified.

### VODKA forks

**VODKA Continued** and **Tequila** are independent forks. **VIPT** is a path tracing pack that requires a working VODKA 0.9.1 or 0.9.2 installation and uses a separate copy of your save. The VODKA notice can be dismissed. The optional **Migrate to Continued with backup** action installs a separate copy and selects it, preserves the original VODKA installation, and saves a backup of the copied data, settings and profile next to the new package.

### Screenshots

![Play & Presets](docs/screenshot-play.png)
![F10 Settings](docs/screenshot-f10.png)
![Keyboard & Mouse](docs/screenshot-controls.png)
![Save Manager](docs/screenshot-saves.png)

### Usage

1. Download `VicePorts.exe` from the [latest release](https://github.com/GonzaCass/VicePorts/releases/latest).
2. Place `VicePorts.exe` inside your game folder beside `game_scarlett_master.exe`.
3. Double-click `VicePorts.exe` — your game, monitor resolution, and existing ports are detected automatically.

### Build from source

```powershell
cargo build --release
# Output: target\release\vice-ports.exe (rename to VicePorts.exe)
```

---

<a id="español"></a>

## Español

**Vice Ports** es un launcher liviano y portable en un único ejecutable (Rust + WebView2) diseñado para gestionar y ejecutar los ports de compatibilidad de GTA VI para PC (**VODKA**, **DARNER**, **DAGORHIR**, **GIMZZY** y **CNF / LarpCity**) directamente al lado de `game_scarlett_master.exe`.

> **Aviso:** Vice Ports **no incluye archivos del juego, recursos, partidas guardadas ni binarios propietarios**. Debes aportar tu propia copia del juego.

### Características

- **Un único ejecutable portable:** Coloca `VicePorts.exe` junto a `game_scarlett_master.exe` — sin DLLs extra, sin instalador y con detección automática.
- **Selector de ports:** Gestiona **VODKA** (primero y predeterminado), **DARNER** (con soporte experimental NVIDIA DLSS 5 y Ray Reconstruction optimizado), **DAGORHIR** (selección automática de build AMD Zen 5 o Universal), **GIMZZY** y **CNF / LarpCity** con perfiles, carpetas de datos y cachés independientes.
- **Todos los ajustes del menú F10 integrados:** Busca, filtra y modifica ~85 ajustes del menú F10 dentro del juego (escalado DLSS/FSR/XeSS/DittoSR, Frame Generation, Ray Reconstruction, Reflex, HDR10, FOV en primera persona, post-proceso, Ray Tracing, sombras, iluminación global, agua, vegetación, densidad de peatones/tráfico, distancia de dibujado, texturas y motor) con **sincronización bidireccional** con `<Data>\7952987A\settings.ini`.
- **Detección automática del monitor:** Detecta la resolución física real, tasa de refresco (Hz) y relación de aspecto de tus monitores (incluyendo Ultrawide 21:9 / 32:9) y ofrece aplicarla con un clic.
- **Presets gráficos establecidos y personalizados:** Aplica perfiles listos (*Original de Consola*, *Máximo Rendimiento 8 GB VRAM*, *Equilibrado*, *Alta Fidelidad 12 GB+*, *Ultra Showcase 16 GB+*, *Imagen Nítida sin Post-FX*) o guarda tus propios presets.
- **Estudio visual de Teclado y Mouse:** Mapa interactivo del teclado QWERTY y mouse de 5 botones por categorías, remapeo por clic (tecla principal y alternativa), ajustes de sensibilidad y conducción, y sincronización directa con `bindings.ini` (VODKA/GIMZZY) y `controls.ini` (Darner/Dagorhir/CNF).
- **Gestor completo de partidas guardadas (Backup, Exportar, Importar y Transferir):**
  - Backups automáticos opcionales antes de iniciar el juego.
  - Backups manuales con etiqueta y verificación SHA-256 (`saves`, `storage`, `settings.ini`).
  - Exportar e importar archivos `.zip` creando siempre un respaldo de seguridad automático previo.
  - Transferencia directa de partidas entre **VODKA**, **GIMZZY** y **CNF**.
- **Actualizaciones automáticas de ports y del launcher:**
  - Comprueba automáticamente nuevas versiones de los ports instalados al iniciar, verifica SHA-256 y Windows Defender y conserva tus partidas y caché.
  - Auto-actualizador del launcher desde `GonzaCass/VicePorts` con verificación SHA-256 y reemplazo atómico del `.exe`.
- **Bilingüe (ES / EN):** Cambio instantáneo de idioma entre español e inglés.
- **Modo sin red y reinicio F10:** Bloqueo opcional de salida en Windows Firewall y reinicio automático cuando usas *Restart now* en F10 (código `199`).

### JiangChe Hustler

Selecciona **JiangChe Hustler** y pulsa **Descargar port** para instalar el ZIP de Windows de las [releases de JiangChe Hustler](https://git.gtahub.st/NanJiangZhe/JiangChe-Hustler/releases). Completa la instalación inicial según el README del paquete. Desde **Abrir JiangChe Hustler** puedes configurar y arrancar el port con su propio launcher.

### Larp More Better

Seleccioná **Larp More Better** y pulsá **Descargar port** para obtener el ZIP completo de Windows de las [releases del proyecto](https://github.com/larp-more-better/larp-more-better/releases). **Abrir Larp More Better** abre su propio launcher. Si ya usabas LMB, podés importar las partidas y la configuración de la versión anterior con **Tools → Import Saves & Settings**.

### Uso

1. Descarga `VicePorts.exe` desde la [última versión](https://github.com/GonzaCass/VicePorts/releases/latest).
2. Copia `VicePorts.exe` dentro de la carpeta del juego al lado de `game_scarlett_master.exe`.
3. Abre `VicePorts.exe`: detecta automáticamente el juego, la resolución de tu monitor y tus ports instalados.
