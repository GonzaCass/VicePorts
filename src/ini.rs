use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

pub fn settings_ini_path(data_dir: &str) -> PathBuf {
    Path::new(data_dir).join("7952987A").join("settings.ini")
}

/// Read all key = value pairs from <Data>\7952987A\settings.ini.
/// Section headers ([picture], [untested], [layer]) and comments (;, #) are ignored when building the map.
pub fn read_settings_ini(data_dir: &str) -> BTreeMap<String, String> {
    let mut map = BTreeMap::new();
    if data_dir.is_empty() {
        return map;
    }
    let path = settings_ini_path(data_dir);
    let Ok(raw) = fs::read_to_string(&path) else {
        return map;
    };
    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty()
            || trimmed.starts_with(';')
            || trimmed.starts_with('#')
            || (trimmed.starts_with('[') && trimmed.ends_with(']'))
        {
            continue;
        }
        if let Some((k, v)) = trimmed.split_once('=') {
            let key = k.trim().to_ascii_lowercase();
            // Strip inline comments only if preceded by space and `;` or `#`
            let val = v.split(';').next().unwrap_or(v).trim().to_string();
            if !key.is_empty() && !val.is_empty() {
                map.insert(key, val);
            }
        }
    }
    map
}

fn section_for_key(key: &str) -> &'static str {
    match key {
        "language"
        | "resolution"
        | "frame_rate"
        | "hdr"
        | "upscaler"
        | "upscaler_mode"
        | "upscaler_sharpening"
        | "upscaler_sharpener"
        | "ray_reconstruction"
        | "hud_placement"
        | "hud_scale"
        | "exposure"
        | "frame_generation"
        | "frame_generator"
        | "reflex"
        | "frame_warp"
        | "texture_detail"
        | "nvapi_cvv"
        | "first_person"
        | "first_person_fov"
        | "depth_of_field"
        | "vignette"
        | "aim_vignette"
        | "dark_edges"
        | "heat_haze"
        | "draw_scale"
        | "crowd_density"
        | "traffic_density"
        | "scaling_mode"
        | "taa"
        | "motion_blur"
        | "motion_blur_limit"
        | "motion_blur_scale"
        | "gamma"
        | "sync_interval"
        | "panel_scale" => "picture",
        "pipeline_cache_dir" | "keep_graphics_pipelines" => "layer",
        _ => "untested",
    }
}

/// Write updated settings into <Data>\7952987A\settings.ini while preserving existing comments,
/// formatting, unknown keys, and section layout (flat for VODKA/GIMZZY, sectioned if already sectioned).
pub fn write_settings_ini(
    data_dir: &str,
    updates: &BTreeMap<String, String>,
) -> Result<(), String> {
    if data_dir.is_empty() {
        return Err("Data directory is not configured for this port.".to_string());
    }
    let path = settings_ini_path(data_dir);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create settings.ini directory: {}", e))?;
    }

    let existing = fs::read_to_string(&path).unwrap_or_default();
    let has_sections = existing
        .lines()
        .any(|l| {
            let t = l.trim();
            t.starts_with('[') && t.ends_with(']')
        });

    let mut remaining: BTreeMap<String, String> = updates
        .iter()
        .map(|(k, v)| (k.trim().to_ascii_lowercase(), v.trim().to_string()))
        .collect();

    let mut out_lines: Vec<String> = Vec::new();
    for line in existing.lines() {
        let trimmed = line.trim();
        if !trimmed.is_empty()
            && !trimmed.starts_with(';')
            && !trimmed.starts_with('#')
            && !(trimmed.starts_with('[') && trimmed.ends_with(']'))
        {
            if let Some((k, _)) = trimmed.split_once('=') {
                let key = k.trim().to_ascii_lowercase();
                if let Some(new_val) = remaining.remove(&key) {
                    if new_val.is_empty() {
                        out_lines.push(format!("{} = default", key));
                    } else {
                        out_lines.push(format!("{} = {}", key, new_val));
                    }
                    continue;
                }
            }
        }
        out_lines.push(line.to_string());
    }

    // Insert remaining non-default keys
    let to_append: Vec<(String, String)> = remaining
        .into_iter()
        .filter(|(_, v)| !v.is_empty() && !v.eq_ignore_ascii_case("default"))
        .collect();

    if !to_append.is_empty() {
        if has_sections {
            for (k, v) in to_append {
                let target_sec = format!("[{}]", section_for_key(&k));
                // Find the end of target_sec (right before next '[' or EOF)
                let mut insert_idx = None;
                let mut in_target = false;
                for (i, line) in out_lines.iter().enumerate() {
                    let t = line.trim();
                    if t.eq_ignore_ascii_case(&target_sec) {
                        in_target = true;
                        insert_idx = Some(i + 1);
                    } else if in_target && t.starts_with('[') && t.ends_with(']') {
                        insert_idx = Some(i);
                        break;
                    } else if in_target && !t.is_empty() {
                        insert_idx = Some(i + 1);
                    }
                }
                if let Some(idx) = insert_idx {
                    out_lines.insert(idx, format!("{} = {}", k, v));
                } else {
                    out_lines.push(String::new());
                    out_lines.push(target_sec);
                    out_lines.push(format!("{} = {}", k, v));
                }
            }
        } else {
            for (k, v) in to_append {
                out_lines.push(format!("{} = {}", k, v));
            }
        }
    }

    let content = out_lines.join("\r\n");
    let tmp = path.with_extension("ini.tmp");
    fs::write(&tmp, content).map_err(|e| format!("Failed to write settings.ini: {}", e))?;
    fs::rename(&tmp, &path).or_else(|_| {
        fs::copy(&tmp, &path)?;
        let _ = fs::remove_file(&tmp);
        Ok::<(), std::io::Error>(())
    }).map_err(|e| format!("Failed to save settings.ini: {}", e))?;
    Ok(())
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuiltinPreset {
    pub id: String,
    pub name_en: String,
    pub name_es: String,
    pub desc_en: String,
    pub desc_es: String,
    pub badge: String,
    pub console: String,
    pub fps: String,
    pub upscaler: String,
    pub frames: String,
    pub ini: BTreeMap<String, String>,
}

pub fn builtin_presets() -> Vec<BuiltinPreset> {
    let mut presets = Vec::new();
    let is_nvidia = crate::errors::has_nvidia_driver();
    let pref_upscaler = if is_nvidia { "dlss" } else { "fsr" };
    let pref_fg = if is_nvidia { "dlss" } else { "fsr" };
    let pref_fg_label = if is_nvidia { "DLSS 2x" } else { "FSR 2x" };
    let pref_upsc_bal = if is_nvidia { "DLSS Balanced" } else { "FSR Balanced" };
    let pref_upsc_qual = if is_nvidia { "DLSS Quality" } else { "FSR Quality" };
    let pref_reflex = if is_nvidia { "on" } else { "off" };

    // 1. Original / Console Default
    presets.push(BuiltinPreset {
        id: "console_default".into(),
        name_en: "Console Default".into(),
        name_es: "Original de Consola".into(),
        desc_en: "Clean baseline. Leaves all F10 title settings at default.".into(),
        desc_es: "Base limpia. Deja todos los ajustes F10 del juego en default.".into(),
        badge: "VANILLA".into(),
        console: "Series S".into(),
        fps: "60".into(),
        upscaler: "Original".into(),
        frames: "Original".into(),
        ini: BTreeMap::new(),
    });

    // 2. Performance / Low VRAM (6-8 GB) — tuned to avoid shadow/GI flicker at 1080p/1440p
    let mut low = BTreeMap::new();
    for (k, v) in [
        ("upscaler", pref_upscaler),
        ("upscaler_mode", "balanced"),
        ("frame_generator", pref_fg),
        ("frame_generation", "2x"),
        ("reflex", pref_reflex),
        ("texture_detail", "1 level down"),
        ("motion_blur", "off"),
        ("depth_of_field", "off"),
        ("heat_haze", "off"),
        ("draw_scale", "75%"),
        ("crowd_density", "65%"),
        ("traffic_density", "65%"),
        ("bvh_quality", "low"),
        ("rt_directional_shadows", "low"),
        ("rt_local_shadows", "low"),
        ("rt_lod_light_shadows", "off"),
        ("rt_dynamic_shadows", "off"),
        ("directional_shadow_quality", "medium"),
        ("local_shadow_quality", "low"),
        ("shadow_soft_shadows", "default"),
        ("shadow_grass_shadows", "low"),
        ("shadow_long_shadows", "off"),
        ("shadow_particle_shadows", "off"),
        ("global_illumination_quality", "medium"),
        ("reflection_quality", "low"),
        ("volumetrics_quality", "low"),
        ("volumetrics_lighting_quality", "low"),
        ("water_quality", "low"),
        ("water_simulation_quality", "low"),
        ("grass_lod", "0.5"),
        ("tree_quality", "low"),
        ("tree_tessellation_enabled", "off"),
        ("particle_quality", "low"),
        ("tessellation", "low"),
    ] {
        low.insert(k.into(), v.into());
    }
    presets.push(BuiltinPreset {
        id: "performance_vram".into(),
        name_en: "Max Performance (8 GB VRAM)".into(),
        name_es: "Máximo Rendimiento (8 GB VRAM)".into(),
        desc_en: format!("Series S + {} + {} FG + trimmed VRAM with stable flicker-free shadows.", pref_upsc_bal, pref_fg_label),
        desc_es: format!("Series S + {} + FG {} + ahorro VRAM con sombras estables sin titileo.", pref_upsc_bal, pref_fg_label),
        badge: "FPS+".into(),
        console: "Series S".into(),
        fps: "60".into(),
        upscaler: pref_upsc_bal.into(),
        frames: pref_fg_label.into(),
        ini: low,
    });

    // 3. Balanced / Sweet Spot (Recommended)
    let mut bal = BTreeMap::new();
    for (k, v) in [
        ("upscaler", pref_upscaler),
        ("upscaler_mode", "balanced"),
        ("upscaler_sharpening", "0.3"),
        ("frame_generator", pref_fg),
        ("frame_generation", "2x"),
        ("reflex", pref_reflex),
        ("texture_detail", "full"),
        ("motion_blur", "off"),
        ("vignette", "off"),
        ("aim_vignette", "off"),
        ("draw_scale", "100%"),
        ("rt_directional_shadows", "medium"),
        ("rt_local_shadows", "medium"),
        ("directional_shadow_quality", "medium"),
        ("local_shadow_quality", "medium"),
        ("shadow_soft_shadows", "default"),
        ("global_illumination_quality", "medium"),
        ("reflection_quality", "medium"),
        ("volumetrics_quality", "medium"),
        ("water_quality", "medium"),
        ("grass_lod", "1"),
    ] {
        bal.insert(k.into(), v.into());
    }
    presets.push(BuiltinPreset {
        id: "balanced".into(),
        name_en: "Balanced Sweet Spot".into(),
        name_es: "Equilibrado (Recomendado)".into(),
        desc_en: format!("Series S + {} + {} FG + stable shadows & clean post-processing.", pref_upsc_bal, pref_fg_label),
        desc_es: format!("Series S + {} + FG {} + sombras estables y post-proceso limpio.", pref_upsc_bal, pref_fg_label),
        badge: "SWEET SPOT".into(),
        console: "Series S".into(),
        fps: "60".into(),
        upscaler: pref_upsc_bal.into(),
        frames: pref_fg_label.into(),
        ini: bal,
    });

    // 4. High Quality (12 GB+ VRAM)
    let mut high = BTreeMap::new();
    for (k, v) in [
        ("upscaler", pref_upscaler),
        ("upscaler_mode", "quality"),
        ("upscaler_sharpening", "0.2"),
        ("frame_generator", pref_fg),
        ("frame_generation", "2x"),
        ("reflex", pref_reflex),
        ("texture_detail", "full"),
        ("motion_blur", "off"),
        ("vignette", "off"),
        ("bvh_quality", "high"),
        ("rt_directional_shadows", "high"),
        ("rt_local_shadows", "high"),
        ("directional_shadow_quality", "high"),
        ("local_shadow_quality", "high"),
        ("shadow_soft_shadows", "default"),
        ("global_illumination_quality", "high"),
        ("lighting_quality", "high"),
        ("reflection_quality", "high"),
        ("volumetrics_quality", "high"),
        ("volumetrics_lighting_quality", "high"),
        ("water_quality", "high"),
        ("water_simulation_quality", "high"),
        ("water_reflection_ssr", "on"),
        ("tree_quality", "high"),
        ("tessellation", "high"),
        ("particle_quality", "high"),
        ("grass_lod", "1.5"),
    ] {
        high.insert(k.into(), v.into());
    }
    presets.push(BuiltinPreset {
        id: "high_quality".into(),
        name_en: "High Fidelity (12 GB+ VRAM)".into(),
        name_es: "Alta Fidelidad (12 GB+ VRAM)".into(),
        desc_en: format!("Series X + {} + {} FG + High shadows, GI & water.", pref_upsc_qual, pref_fg_label),
        desc_es: format!("Series X + {} + FG {} + Sombras, GI y agua en Alto.", pref_upsc_qual, pref_fg_label),
        badge: "HIGH".into(),
        console: "Series X".into(),
        fps: "60".into(),
        upscaler: pref_upsc_qual.into(),
        frames: pref_fg_label.into(),
        ini: high,
    });

    // 5. Ultra Showcase (16 GB+ VRAM) — avoids shadow-flicker triggers (RR & soft-shadow overrides left default)
    let mut ultra = BTreeMap::new();
    for (k, v) in [
        ("upscaler", pref_upscaler),
        ("upscaler_mode", "quality"),
        ("upscaler_sharpening", "0.2"),
        ("ray_reconstruction", "off"),
        ("frame_generator", pref_fg),
        ("frame_generation", "2x"),
        ("reflex", if is_nvidia { "boost" } else { "off" }),
        ("texture_detail", "full"),
        ("motion_blur", "off"),
        ("bvh_quality", "ultra"),
        ("rt_directional_shadows", "ultra"),
        ("rt_local_shadows", "ultra"),
        ("directional_shadow_quality", "ultra"),
        ("local_shadow_quality", "ultra"),
        ("shadow_soft_shadows", "default"),
        ("shadow_grass_shadows", "ultra"),
        ("shadow_long_shadows", "on"),
        ("shadow_particle_shadows", "on"),
        ("global_illumination_quality", "ultra"),
        ("lighting_quality", "ultra"),
        ("reflection_quality", "ultra"),
        ("mirror_quality", "ultra"),
        ("ssro_sample_count", "8"),
        ("volumetrics_quality", "ultra"),
        ("volumetrics_lighting_quality", "ultra"),
        ("volumetrics_raymarch_resolution_unclamped", "on"),
        ("water_quality", "ultra"),
        ("water_lighting_quality", "ultra"),
        ("water_simulation_quality", "ultra"),
        ("water_surface_wave_sim_quality", "ultra"),
        ("water_tessellation_quality", "ultra"),
        ("water_reflection_ssr", "on"),
        ("water_reflection_res_x", "2048"),
        ("water_reflection_res_y", "1024"),
        ("tree_quality", "ultra"),
        ("tree_tessellation_enabled", "on"),
        ("tessellation", "ultra"),
        ("pom_quality", "ultra"),
        ("deepsurface_quality", "ultra"),
        ("particle_quality", "ultra"),
        ("decal_quality", "ultra"),
        ("fur_display_quality", "ultra"),
        ("hair_gpu_memory_budget", "ultra"),
        ("hair_simulation_quality", "ultra"),
        ("subsurface_scatter_quality", "ultra"),
        ("alpha_transmission", "ultra"),
        ("timecycle_quality", "ultra"),
        ("grass_lod", "2"),
    ] {
        ultra.insert(k.into(), v.into());
    }
    presets.push(BuiltinPreset {
        id: "ultra_showcase".into(),
        name_en: "Ultra Showcase (16 GB+ VRAM)".into(),
        name_es: "Ultra Showcase (16 GB+ VRAM)".into(),
        desc_en: format!("Series X + {} + {} FG + Ultra visuals with stable shadows.", pref_upsc_qual, pref_fg_label),
        desc_es: format!("Series X + {} + FG {} + Todo en Ultra con sombras estables.", pref_upsc_qual, pref_fg_label),
        badge: "ULTRA".into(),
        console: "Series X".into(),
        fps: "60".into(),
        upscaler: pref_upsc_qual.into(),
        frames: pref_fg_label.into(),
        ini: ultra,
    });

    // 6. Crisp / Clean Picture (No screen blur/vignette/haze)
    let mut clean = BTreeMap::new();
    for (k, v) in [
        ("upscaler", pref_upscaler),
        ("upscaler_mode", "quality"),
        ("upscaler_sharpening", "0.4"),
        ("reflex", if is_nvidia { "boost" } else { "off" }),
        ("motion_blur", "off"),
        ("depth_of_field", "off"),
        ("vignette", "off"),
        ("aim_vignette", "off"),
        ("dark_edges", "off"),
        ("heat_haze", "off"),
    ] {
        clean.insert(k.into(), v.into());
    }
    presets.push(BuiltinPreset {
        id: "clean_crisp".into(),
        name_en: "Crisp & Clean (No Post-FX)".into(),
        name_es: "Imagen Nítida (Sin Post-FX)".into(),
        desc_en: "Removes Motion Blur, Depth of Field, Vignettes, Dark Edges & Heat Haze.".into(),
        desc_es: "Desactiva Motion Blur, DoF, Viñetas, Bordes Oscuros y Calima.".into(),
        badge: "CLEAN".into(),
        console: "Series S".into(),
        fps: "60".into(),
        upscaler: pref_upsc_qual.into(),
        frames: "Apagado".into(),
        ini: clean,
    });

    presets
}
