use crate::config::get_port_exe;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ControlsPayload {
    pub port_id: String,
    pub format: String, // "bindings" (vodka/gimzzy) | "controls" (darner/dagorhir/cnf)
    pub file_path: String,
    pub exists: bool,
    pub values: BTreeMap<String, String>,
}

pub fn controls_format(port_id: &str) -> &'static str {
    match port_id {
        "vodka" | "gimzzy" => "bindings",
        _ => "controls",
    }
}

pub fn controls_file_path(port_id: &str, port_root: &str, data_dir: &str) -> PathBuf {
    match port_id {
        "vodka" => {
            if !port_root.is_empty() {
                Path::new(port_root).join("bindings.ini")
            } else {
                Path::new(data_dir).join("7952987A").join("bindings.ini")
            }
        }
        "gimzzy" => {
            if !port_root.is_empty() {
                let exe = get_port_exe(port_id, port_root);
                let bin = exe.parent().unwrap_or_else(|| Path::new(port_root));
                bin.join("bindings.ini")
            } else {
                Path::new(data_dir).join("7952987A").join("bindings.ini")
            }
        }
        _ => {
            // Darner / Dagorhir / CNF: prefer Data\7952987A\controls.ini (survives port updates!)
            if !data_dir.is_empty() {
                let data_ini = Path::new(data_dir).join("7952987A").join("controls.ini");
                if data_ini.is_file() || port_root.is_empty() {
                    return data_ini;
                }
                let root_ini = Path::new(port_root).join("controls.ini");
                if root_ini.is_file() {
                    return root_ini;
                }
                data_ini
            } else if !port_root.is_empty() {
                Path::new(port_root).join("controls.ini")
            } else {
                PathBuf::from("controls.ini")
            }
        }
    }
}

pub fn default_bindings_map(port_id: &str) -> BTreeMap<String, String> {
    let mut m = BTreeMap::new();
    if controls_format(port_id) == "bindings" {
        let pairs: &[(&str, &str)] = if port_id == "vodka" {
            &[
                ("Sensitivity", "0.135"),
                ("NativeAim", "1"),
                ("AimSensitivity", "0.0015"),
                ("InvertY", "0"),
                ("MenuMouse", "1"),
                ("Prompts", "auto"),
                ("KeyboardDriving", "1"),
                ("VehicleAutoCenter", "auto"),
                ("NativeActions", "1"),
                ("WheelWeaponSwitch", "1"),
                ("Headlights", "H"),
                ("QuickThrow", "G"),
                ("SwitchShoulder", "X"),
                ("Dive", "Ctrl"),
                ("VehicleAim", "Mouse2"),
                ("Horn", "N"),
                ("Handbrake", "Space"),
                ("AircraftYawLeft", "Q"),
                ("AircraftYawRight", "E"),
                ("AircraftPitchForward", "Shift"),
                ("AircraftPitchBack", "Ctrl"),
                ("AircraftGear", "G"),
                ("Focus", "CapsLock, Mouse4"),
                ("RightStickMouse", "Alt"),
                ("MoveUp", "W"),
                ("MoveDown", "S"),
                ("MoveLeft", "A"),
                ("MoveRight", "D"),
                ("Sprint", "none"),
                ("SprintMode", "tap"),
                ("RT", "Mouse1"),
                ("LT", "Mouse2"),
                ("A", "Shift, Enter"),
                ("B", "R, Backspace"),
                ("X", "Space, X"),
                ("Y", "F"),
                ("LB", "Tab"),
                ("RB", "Q, Mouse5"),
                ("LS", "Ctrl"),
                ("RS", "C, Mouse3"),
                ("Menu", "Esc"),
                ("View", "V"),
                ("DpadUp", "Up"),
                ("DpadDown", "Down"),
                ("DpadLeft", "Left"),
                ("DpadRight", "E, Right"),
                ("LookUp", "I"),
                ("LookDown", "K"),
                ("LookLeft", "J"),
                ("LookRight", "L"),
            ]
        } else {
            // GIMZZY defaults
            &[
                ("Sensitivity", "0.045"),
                ("NativeAim", "1"),
                ("InvertY", "0"),
                ("MenuMouse", "0"),
                ("MoveUp", "W"),
                ("MoveLeft", "A"),
                ("MoveDown", "S"),
                ("MoveRight", "D"),
                ("LookUp", "I"),
                ("LookDown", "K"),
                ("LookLeft", "J"),
                ("LookRight", "L"),
                ("RT", "Mouse1"),
                ("LT", "Mouse2"),
                ("A", "Shift, Enter"),
                ("B", "R, Backspace"),
                ("X", "Space"),
                ("Y", "F, E"),
                ("LB", "Tab"),
                ("RB", "Q"),
                ("LS", "Ctrl"),
                ("RS", "Mouse3"),
                ("Menu", "Esc"),
                ("View", "V"),
                ("DpadUp", "Up"),
                ("DpadDown", "Down"),
                ("DpadLeft", "Left"),
                ("DpadRight", "Right"),
            ]
        };
        for (k, v) in pairs {
            m.insert((*k).to_string(), (*v).to_string());
        }
    } else {
        // controls.ini (Darner / Dagorhir / CNF) — Classic PC defaults
        let pairs: &[(&str, &str)] = &[
            ("profile", "classic"),
            ("sensitivity", "1.0"),
            ("ads_sensitivity", "1.0"),
            ("invert_y", "0"),
            ("wheel_invert", "0"),
            ("vehicle_auto_center", "1"),
            ("keyboard_driving", "1"),
            ("lmb_melee", "0"),
            ("flight_mouse", "0"),
            ("move_up", "W"),
            ("move_down", "S"),
            ("move_left", "A"),
            ("move_right", "D"),
            ("walk", "G"),
            ("sprint", "SHIFT"),
            ("jump", "SPACE"),
            ("reload", "R"),
            ("enter_vehicle", "F"),
            ("interact", "E"),
            ("weapon_wheel", "TAB"),
            ("cover", "Q"),
            ("crouch", "CTRL"),
            ("look_behind", "C"),
            ("focus", "CAPSLOCK"),
            ("confirm", "ENTER"),
            ("cancel", "BACKSPACE"),
            ("view", "V"),
            ("menu", "ESC"),
            ("pause", "P"),
            ("map", "M"),
            ("right_stick_mouse", "ALT"),
            ("handbrake", "SPACE"),
            ("horn", "N"),
            ("headlights", "H"),
            ("radio_wheel", "Q"),
            ("aim_key", "Z"),
            ("shoot_key", "X"),
            ("dpad_up", "UP"),
            ("dpad_down", "DOWN"),
            ("dpad_left", "LEFT"),
            ("dpad_right", "RIGHT"),
            ("left_stick_drag", "MOUSE4"),
            ("right_stick_drag", "MOUSE5"),
        ];
        for (k, v) in pairs {
            m.insert((*k).to_string(), (*v).to_string());
        }
    }
    m
}

pub fn read_controls(port_id: &str, port_root: &str, data_dir: &str) -> ControlsPayload {
    let format = controls_format(port_id).to_string();
    let path = controls_file_path(port_id, port_root, data_dir);
    let mut values = default_bindings_map(port_id);
    let exists = path.is_file();

    if let Ok(raw) = fs::read_to_string(&path) {
        // Build case-insensitive lookup into canonical default keys
        let canonical: BTreeMap<String, String> = values
            .keys()
            .map(|k| (k.to_ascii_lowercase(), k.clone()))
            .collect();

        for line in raw.lines() {
            let t = line.trim();
            if t.is_empty() || t.starts_with('#') || t.starts_with(';') || (t.starts_with('[') && t.ends_with(']')) {
                continue;
            }
            if let Some((k, v)) = t.split_once('=') {
                let raw_key = k.trim();
                let key = canonical
                    .get(&raw_key.to_ascii_lowercase())
                    .cloned()
                    .unwrap_or_else(|| raw_key.to_string());
                // Strip inline comment after `;` or `#`
                let val = v
                    .split(&[';', '#'][..])
                    .next()
                    .unwrap_or(v)
                    .trim()
                    .to_string();
                if !key.is_empty() {
                    values.insert(key, val);
                }
            }
        }
    }

    ControlsPayload {
        port_id: port_id.to_string(),
        format,
        file_path: path.to_string_lossy().to_string(),
        exists,
        values,
    }
}

pub fn write_controls(
    port_id: &str,
    port_root: &str,
    data_dir: &str,
    updates: &BTreeMap<String, String>,
) -> Result<ControlsPayload, String> {
    let path = controls_file_path(port_id, port_root, data_dir);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed creating controls folder: {}", e))?;
    }

    let existing = fs::read_to_string(&path).unwrap_or_default();
    let mut remaining: BTreeMap<String, (String, String)> = updates
        .iter()
        .map(|(k, v)| (k.trim().to_ascii_lowercase(), (k.trim().to_string(), v.trim().to_string())))
        .collect();

    let mut out_lines: Vec<String> = Vec::new();
    if existing.is_empty() {
        if controls_format(port_id) == "bindings" {
            out_lines.push("# Managed by Vice Ports — edits reload live in VODKA.".to_string());
        } else {
            out_lines.push("; Managed by Vice Ports — Mouse & Keyboard controls.ini".to_string());
        }
    } else {
        for line in existing.lines() {
            let t = line.trim();
            if !t.is_empty() && !t.starts_with('#') && !t.starts_with(';') && !(t.starts_with('[') && t.ends_with(']')) {
                if let Some((k, _)) = t.split_once('=') {
                    let low = k.trim().to_ascii_lowercase();
                    if let Some((canon_k, new_v)) = remaining.remove(&low) {
                        out_lines.push(format!("{} = {}", canon_k, new_v));
                        continue;
                    }
                }
            }
            out_lines.push(line.to_string());
        }
    }

    for (_, (k, v)) in remaining {
        out_lines.push(format!("{} = {}", k, v));
    }

    let content = out_lines.join("\r\n") + "\r\n";
    let tmp = path.with_extension("ini.tmp");
    fs::write(&tmp, content).map_err(|e| format!("Failed writing controls file: {}", e))?;
    fs::rename(&tmp, &path)
        .or_else(|_| {
            fs::copy(&tmp, &path)?;
            let _ = fs::remove_file(&tmp);
            Ok::<(), std::io::Error>(())
        })
        .map_err(|e| format!("Failed saving controls file: {}", e))?;

    Ok(read_controls(port_id, port_root, data_dir))
}
