import type { PortId } from "./types";

export interface F10Item {
  key: string;
  cat: "display" | "postfx" | "world" | "rt" | "lighting" | "water" | "engine";
  live: boolean;
  ports: PortId[];
  values: string[];
  en: string;
  es: string;
  den: string;
  des: string;
}

const Q4 = ["default", "low", "medium", "high", "ultra"];
const ONOFF = ["default", "off", "on"];
const DIST1 = ["default", "0.25", "0.5", "0.75", "1", "1.5", "2", "4"];
const PCT_DENSITY = ["default", "0%", "10%", "25%", "50%", "65%", "75%", "85%", "100%", "125%", "150%"];
const PCT_DRAW = ["default", "20%", "30%", "40%", "50%", "60%", "70%", "80%", "90%", "100%", "125%", "150%"];
const FOV_VALS = ["default", "70", "75", "80", "85", "90", "95", "100", "105", "110", "115", "120"];
const GAMMA_VALS = ["default", ...Array.from({ length: 31 }, (_, i) => String(i))];
const EXP_VALS = ["default", "-2.0", "-1.5", "-1.0", "-0.75", "-0.5", "-0.25", "0.0", "+0.25", "+0.5", "+0.75", "+1.0", "+1.5", "+2.0"];
const ALL_PORTS: PortId[] = ["vodka", "darner", "dagorhir", "gimzzy", "cnf"];

export const F10_CATALOG: F10Item[] = [
  // DISPLAY & UPSCALING
  { key: "frame_rate", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "20", "30", "40", "60"], en: "Frame-rate cap", es: "Límite de FPS", den: "Target FPS and game clock step.", des: "FPS objetivo y paso del reloj del juego." },
  { key: "upscaler", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "off", "dlss", "fsr", "xess", "dittosr"], en: "Upscaler", es: "Escalador (Upscaler)", den: "DLSS, FSR, XeSS, DittoSR or title TAAU (off).", des: "DLSS, FSR, XeSS, DittoSR o TAAU original (off)." },
  { key: "upscaler_mode", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "native", "ultra quality", "quality", "balanced", "performance", "ultra performance"], en: "Upscaler mode", es: "Modo de escalado", den: "Internal render scale (Native = DLAA).", des: "Resolución interna (Native = DLAA)." },
  { key: "upscaler_sharpening", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "off", "0.1", "0.2", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9", "1"], en: "Upscaler sharpening", es: "Nitidez de escalado", den: "Post-upscale sharpening strength (RCAS/NIS).", des: "Fuerza de nitidez tras escalar (RCAS/NIS)." },
  { key: "upscaler_sharpener", cat: "display", live: true, ports: ["vodka", "dagorhir"], values: ["default", "rcas", "cas"], en: "DLSS sharpener filter", es: "Filtro de nitidez DLSS", den: "AMD RCAS (anti-ringing) or AMD CAS micro-contrast.", des: "AMD RCAS (suave) o AMD CAS (micro-contraste)." },
  { key: "ray_reconstruction", cat: "display", live: false, ports: ["vodka", "darner", "dagorhir", "gimzzy"], values: ONOFF, en: "DLSS Ray Reconstruction", es: "DLSS Ray Reconstruction", den: "AI denoiser for RT reflections & shadows (needs nvngx_dlssd.dll).", des: "Denoising IA para reflejos y sombras RT (requiere nvngx_dlssd.dll)." },
  { key: "dlss5", cat: "display", live: true, ports: ["darner"], values: ONOFF, en: "NVIDIA DLSS 5 (Experimental)", es: "NVIDIA DLSS 5 (Experimental)", den: "Neural rendering in Darner (F1 > DLSS 5; off by default).", des: "Renderizado neuronal en Darner (F1 > DLSS 5; desactivado por defecto)." },
  { key: "frame_generation", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "off", "2x", "3x", "4x", "5x", "6x"], en: "Frame generation", es: "Generación de cuadros", den: "Generated frames multiplier (2x–6x depending on generator).", des: "Multiplicador de cuadros generados (2x–6x según generador)." },
  { key: "frame_generator", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "dlss", "fsr", "xess", "mvfg", "ditto"], en: "Frame generator", es: "Motor Frame Gen", den: "NVIDIA DLSS (Streamline), AMD FSR, Intel XeSS, MVFG or Ditto.", des: "NVIDIA DLSS (Streamline), AMD FSR, Intel XeSS, MVFG o Ditto." },
  { key: "reflex", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "off", "on", "boost"], en: "NVIDIA Reflex", es: "NVIDIA Reflex", den: "Lowers input latency; Boost locks max GPU clock.", des: "Reduce latencia de entrada; Boost mantiene reloj máximo." },
  { key: "frame_warp", cat: "display", live: false, ports: ["vodka", "dagorhir"], values: ONOFF, en: "Reflex 2 Frame Warp", es: "Reflex 2 Frame Warp", den: "Experimental NVIDIA Reflex 2 late-warp (needs nvngx_latewarp.dll).", des: "NVIDIA Reflex 2 experimental (requiere nvngx_latewarp.dll)." },
  { key: "hdr", cat: "display", live: false, ports: ALL_PORTS, values: ONOFF, en: "HDR10 Output", es: "Salida HDR10", den: "BT.2020 PQ output (requires Windows HDR enabled).", des: "Salida BT.2020 PQ (requiere HDR activo en Windows)." },
  { key: "sync_interval", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "1", "2", "3", "4"], en: "V-Sync interval", es: "Intervalo V-Sync", den: "Display refresh divisor when frame cap is 0.", des: "Divisor de refresco cuando el límite FPS es 0." },
  { key: "scaling_mode", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "1/1", "1/2", "2/3", "3/4", "4/5", "5/6", "7/8", "9/10", "11/12", "14/15", "29/30"], en: "Title render scale", es: "Escala nativa del juego", den: "Game's internal scale when DLSS/FSR is off.", des: "Escala interna del juego cuando DLSS/FSR está apagado." },
  { key: "taa", cat: "display", live: true, ports: ALL_PORTS, values: ["default", "0", "1", "2"], en: "Temporal Anti-Aliasing", es: "Anti-Aliasing Temporal (TAA)", den: "Title's built-in TAA2 pass (leave default under DLSS/FSR).", des: "TAA2 propio del juego (dejar en default con DLSS/FSR)." },

  // CAMERA, HUD & POST-FX
  { key: "first_person", cat: "postfx", live: true, ports: ALL_PORTS, values: ONOFF, en: "First-person view (F7)", es: "Vista en primera persona (F7)", den: "Character's eye camera on foot & driving (1.0.2.1).", des: "Cámara en primera persona a pie y conduciendo (1.0.2.1)." },
  { key: "first_person_fov", cat: "postfx", live: true, ports: ["vodka", "dagorhir"], values: FOV_VALS, en: "First-person FOV", es: "FOV en primera persona", den: "Horizontal 16:9 field of view angle (70°–120°).", des: "Campo de visión horizontal en 16:9 (70°–120°)." },
  { key: "motion_blur", cat: "postfx", live: true, ports: ALL_PORTS, values: ONOFF, en: "Motion blur", es: "Desenfoque de movimiento", den: "Camera and object motion blur.", des: "Desenfoque de movimiento de cámara y objetos." },
  { key: "motion_blur_limit", cat: "postfx", live: true, ports: ALL_PORTS, values: ["default", "4", "8", "12", "16", "24", "32"], en: "Motion blur limit", es: "Límite de Motion Blur", den: "Maximum blur length (title default 16).", des: "Longitud máxima de desenfoque (default 16)." },
  { key: "motion_blur_scale", cat: "postfx", live: true, ports: ALL_PORTS, values: ["default", "0.25", "0.5", "0.75", "1", "1.5", "2"], en: "Motion blur strength", es: "Intensidad de Motion Blur", den: "Multiplier on blur length (default 1).", des: "Factor multiplicador de intensidad (default 1)." },
  { key: "depth_of_field", cat: "postfx", live: false, ports: ["vodka", "darner", "dagorhir", "gimzzy"], values: ONOFF, en: "Depth of field", es: "Profundidad de campo (DoF)", den: "Off keeps background & cutscenes sharp.", des: "Apagado mantiene todo enfocado sin desenfoque de fondo." },
  { key: "vignette", cat: "postfx", live: false, ports: ALL_PORTS, values: ONOFF, en: "Screen vignette", es: "Viñeta de pantalla", den: "Off removes darkened screen corners.", des: "Apagado quita el oscurecimiento de las esquinas." },
  { key: "aim_vignette", cat: "postfx", live: false, ports: ["vodka", "darner", "dagorhir", "gimzzy"], values: ONOFF, en: "Aim & speed vignette", es: "Viñeta al apuntar/acelerar", den: "Off removes dark vignette while aiming or driving fast.", des: "Apagado quita el oscurecimiento al apuntar o ir rápido." },
  { key: "dark_edges", cat: "postfx", live: false, ports: ["vodka", "darner", "dagorhir", "gimzzy"], values: ONOFF, en: "Dark screen edges", es: "Bordes oscuros", den: "Off removes top/bottom/side dark gradients.", des: "Apagado quita los degradados oscuros en bordes." },
  { key: "screen_overlay", cat: "postfx", live: false, ports: ["darner"], values: ONOFF, en: "Screen overlay (Darner)", es: "Overlay de pantalla (Darner)", den: "Keep On alongside Dark screen edges to avoid sky blocks around trees.", des: "Mantener en On junto a Bordes oscuros para evitar artefactos en árboles." },
  { key: "heat_haze", cat: "postfx", live: false, ports: ["vodka", "darner", "dagorhir", "gimzzy"], values: ONOFF, en: "Heat haze", es: "Distorsión por calor (Calima)", den: "Off removes shimmering heat distortion while keeping sky intact.", des: "Apagado quita la distorsión térmica manteniendo la atmósfera." },
  { key: "gamma", cat: "postfx", live: true, ports: ALL_PORTS, values: GAMMA_VALS, en: "Gamma", es: "Gamma", den: "Picture gamma (15 = default 2.4).", des: "Gamma de imagen (15 = 2.4 por defecto)." },
  { key: "exposure", cat: "postfx", live: true, ports: ALL_PORTS, values: EXP_VALS, en: "Exposure (EV)", es: "Exposición (EV)", den: "Live brightness offset from -2.0 to +2.0 EV.", des: "Compensación de brillo en vivo de -2.0 a +2.0 EV." },
  { key: "panel_scale", cat: "postfx", live: true, ports: ["vodka", "darner", "dagorhir", "cnf"], values: ["default", "75%", "100%", "125%", "150%", "175%", "200%"], en: "F9 overlay size", es: "Tamaño overlay F9", den: "Scales the F9 performance monitor panel.", des: "Escala el panel de rendimiento F9." },
  { key: "hud_placement", cat: "postfx", live: true, ports: ["cnf", "darner", "dagorhir"], values: ["default", "centered", "screen edges"], en: "Ultrawide HUD placement", es: "Posición HUD Ultrawide", den: "Radar alignment on ultrawide monitors.", des: "Ubicación del radar en monitores ultrawide." },
  { key: "hud_scale", cat: "postfx", live: true, ports: ["vodka", "darner", "dagorhir", "cnf"], values: ["default", "50%", "75%", "100%", "125%", "150%"], en: "HUD scale", es: "Escala del HUD", den: "Scales radar & HUD elements.", des: "Tamaño del radar y elementos del HUD." },
  { key: "language", cat: "postfx", live: true, ports: ALL_PORTS, values: ["default", "en", "es", "pt-BR", "de", "fr", "it", "pl", "tr", "ru", "cs", "zh-CN", "zh-TW"], en: "F10 / F1 Menu language", es: "Idioma del menú F10 / F1", den: "Language used inside the in-game overlay.", des: "Idioma del menú F10 / F1 dentro del juego." },

  // WORLD & POPULATION
  { key: "texture_detail", cat: "world", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "full", "1 level down", "2 levels down"], en: "Texture detail (VRAM saver)", es: "Detalle de texturas (Ahorro VRAM)", den: "Drops streamed mips 1–2 levels to drastically lower VRAM.", des: "Baja 1–2 niveles de mips para reducir drásticamente VRAM." },
  { key: "draw_scale", cat: "world", live: true, ports: ["vodka"], values: PCT_DRAW, en: "Draw distance scale", es: "Escala distancia de dibujado", den: "Scales object/grass LOD distance to reduce CPU draw calls.", des: "Escala distancia de objetos y césped para aliviar CPU." },
  { key: "crowd_density", cat: "world", live: true, ports: ["vodka"], values: PCT_DENSITY, en: "Crowd density", es: "Densidad de peatones", den: "Pedestrian & ambient scenario spawn scale (0%–150%).", des: "Cantidad de peatones y escenarios (0%–150%)." },
  { key: "traffic_density", cat: "world", live: true, ports: ["vodka"], values: PCT_DENSITY, en: "Traffic density", es: "Densidad de tráfico", den: "Road and parked vehicle spawn scale (0%–150%).", des: "Cantidad de vehículos en calles y estacionados (0%–150%)." },
  { key: "grass_lod", cat: "world", live: true, ports: ["vodka", "gimzzy", "cnf"], values: DIST1, en: "Grass detail distance", es: "Distancia de césped", den: "Distance scale of grass blades.", des: "Escala de distancia de detalle del césped." },
  { key: "object_detail_distance", cat: "world", live: true, ports: ["cnf"], values: DIST1, en: "Object detail distance", es: "Distancia detalle objetos", den: "LOD distance multiplier for world props.", des: "Distancia de detalle para objetos del mundo." },
  { key: "small_cull_threshold", cat: "world", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "0", "0.5", "1", "2", "4"], en: "Small object cull threshold", es: "Umbral descarte objetos pequeños", den: "Higher values skip tiny distant objects faster.", des: "Valores altos omiten objetos pequeños más rápido." },
  { key: "vehicle_lod_bias", cat: "world", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "-1", "-0.5", "0", "0.5", "1"], en: "Vehicle detail bias", es: "Sesgo LOD de vehículos", den: "Adjusts vehicle model detail transition.", des: "Ajusta transición de detalle de vehículos." },
  { key: "vehicle_hd_count", cat: "world", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "0", "1", "2", "3", "4", "6", "8"], en: "High-detail vehicles limit", es: "Límite de vehículos HD", den: "Max simultaneous high-detail vehicles.", des: "Máximo de vehículos en alta definición simultáneos." },
  { key: "imposter_quality", cat: "world", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Distant imposter quality", es: "Calidad de impostores lejanos", den: "Quality of distant stand-in meshes.", des: "Calidad de mallas lejanas simplificadas." },
  { key: "damage_models_enabled", cat: "world", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "Vehicle & object damage models", es: "Modelos de daño", den: "Enables deformation damage meshes.", des: "Activa deformación de vehículos y objetos." },

  // RAY TRACING & SHADOWS
  { key: "bvh_quality", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "RT BVH structure quality", es: "Calidad estructura BVH (RT)", den: "Ray-tracing acceleration structure detail.", des: "Detalle de estructuras de aceleración Ray Tracing." },
  { key: "rt_directional_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "RT sun shadows", es: "Sombras solares Ray Tracing", den: "Ray-traced sunlight shadow quality.", des: "Calidad de sombras del sol por Ray Tracing." },
  { key: "rt_local_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "RT local shadows", es: "Sombras locales Ray Tracing", den: "Ray-traced local light shadow quality.", des: "Calidad de sombras RT de luces locales." },
  { key: "rt_lod_light_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "RT distant light shadows", es: "Sombras RT de luces lejanas", den: "Ray-traced shadows from far light sources.", des: "Sombras Ray Tracing de luces distantes." },
  { key: "rt_dynamic_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "RT moving object shadows", es: "Sombras RT en objetos móviles", den: "Ray-traced shadows cast by moving entities.", des: "Sombras Ray Tracing de vehículos y personajes." },
  { key: "directional_shadow_quality", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Sun shadow quality", es: "Calidad sombras solares", den: "Standard cascaded sun shadow quality.", des: "Calidad de sombras solares principales." },
  { key: "local_shadow_quality", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Local shadow quality", es: "Calidad sombras locales", den: "Quality of local lamp and interior shadows.", des: "Calidad de sombras de farolas e interiores." },
  { key: "directional_screen_space_shadow_quality", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "0", "1", "2", "3"], en: "Sun screen-space shadows", es: "Sombras screen-space del sol", den: "Contact shadow detail (0–3).", des: "Detalle de sombras de contacto (0–3)." },
  { key: "shadow_soft_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Soft shadows", es: "Sombras suaves", den: "Penumbra filtering quality (leave default to avoid cascade flicker).", des: "Suavizado de bordes de sombra (dejar default para evitar titileo)." },
  { key: "shadow_alpha_shadow_quality", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Alpha / foliage shadow quality", es: "Sombras de superficies traslúcidas", den: "Shadows cast through leaves and fences.", des: "Sombras proyectadas por hojas y rejas." },
  { key: "shadow_alpha_tinted_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "Tinted translucent shadows", es: "Sombras tintadas traslúcidas", den: "Colored shadows through tinted glass.", des: "Sombras coloreadas a través de vidrios." },
  { key: "shadow_grass_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Grass shadows", es: "Sombras del césped", den: "Shadow detail on grass blades.", des: "Detalle de sombras proyectadas en césped." },
  { key: "shadow_long_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "Long shadows", es: "Sombras largas", den: "Extended shadows during sunrise/sunset.", des: "Sombras extendidas al amanecer y atardecer." },
  { key: "shadow_particle_shadows", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "Particle shadows", es: "Sombras de partículas", den: "Smoke & dust casting shadows.", des: "Humo y partículas proyectando sombra." },
  { key: "world_height_shadow_quality", cat: "rt", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "0", "1", "2", "3"], en: "World height-map shadows", es: "Sombras de altura del mundo", den: "Large-scale terrain shadow map (0–3).", des: "Mapa de sombras de terreno a gran escala (0–3)." },

  // LIGHTING, REFLECTIONS & VOLUMETRICS
  { key: "global_illumination_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Global illumination (GI)", es: "Iluminación Global (GI)", den: "Indirect bounce lighting quality.", des: "Calidad de iluminación indirecta." },
  { key: "lighting_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Lighting quality", es: "Calidad de iluminación", den: "Overall scene lighting complexity.", des: "Complejidad general de iluminación." },
  { key: "reflection_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Reflection quality", es: "Calidad de reflejos", den: "World & glossy surface reflections.", des: "Reflejos en autos, vidrios y pavimento." },
  { key: "mirror_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Mirror reflections", es: "Calidad de espejos", den: "Mirror reflection resolution & detail.", des: "Resolución y detalle en espejos." },
  { key: "ssro_sample_count", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "1", "2", "4", "8"], en: "Screen-space samples (SSRO)", es: "Muestras screen-space (SSRO)", den: "Reflection & ambient occlusion ray samples.", des: "Muestras de oclusión y reflejos en pantalla." },
  { key: "volumetrics_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Volumetrics (fog & shafts)", es: "Volumetría (niebla y rayos)", den: "Fog density and light shafts quality.", des: "Calidad de niebla volumétrica y rayos de luz." },
  { key: "volumetrics_lighting_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Volumetric lighting", es: "Iluminación volumétrica", den: "Light scattering inside volumetric fog.", des: "Dispersión de luz dentro de la niebla." },
  { key: "volumetrics_raymarch_resolution_unclamped", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "Volumetric full resolution", es: "Volumetría a resolución completa", den: "Unclamped volumetric ray-marching.", des: "Ray-marching volumétrico sin recorte de resolución." },
  { key: "timecycle_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Time-of-day atmosphere", es: "Calidad ciclo horario", den: "Sky and time-of-day atmosphere quality.", des: "Calidad de atmósfera y ciclo día/noche." },
  { key: "alpha_transmission", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Thin-surface light transmission", es: "Transmisión de luz (hojas/tela)", den: "Backlit leaves and translucent fabric.", des: "Luz atravesando hojas y telas finas." },
  { key: "subsurface_scatter_quality", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Subsurface scattering (SSS)", es: "Subsurface Scattering (Piel)", den: "Skin and organic material light diffusion.", des: "Difusión realista de luz en piel." },
  { key: "lens_flares_screen_res_div_exponent", cat: "lighting", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "0", "1", "2", "3", "4"], en: "Lens flare resolution shift", es: "División de resolución Lens Flares", den: "Power-of-two downscale for lens flares (0 = full).", des: "Reducción de resolución en destellos (0 = completa)." },

  // WATER, FOLIAGE & GEOMETRY
  { key: "water_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Water quality", es: "Calidad del agua", den: "General water rendering quality.", des: "Calidad general de renderizado del agua." },
  { key: "water_lighting_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Water lighting", es: "Iluminación del agua", den: "Refraction and underwater light scattering.", des: "Refracción e iluminación submarina." },
  { key: "water_simulation_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Water physics simulation", es: "Simulación física del agua", den: "Interactive ripples, wakes and splashes.", des: "Ondas interactivas, estelas y salpicaduras." },
  { key: "water_surface_wave_sim_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Ocean wave simulation", es: "Simulación de oleaje", den: "Surface ocean wave detail.", des: "Detalle del oleaje en superficie." },
  { key: "water_tessellation_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Water tessellation", es: "Teselación del agua", den: "Geometric subdivision of water waves.", des: "Subdivisión geométrica de las olas." },
  { key: "water_reflection_ssr", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "Water screen-space reflections", es: "Reflejos SSR en el agua", den: "Screen-space reflections over ocean & pools.", des: "Reflejos screen-space sobre mar y piscinas." },
  { key: "water_reflection_res_x", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "256", "512", "1024", "2048"], en: "Water reflection width", es: "Ancho reflejo del agua", den: "Horizontal resolution of water reflection map.", des: "Resolución horizontal del mapa de reflejos del agua." },
  { key: "water_reflection_res_y", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "128", "256", "512", "1024"], en: "Water reflection height", es: "Alto reflejo del agua", den: "Vertical resolution of water reflection map.", des: "Resolución vertical del mapa de reflejos del agua." },
  { key: "tessellation", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Geometry tessellation", es: "Teselación de geometría", den: "Extra surface geometric detail.", des: "Detalle geométrico adicional en superficies." },
  { key: "pom_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Parallax occlusion (POM)", es: "Parallax Occlusion (POM)", den: "3D surface depth relief on roads & walls.", des: "Relieve 3D en muros, ladrillos y asfalto." },
  { key: "deepsurface_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Deformable surfaces (sand/mud)", es: "Superficies deformables (arena/barro)", den: "Footprints and tire tracks in sand & mud.", des: "Huellas y marcas en arena y barro." },
  { key: "tree_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Tree & palm quality", es: "Calidad de árboles y palmeras", den: "Foliage detail for trees and palms.", des: "Detalle de follaje en árboles y palmeras." },
  { key: "tree_tessellation_enabled", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ONOFF, en: "Tree tessellation", es: "Teselación de árboles", den: "Smooth curved trunks and branches.", des: "Troncos y ramas con mayor geometría." },
  { key: "particle_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Particle quality", es: "Calidad de partículas", den: "Explosions, smoke, rain and sparks.", des: "Explosiones, humo, lluvia y chispas." },
  { key: "decal_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Decal quality", es: "Calidad de calcomanías (Decals)", den: "Bullet holes, tire marks and graffiti.", des: "Impactos de bala, marcas de goma y grafitis." },
  { key: "fur_display_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Fur quality", es: "Calidad de pelaje", den: "Animal and clothing fur rendering.", des: "Renderizado de pelaje en animales y ropa." },
  { key: "hair_gpu_memory_budget", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Hair VRAM budget", es: "Presupuesto VRAM de cabello", den: "GPU memory allocated to strand hair.", des: "Memoria GPU asignada a cabello por mechones." },
  { key: "hair_simulation_quality", cat: "water", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Hair physics simulation", es: "Simulación física de cabello", den: "Strand hair physics & movement detail.", des: "Física y movimiento de cabello." },

  // TEXTURES & ENGINE
  { key: "texture_quality", cat: "engine", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Texture quality", es: "Calidad de texturas", den: "Base title texture quality flag.", des: "Nivel base de calidad de texturas." },
  { key: "texture_streaming_quality", cat: "engine", live: true, ports: ["vodka", "gimzzy", "cnf"], values: Q4, en: "Texture streaming quality", es: "Calidad streaming texturas", den: "Streaming priority and cache fidelity.", des: "Prioridad y fidelidad de carga de texturas." },
  { key: "anisotropic_filtering", cat: "engine", live: true, ports: ["vodka", "gimzzy", "cnf"], values: ["default", "1", "2", "4", "8", "16"], en: "Anisotropic filtering", es: "Filtrado anisotrópico", den: "Texture sharpness at oblique angles.", des: "Nitidez de texturas en ángulos inclinados." },
  { key: "nvapi_cvv", cat: "engine", live: false, ports: ["vodka", "cnf"], values: ONOFF, en: "NVIDIA NVAPI CVV", es: "NVIDIA NVAPI CVV", den: "Driver-side virtual memory hint for NVIDIA cards.", des: "Optimización de memoria virtual para tarjetas NVIDIA." },
  { key: "keep_graphics_pipelines", cat: "engine", live: false, ports: ["vodka"], values: ["default", "off", "base", "all"], en: "Keep graphics pipelines in RAM", es: "Mantener pipelines en RAM", den: "Retains compiled pipelines in memory (uses more RAM).", des: "Retiene pipelines compilados en RAM para reducir tirones." },
];

export interface KmBindingItem {
  key: string;
  cat: "move" | "combat" | "veh" | "dpad" | "sys";
  pad: string;
  shortEs: string;
  shortEn: string;
  es: string;
  en: string;
  vodkaOnly?: boolean;
}

export const KM_BINDINGS_SCHEMA: KmBindingItem[] = [
  { key: "MoveUp", cat: "move", pad: "LS↑", shortEs: "Adelante", shortEn: "Forward", es: "Mover adelante", en: "Move forward" },
  { key: "MoveDown", cat: "move", pad: "LS↓", shortEs: "Atrás", shortEn: "Back", es: "Mover atrás", en: "Move back" },
  { key: "MoveLeft", cat: "move", pad: "LS←", shortEs: "Izq", shortEn: "Left", es: "Mover izquierda", en: "Move left" },
  { key: "MoveRight", cat: "move", pad: "LS→", shortEs: "Der", shortEn: "Right", es: "Mover derecha", en: "Move right" },
  { key: "Sprint", cat: "move", pad: "AUTO", shortEs: "Auto-Sprint", shortEn: "Auto-Sprint", es: "Tecla Auto-Sprint", en: "Auto-Sprint key", vodkaOnly: true },
  { key: "RT", cat: "combat", pad: "RT", shortEs: "Disparar", shortEn: "Shoot", es: "Disparar / Acelerar", en: "Shoot / Accelerate" },
  { key: "LT", cat: "combat", pad: "LT", shortEs: "Apuntar", shortEn: "Aim", es: "Apuntar / Frenar", en: "Aim / Brake" },
  { key: "A", cat: "combat", pad: "A", shortEs: "Correr/OK", shortEn: "Run/OK", es: "Correr / Confirmar (A)", en: "Sprint / Confirm (A)" },
  { key: "B", cat: "combat", pad: "B", shortEs: "Recargar", shortEn: "Reload", es: "Recargar / Cancelar (B)", en: "Reload / Cancel (B)" },
  { key: "X", cat: "combat", pad: "X", shortEs: "Saltar", shortEn: "Jump", es: "Saltar / Cuerpo a cuerpo (X)", en: "Jump / Melee (X)" },
  { key: "Y", cat: "combat", pad: "Y", shortEs: "Entrar", shortEn: "Enter", es: "Entrar vehículo / Interactuar (Y)", en: "Enter Vehicle / Interact (Y)" },
  { key: "LB", cat: "combat", pad: "LB", shortEs: "Armas", shortEn: "Weapons", es: "Rueda de armas (LB)", en: "Weapon Wheel (LB)" },
  { key: "RB", cat: "combat", pad: "RB", shortEs: "Cubrirse", shortEn: "Cover", es: "Cubrirse / Freno de mano (RB)", en: "Cover / Handbrake (RB)" },
  { key: "L3", cat: "combat", pad: "L3", shortEs: "Agachar", shortEn: "Crouch", es: "Agacharse / Sigilo / Bocina (L3)", en: "Crouch / Stealth / Horn (L3)" },
  { key: "R3", cat: "combat", pad: "R3", shortEs: "Mirar atrás", shortEn: "Look Back", es: "Mirar atrás / Zoom (R3)", en: "Look Back / Zoom (R3)" },
  { key: "VehicleBrake", cat: "veh", pad: "BRAKE", shortEs: "Freno mano", shortEn: "Handbrake", es: "Freno de mano / Salto bote", en: "Handbrake / Boat Jump", vodkaOnly: true },
  { key: "VehicleHorn", cat: "veh", pad: "HORN", shortEs: "Bocina", shortEn: "Horn", es: "Bocina de vehículo", en: "Vehicle Horn", vodkaOnly: true },
  { key: "VehicleYawLeft", cat: "veh", pad: "YAW←", shortEs: "Timón Izq", shortEn: "Yaw Left", es: "Timón avión izquierda", en: "Aircraft Yaw Left", vodkaOnly: true },
  { key: "VehicleYawRight", cat: "veh", pad: "YAW→", shortEs: "Timón Der", shortEn: "Yaw Right", es: "Timón avión derecha", en: "Aircraft Yaw Right", vodkaOnly: true },
  { key: "VehiclePitchUp", cat: "veh", pad: "PITCH↑", shortEs: "Nariz Arriba", shortEn: "Pitch Up", es: "Cabeceo avión arriba", en: "Aircraft Pitch Up", vodkaOnly: true },
  { key: "VehiclePitchDown", cat: "veh", pad: "PITCH↓", shortEs: "Nariz Abajo", shortEn: "Pitch Down", es: "Cabeceo avión abajo", en: "Aircraft Pitch Down", vodkaOnly: true },
  { key: "DpadUp", cat: "dpad", pad: "D↑", shortEs: "Teléfono", shortEn: "Phone", es: "D-Pad Arriba (Teléfono)", en: "D-Pad Up (Phone)" },
  { key: "DpadDown", cat: "dpad", pad: "D↓", shortEs: "Personaje", shortEn: "Character", es: "D-Pad Abajo (Personaje/HUD)", en: "D-Pad Down (Character/HUD)" },
  { key: "DpadLeft", cat: "dpad", pad: "D←", shortEs: "D-Pad Izq", shortEn: "D-Pad Left", es: "D-Pad Izquierda", en: "D-Pad Left" },
  { key: "DpadRight", cat: "dpad", pad: "D→", shortEs: "Luces/Acc", shortEn: "Lights/Act", es: "D-Pad Derecha (Luces/Acción)", en: "D-Pad Right (Lights/Action)" },
  { key: "RightStickMouse", cat: "dpad", pad: "RS", shortEs: "R-Stick", shortEn: "R-Stick", es: "Modificador Stick Derecho", en: "Right-Stick Mouse Modifier", vodkaOnly: true },
  { key: "Start", cat: "sys", pad: "MENU", shortEs: "Pausa", shortEn: "Pause", es: "Menú Pausa (Start)", en: "Pause Menu (Start)" },
  { key: "Back", cat: "sys", pad: "VIEW", shortEs: "Cámara", shortEn: "Camera", es: "Cambiar cámara (View/Back)", en: "Change Camera (View/Back)" },
  { key: "Map", cat: "sys", pad: "MAP", shortEs: "Mapa", shortEn: "Map", es: "Mapa rápido", en: "Quick Map", vodkaOnly: true },
];

export const KM_CONTROLS_SCHEMA: KmBindingItem[] = [
  { key: "move_up", cat: "move", pad: "LS↑", shortEs: "Adelante", shortEn: "Forward", es: "Mover adelante", en: "Move forward" },
  { key: "move_down", cat: "move", pad: "LS↓", shortEs: "Atrás", shortEn: "Back", es: "Mover atrás", en: "Move back" },
  { key: "move_left", cat: "move", pad: "LS←", shortEs: "Izq", shortEn: "Left", es: "Mover izquierda", en: "Move left" },
  { key: "move_right", cat: "move", pad: "LS→", shortEs: "Der", shortEn: "Right", es: "Mover derecha", en: "Move right" },
  { key: "shoot", cat: "combat", pad: "RT", shortEs: "Disparar", shortEn: "Shoot", es: "Disparar / Acelerar", en: "Shoot / Accelerate" },
  { key: "aim", cat: "combat", pad: "LT", shortEs: "Apuntar", shortEn: "Aim", es: "Apuntar / Frenar", en: "Aim / Brake" },
  { key: "sprint", cat: "combat", pad: "A", shortEs: "Correr", shortEn: "Sprint", es: "Correr / Confirmar (A)", en: "Sprint / Confirm (A)" },
  { key: "reload", cat: "combat", pad: "B", shortEs: "Recargar", shortEn: "Reload", es: "Recargar / Cancelar (B)", en: "Reload / Cancel (B)" },
  { key: "jump", cat: "combat", pad: "X", shortEs: "Saltar", shortEn: "Jump", es: "Saltar / Cuerpo a cuerpo (X)", en: "Jump / Melee (X)" },
  { key: "enter_vehicle", cat: "combat", pad: "Y", shortEs: "Entrar", shortEn: "Enter", es: "Entrar vehículo / Interactuar (Y)", en: "Enter Vehicle / Interact (Y)" },
  { key: "weapon_wheel", cat: "combat", pad: "LB", shortEs: "Armas", shortEn: "Weapons", es: "Rueda de armas (LB)", en: "Weapon Wheel (LB)" },
  { key: "cover", cat: "combat", pad: "RB", shortEs: "Cubrirse", shortEn: "Cover", es: "Cubrirse (RB)", en: "Cover (RB)" },
  { key: "crouch", cat: "combat", pad: "L3", shortEs: "Agachar", shortEn: "Crouch", es: "Agacharse / Sigilo (L3)", en: "Crouch / Stealth (L3)" },
  { key: "look_back", cat: "combat", pad: "R3", shortEs: "Atrás", shortEn: "Look Back", es: "Mirar atrás (R3)", en: "Look Back (R3)" },
  { key: "handbrake", cat: "veh", pad: "RB", shortEs: "Freno mano", shortEn: "Handbrake", es: "Freno de mano", en: "Handbrake" },
  { key: "horn", cat: "veh", pad: "L3", shortEs: "Bocina", shortEn: "Horn", es: "Bocina de vehículo", en: "Vehicle Horn" },
  { key: "dpad_up", cat: "dpad", pad: "D↑", shortEs: "Teléfono", shortEn: "Phone", es: "D-Pad Arriba (Teléfono)", en: "D-Pad Up (Phone)" },
  { key: "dpad_down", cat: "dpad", pad: "D↓", shortEs: "Personaje", shortEn: "Character", es: "D-Pad Abajo", en: "D-Pad Down" },
  { key: "dpad_left", cat: "dpad", pad: "D←", shortEs: "D-Pad Izq", shortEn: "D-Pad Left", es: "D-Pad Izquierda", en: "D-Pad Left" },
  { key: "dpad_right", cat: "dpad", pad: "D→", shortEs: "Luces/Acc", shortEn: "Lights/Act", es: "D-Pad Derecha", en: "D-Pad Right" },
  { key: "menu", cat: "sys", pad: "MENU", shortEs: "Pausa", shortEn: "Pause", es: "Menú Pausa", en: "Pause Menu" },
  { key: "camera", cat: "sys", pad: "VIEW", shortEs: "Cámara", shortEn: "Camera", es: "Cambiar cámara", en: "Change Camera" },
];

export interface KbKeyDef {
  tok: string;
  label: string;
  w?: number;
}

export const KB_ROWS: KbKeyDef[][] = [
  [
    { tok: "Esc", label: "ESC" },
    { tok: "1", label: "1" }, { tok: "2", label: "2" }, { tok: "3", label: "3" },
    { tok: "4", label: "4" }, { tok: "5", label: "5" }, { tok: "6", label: "6" },
    { tok: "7", label: "7" }, { tok: "8", label: "8" }, { tok: "9", label: "9" },
    { tok: "0", label: "0" }, { tok: "Backspace", label: "BKSP", w: 1.8 },
  ],
  [
    { tok: "Tab", label: "TAB", w: 1.4 },
    { tok: "Q", label: "Q" }, { tok: "W", label: "W" }, { tok: "E", label: "E" },
    { tok: "R", label: "R" }, { tok: "T", label: "T" }, { tok: "Y", label: "Y" },
    { tok: "U", label: "U" }, { tok: "I", label: "I" }, { tok: "O", label: "O" },
    { tok: "P", label: "P" },
  ],
  [
    { tok: "CapsLock", label: "CAPS", w: 1.7 },
    { tok: "A", label: "A" }, { tok: "S", label: "S" }, { tok: "D", label: "D" },
    { tok: "F", label: "F" }, { tok: "G", label: "G" }, { tok: "H", label: "H" },
    { tok: "J", label: "J" }, { tok: "K", label: "K" }, { tok: "L", label: "L" },
    { tok: "Enter", label: "ENTER", w: 1.8 },
  ],
  [
    { tok: "Shift", label: "SHIFT", w: 2.1 },
    { tok: "Z", label: "Z" }, { tok: "X", label: "X" }, { tok: "C", label: "C" },
    { tok: "V", label: "V" }, { tok: "B", label: "B" }, { tok: "N", label: "N" },
    { tok: "M", label: "M" },
    { tok: "Up", label: "↑" },
  ],
  [
    { tok: "Ctrl", label: "CTRL", w: 1.5 },
    { tok: "Alt", label: "ALT", w: 1.4 },
    { tok: "Space", label: "SPACE", w: 4.8 },
    { tok: "Left", label: "←" },
    { tok: "Down", label: "↓" },
    { tok: "Right", label: "→" },
  ],
];

export function normalizeKeyToken(raw: string): string {
  if (!raw) return "";
  const t = raw.trim();
  const low = t.toLowerCase();
  const map: Record<string, string> = {
    lshift: "Shift", rshift: "Shift", shift: "Shift",
    lctrl: "Ctrl", rctrl: "Ctrl", ctrl: "Ctrl", control: "Ctrl",
    lalt: "Alt", ralt: "Alt", alt: "Alt",
    space: "Space", " ": "Space",
    tab: "Tab", enter: "Enter", return: "Enter",
    backspace: "Backspace", capslock: "CapsLock",
    escape: "Esc", esc: "Esc",
    up: "Up", arrowup: "Up", down: "Down", arrowdown: "Down",
    left: "Left", arrowleft: "Left", right: "Right", arrowright: "Right",
    mouse1: "Mouse1", lmb: "Mouse1", mouseleft: "Mouse1",
    mouse2: "Mouse2", rmb: "Mouse2", mouseright: "Mouse2",
    mouse3: "Mouse3", mmb: "Mouse3", mousemiddle: "Mouse3",
    mouse4: "Mouse4", xbutton1: "Mouse4", mousex1: "Mouse4",
    mouse5: "Mouse5", xbutton2: "Mouse5", mousex2: "Mouse5",
  };
  if (map[low]) return map[low];
  if (t.length === 1) return t.toUpperCase();
  return t;
}

export function parseBindSlots(raw: string | undefined): [string, string] {
  if (!raw) return ["", ""];
  const parts = raw
    .split(/[+,]/)
    .map((p) => normalizeKeyToken(p))
    .filter(Boolean);
  return [parts[0] || "", parts[1] || ""];
}

export function formatBindSlots(slots: [string, string], format: "bindings" | "controls"): string {
  const clean = slots.filter(Boolean);
  if (!clean.length) return "";
  return format === "controls" ? clean.join(",") : clean.join(" + ");
}

export function keyEventToIniToken(e: KeyboardEvent): string {
  if (e.code === "Space") return "Space";
  if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.key === "Shift") return "Shift";
  if (e.code === "ControlLeft" || e.code === "ControlRight" || e.key === "Control") return "Ctrl";
  if (e.code === "AltLeft" || e.code === "AltRight" || e.key === "Alt") return "Alt";
  if (e.code === "Tab") return "Tab";
  if (e.code === "CapsLock") return "CapsLock";
  if (e.code === "Enter" || e.code === "NumpadEnter") return "Enter";
  if (e.code === "Backspace") return "Backspace";
  if (e.code === "ArrowUp") return "Up";
  if (e.code === "ArrowDown") return "Down";
  if (e.code === "ArrowLeft") return "Left";
  if (e.code === "ArrowRight") return "Right";
  if (e.code.startsWith("Key") && e.code.length === 4) return e.code[3];
  if (e.code.startsWith("Digit") && e.code.length === 6) return e.code[5];
  if (/^F([1-9]|1[0-2])$/.test(e.code)) return e.code;
  return normalizeKeyToken(e.key);
}
