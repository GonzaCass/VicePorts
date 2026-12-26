#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod config;
mod controls;
mod display;
mod errors;
mod ini;
mod launcher;
mod saves;
mod updater;

use config::{
    detect_cpu_info, detect_system_language, find_port, load_state, port_display_name,
    root_state_dir, save_backups_root, save_state, set_port_folder, strip_verbatim_prefix,
    LauncherState, APP_VERSION, LAUNCHER_REPO, PORT_ORDER,
};
use display::detect_monitors;
use ini::{builtin_presets, read_settings_ini, write_settings_ini};
use launcher::{
    assert_no_game_running, is_game_running, open_folder_in_explorer, open_url_in_browser,
    prepare_and_spawn_port,
};
use saves::{
    create_backup, delete_backup, inspect_saves, list_all_backups, restore_or_import_zip,
    transfer_saves_between_ports, write_save_zip,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::path::Path;
use std::sync::{Arc, Mutex};
use tao::dpi::LogicalSize;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::window::{Icon, WindowBuilder};
use wry::http::{header::CONTENT_TYPE, Response};
use wry::{WebContext, WebViewBuilder};

// Embedded React + Tailwind single-file UI & Nano Banana visual assets
const INDEX_HTML: &[u8] = include_bytes!("../frontend/dist/index.html");
const ASSET_HERO: &[u8] = include_bytes!("../assets/hero.jpg");
const ASSET_ICON_PNG: &[u8] = include_bytes!("../assets/icon.png");
const ASSET_ICON_RGBA: &[u8] = include_bytes!("../assets/icon64.rgba");
const ASSET_BADGE_VODKA: &[u8] = include_bytes!("../assets/badge_vodka.jpg");
const ASSET_BADGE_DARNER: &[u8] = include_bytes!("../assets/badge_darner.jpg");
const ASSET_BADGE_DAGORHIR: &[u8] = include_bytes!("../assets/badge_dagorhir.jpg");
const ASSET_BADGE_GIMZZY: &[u8] = include_bytes!("../assets/badge_gimzzy.jpg");
const ASSET_BADGE_CNF: &[u8] = include_bytes!("../assets/badge_cnf.jpg");

#[derive(Debug)]
enum UserEvent {
    EvalJs(String),
    DragWindow,
    MinimizeWindow,
    ToggleMaximizeWindow,
    QuitApp,
}

#[derive(Deserialize)]
struct IpcRequest {
    id: u64,
    cmd: String,
    #[serde(default)]
    payload: Value,
}

#[derive(Serialize)]
struct IpcResponse {
    ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    data: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

fn send_ipc_response(proxy: &EventLoopProxy<UserEvent>, id: u64, resp: IpcResponse) {
    let json_str = serde_json::to_string(&resp).unwrap_or_else(|_| r#"{"ok":false,"error":"Serialization error"}"#.into());
    let js = format!("window.__vpResolve && window.__vpResolve({}, {});", id, json_str);
    let _ = proxy.send_event(UserEvent::EvalJs(js));
}

fn emit_event(proxy: &EventLoopProxy<UserEvent>, kind: &str, data: Value) {
    let payload = serde_json::to_string(&data).unwrap_or_else(|_| "{}".into());
    let kind_json = serde_json::to_string(kind).unwrap_or_else(|_| "\"event\"".into());
    let js = format!("window.__vpEvent && window.__vpEvent({}, {});", kind_json, payload);
    let _ = proxy.send_event(UserEvent::EvalJs(js));
}

fn acquire_single_instance_mutex(wait_for_handoff: bool) -> Option<isize> {
    let attempts = if wait_for_handoff { 35 } else { 1 };
    for i in 0..attempts {
        let got = unsafe {
            use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, ERROR_ALREADY_EXISTS};
            #[link(name = "kernel32")]
            extern "system" {
                fn CreateMutexW(
                    lp_mutex_attributes: *const std::ffi::c_void,
                    b_initial_owner: i32,
                    lp_name: *const u16,
                ) -> *mut std::ffi::c_void;
            }

            let name: Vec<u16> = "Local\\VicePortsLauncher\0".encode_utf16().collect();
            let handle = CreateMutexW(std::ptr::null(), 0, name.as_ptr());
            if handle.is_null() {
                None
            } else if GetLastError() == ERROR_ALREADY_EXISTS {
                CloseHandle(handle);
                None
            } else {
                Some(handle as isize)
            }
        };
        if got.is_some() {
            return got;
        }
        if i + 1 < attempts {
            std::thread::sleep(std::time::Duration::from_millis(150));
        }
    }
    None
}

fn load_window_icon() -> Option<Icon> {
    Icon::from_rgba(ASSET_ICON_RGBA.to_vec(), 64, 64).ok()
}

fn run_cli_check() {
    let state = load_state();
    let monitors = detect_monitors();
    let mut ini_counts = BTreeMap::new();
    let mut save_info = BTreeMap::new();
    for id in PORT_ORDER {
        let p = state.profile(id);
        let ini = read_settings_ini(&p.data);
        ini_counts.insert(id, ini.len());
        save_info.insert(id, inspect_saves(id, &p.data));
    }
    let cpu = detect_cpu_info();
    let mut ports_obj = serde_json::Map::new();
    for id in PORT_ORDER {
        let p = state.profile(id);
        ports_obj.insert(
            id.to_string(),
            json!({
                "version": p.version,
                "root": p.root,
                "ini_keys": ini_counts[id],
                "saves": save_info[id]
            }),
        );
    }
    let summary = json!({
        "app": "Vice Ports",
        "version": APP_VERSION,
        "repo": LAUNCHER_REPO,
        "cpu": cpu,
        "game": state.game,
        "selected": state.selected,
        "monitors": monitors,
        "ports": ports_obj
    });
    println!("{}", serde_json::to_string_pretty(&summary).unwrap_or_default());
}

fn build_bootstrap_payload(state: &LauncherState) -> Value {
    let monitors = detect_monitors();
    let presets = builtin_presets();
    let mut ini_by_port = serde_json::Map::new();
    let mut saves_by_port = serde_json::Map::new();
    let mut controls_by_port = serde_json::Map::new();
    for id in PORT_ORDER {
        let p = state.profile(id);
        ini_by_port.insert(id.to_string(), json!(read_settings_ini(&p.data)));
        saves_by_port.insert(id.to_string(), json!(inspect_saves(id, &p.data)));
        controls_by_port.insert(id.to_string(), json!(controls::read_controls(id, &p.root, &p.data)));
    }
    let backups = list_all_backups();
    let cpu = detect_cpu_info();
    json!({
        "app_version": APP_VERSION,
        "repo": LAUNCHER_REPO,
        "system_language": detect_system_language(),
        "cpu": cpu,
        "state": state,
        "monitors": monitors,
        "presets": presets,
        "ini_by_port": ini_by_port,
        "saves_by_port": saves_by_port,
        "controls_by_port": controls_by_port,
        "backups": backups,
        "backups_dir": save_backups_root().to_string_lossy(),
        "is_game_running": is_game_running(),
    })
}

fn handle_ipc_request(
    req: IpcRequest,
    state_arc: Arc<Mutex<LauncherState>>,
    proxy: EventLoopProxy<UserEvent>,
) {
    let id = req.id;
    let cmd = req.cmd;
    let payload = req.payload;

    std::thread::spawn(move || {
        let result: Result<Value, String> = (|| -> Result<Value, String> {
            match cmd.as_str() {
            "get_bootstrap" => {
                let st = state_arc.lock().unwrap().clone();
                Ok(build_bootstrap_payload(&st))
            }
            "save_state" => {
                let new_state: LauncherState = serde_json::from_value(payload)
                    .map_err(|e| format!("Invalid state payload: {}", e))?;
                save_state(&new_state)?;
                *state_arc.lock().unwrap() = new_state.clone();
                Ok(json!({ "saved": true }))
            }
            "read_ini" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let data_dir = state_arc.lock().unwrap().profile(port_id).data.clone();
                Ok(json!(read_settings_ini(&data_dir)))
            }
            "write_ini" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let updates: BTreeMap<String, String> =
                    serde_json::from_value(payload["settings"].clone())
                        .map_err(|e| format!("Invalid INI payload: {}", e))?;
                let data_dir = state_arc.lock().unwrap().profile(port_id).data.clone();
                write_settings_ini(&data_dir, &updates)?;
                Ok(json!(read_settings_ini(&data_dir)))
            }
            "read_controls" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let (root, data) = {
                    let st = state_arc.lock().unwrap();
                    let p = st.profile(port_id);
                    (p.root.clone(), p.data.clone())
                };
                Ok(json!(controls::read_controls(port_id, &root, &data)))
            }
            "write_controls" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let updates: BTreeMap<String, String> =
                    serde_json::from_value(payload["values"].clone())
                        .map_err(|e| format!("Invalid controls payload: {}", e))?;
                let (root, data) = {
                    let st = state_arc.lock().unwrap();
                    let p = st.profile(port_id);
                    (p.root.clone(), p.data.clone())
                };
                Ok(json!(controls::write_controls(port_id, &root, &data, &updates)?))
            }
            "reset_controls" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let (root, data) = {
                    let st = state_arc.lock().unwrap();
                    let p = st.profile(port_id);
                    (p.root.clone(), p.data.clone())
                };
                let defaults = controls::default_bindings_map(port_id);
                Ok(json!(controls::write_controls(port_id, &root, &data, &defaults)?))
            }
            "choose_game" => {
                let picked = rfd::FileDialog::new()
                    .set_title("Select game_scarlett_master.exe")
                    .add_filter("GTA VI Executable", &["exe"])
                    .pick_file();
                if let Some(p) = picked {
                    let clean = strip_verbatim_prefix(p);
                    if clean.file_name().and_then(|n| n.to_str()) != Some("game_scarlett_master.exe") {
                        Err("Please select game_scarlett_master.exe.".to_string())
                    } else {
                        let path_str = clean.to_string_lossy().to_string();
                        let mut st = state_arc.lock().unwrap();
                        st.game = path_str.clone();
                        save_state(&st)?;
                        Ok(json!({ "path": path_str, "state": st.clone() }))
                    }
                } else {
                    Ok(json!({ "cancelled": true }))
                }
            }
            "choose_port" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka").to_string();
                let picked = rfd::FileDialog::new()
                    .set_title(&format!("Select {} folder", port_display_name(&port_id)))
                    .pick_folder();
                if let Some(folder) = picked {
                    if let Some(root) = find_port(&folder, &port_id) {
                        let mut st = state_arc.lock().unwrap();
                        let profile = st.profile_mut(&port_id);
                        set_port_folder(profile, &port_id, &root);
                        save_state(&st)?;
                        let ini = read_settings_ini(&st.profile(&port_id).data);
                        let saves_info = inspect_saves(&port_id, &st.profile(&port_id).data);
                        Ok(json!({
                            "state": st.clone(),
                            "ini": ini,
                            "saves": saves_info,
                        }))
                    } else {
                        Err(format!(
                            "That folder does not look like a {} installation.",
                            port_display_name(&port_id)
                        ))
                    }
                } else {
                    Ok(json!({ "cancelled": true }))
                }
            }
            "choose_data_dir" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka").to_string();
                if let Some(folder) = rfd::FileDialog::new()
                    .set_title(&format!("Select Data / Saves folder for {}", port_display_name(&port_id)))
                    .pick_folder()
                {
                    let clean = strip_verbatim_prefix(folder).to_string_lossy().to_string();
                    let mut st = state_arc.lock().unwrap();
                    st.profile_mut(&port_id).data = clean;
                    save_state(&st)?;
                    let ini = read_settings_ini(&st.profile(&port_id).data);
                    let saves_info = inspect_saves(&port_id, &st.profile(&port_id).data);
                    Ok(json!({ "state": st.clone(), "ini": ini, "saves": saves_info }))
                } else {
                    Ok(json!({ "cancelled": true }))
                }
            }
            "choose_cache_dir" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka").to_string();
                if let Some(folder) = rfd::FileDialog::new()
                    .set_title(&format!("Select Shader Cache folder for {}", port_display_name(&port_id)))
                    .pick_folder()
                {
                    let clean = strip_verbatim_prefix(folder).to_string_lossy().to_string();
                    let mut st = state_arc.lock().unwrap();
                    st.profile_mut(&port_id).cache = clean;
                    save_state(&st)?;
                    Ok(json!({ "state": st.clone() }))
                } else {
                    Ok(json!({ "cancelled": true }))
                }
            }
            "open_native_port" => {
                let id = payload["port_id"].as_str().unwrap_or_default();
                if !config::uses_native_launcher(id) {
                    return Err("Unknown native launcher.".to_string());
                }
                let (profile, game, vodka) = {
                    let state = state_arc.lock().unwrap();
                    (state.profile(id).clone(), state.game.clone(), state.vodka.clone())
                };
                launcher::open_native_port(id, &profile, &game, &vodka)?;
                Ok(json!({}))
            }
            "launch_port" => {
                let port_id = payload["port_id"].as_str().unwrap_or("lmb").to_string();
                if config::uses_native_launcher(&port_id) {
                    return Err("Open this port through its native launcher.".to_string());
                }
                let ini_map: BTreeMap<String, String> =
                    serde_json::from_value(payload["ini"].clone()).unwrap_or_default();
                let (profile, game_exe, auto_backup, auto_setup, already_setup) = {
                    let mut st = state_arc.lock().unwrap();
                    if let Ok(updated) = serde_json::from_value::<LauncherState>(payload["state"].clone()) {
                        *st = updated;
                    }
                    st.selected = port_id.clone();
                    let _ = save_state(&st);
                    let prof = st.profile(&port_id).clone();
                    let exe_key = config::get_port_exe(&port_id, &prof.root)
                        .to_string_lossy()
                        .to_ascii_lowercase();
                    let done = st.setup_done_exes.iter().any(|x| x.eq_ignore_ascii_case(&exe_key));
                    (
                        prof,
                        st.game.clone(),
                        st.auto_backup_on_launch,
                        st.auto_setup_on_launch,
                        done,
                    )
                };

                // First-launch automatic GPU & NVIDIA Shader Heap setup (runs once per port exe!)
                if auto_setup && !profile.root.is_empty() {
                    if !already_setup {
                        let proxy_s = proxy.clone();
                        let pid_s = port_id.clone();
                        let setup_res = errors::ensure_first_launch_setup(
                            &port_id,
                            &profile.root,
                            already_setup,
                            move |msg| {
                                emit_event(
                                    &proxy_s,
                                    "setup_status",
                                    json!({ "port_id": pid_s, "message": msg }),
                                );
                            },
                        );
                        if setup_res.nv_profile_ready && !setup_res.exe_key.is_empty() {
                            let mut st = state_arc.lock().unwrap();
                            if !st
                                .setup_done_exes
                                .iter()
                                .any(|x| x.eq_ignore_ascii_case(&setup_res.exe_key))
                            {
                                st.setup_done_exes.push(setup_res.exe_key.clone());
                                let _ = save_state(&st);
                            }
                        }
                    }

                    // Ensure VODKA has NVIDIA Streamline + MFG on NVIDIA GPUs (instant no-op once installed!)
                    let proxy_sl = proxy.clone();
                    let pid_sl = port_id.clone();
                    errors::ensure_vodka_streamline_on_nvidia(&port_id, &profile.root, move |msg| {
                        emit_event(
                            &proxy_sl,
                            "setup_status",
                            json!({ "port_id": pid_sl, "message": msg }),
                        );
                    });
                }

                let child = prepare_and_spawn_port(&port_id, &profile, &game_exe, &ini_map, auto_backup)?;
                let proxy_watch = proxy.clone();
                let port_watch = port_id.clone();
                let profile_watch = profile.clone();
                let game_watch = game_exe.clone();
                let ini_watch = ini_map.clone();

                // Monitor game process in background (including exit code 199 = F10 Restart Now!)
                std::thread::spawn(move || {
                    let mut current_child = child;
                    loop {
                        let code = match current_child.wait() {
                            Ok(status) => status.code().unwrap_or(0),
                            Err(_) => -1,
                        };
                        if code == 199 {
                            emit_event(
                                &proxy_watch,
                                "game_restarting",
                                json!({ "port_id": port_watch }),
                            );
                            std::thread::sleep(std::time::Duration::from_secs(2));
                            let latest_ini = read_settings_ini(&profile_watch.data);
                            match prepare_and_spawn_port(
                                &port_watch,
                                &profile_watch,
                                &game_watch,
                                &latest_ini,
                                false,
                            ) {
                                Ok(next_child) => {
                                    current_child = next_child;
                                    continue;
                                }
                                Err(e) => {
                                    emit_event(
                                        &proxy_watch,
                                        "game_exited",
                                        json!({
                                            "port_id": port_watch,
                                            "exit_code": -1,
                                            "error": e,
                                            "ini": ini_watch,
                                        }),
                                    );
                                    break;
                                }
                            }
                        }
                        let updated_ini = read_settings_ini(&profile_watch.data);
                        let updated_saves = inspect_saves(&port_watch, &profile_watch.data);
                        let updated_backups = list_all_backups();
                        let error_info = if code != 0 {
                            let lp = errors::latest_log_path(&port_watch);
                            Some(errors::translate_exit_code(code, &port_watch, &lp))
                        } else {
                            None
                        };
                        emit_event(
                            &proxy_watch,
                            "game_exited",
                            json!({
                                "port_id": port_watch,
                                "exit_code": code,
                                "error_info": error_info,
                                "ini": updated_ini,
                                "saves": updated_saves,
                                "backups": updated_backups,
                            }),
                        );
                        break;
                    }
                });

                Ok(json!({ "launched": true, "port_id": port_id, "backups": list_all_backups() }))
            }
            "check_all_port_updates" => {
                let snapshot = state_arc.lock().unwrap().clone();
                let include_pre = payload["include_prereleases"]
                    .as_bool()
                    .unwrap_or(snapshot.include_prereleases);
                let mut handles = Vec::new();
                for pid in PORT_ORDER {
                    let p = snapshot.profile(pid).clone();
                    let installed = !p.root.is_empty() && find_port(Path::new(&p.root), pid).is_some();
                    let ver = p.version.clone();
                    let proxy_c = proxy.clone();
                    let pid_str = pid.to_string();
                    handles.push(std::thread::spawn(move || {
                        let res = updater::check_port_update(&pid_str, &ver, installed, include_pre);
                        emit_event(&proxy_c, "port_update_result", json!(res));
                        res
                    }));
                }
                let mut results = Vec::new();
                for h in handles {
                    if let Ok(r) = h.join() {
                        results.push(r);
                    }
                }
                Ok(json!(results))
            }
            "update_port" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka").to_string();
                let migrate_vodka = port_id == "continued" && payload["migrate_vodka"].as_bool() == Some(true);
                let (mut profile, game_exe, include_pre, old_vodka) = {
                    let st = state_arc.lock().unwrap();
                    (
                        st.profile(&port_id).clone(),
                        st.game.clone(),
                        st.include_prereleases,
                        st.vodka.clone(),
                    )
                };
                if migrate_vodka {
                    assert_no_game_running()?;
                    if find_port(Path::new(&old_vodka.root), "vodka").is_none() {
                        return Err("Select an installed VODKA folder before migrating.".to_string());
                    }
                    if find_port(Path::new(&profile.root), "continued").is_some() {
                        return Err("VODKA Continued already has an installation. Import saved games from its Saves page.".to_string());
                    }
                    profile = config::PortProfile::default();
                }
                let proxy_p = proxy.clone();
                let pid_p = port_id.clone();
                let mut msg = updater::install_or_update_port(
                    &port_id,
                    &mut profile,
                    &game_exe,
                    include_pre,
                    move |step, pct| {
                        emit_event(
                            &proxy_p,
                            "progress",
                            json!({ "scope": "port", "port_id": pid_p, "message": step, "percent": pct }),
                        );
                    },
                )?;
                if migrate_vodka {
                    let backup = updater::migrate_vodka_to_continued(&old_vodka, &mut profile, Path::new(&game_exe))?;
                    msg = format!("{msg} VODKA backup: {}", backup.display());
                }
                let mut st = state_arc.lock().unwrap();
                if migrate_vodka {
                    st.selected = "continued".to_string();
                }
                *st.profile_mut(&port_id) = profile.clone();
                save_state(&st)?;
                let ini = read_settings_ini(&profile.data);
                let saves_info = inspect_saves(&port_id, &profile.data);
                Ok(json!({
                    "message": msg,
                    "state": st.clone(),
                    "ini": ini,
                    "saves": saves_info,
                }))
            }
            "check_launcher_update" => {
                let info = updater::check_launcher_update();
                emit_event(&proxy, "launcher_update_result", json!(info));
                Ok(json!(info))
            }
            "apply_launcher_update" => {
                let url = payload["download_url"]
                    .as_str()
                    .ok_or_else(|| "Missing download URL".to_string())?;
                let sha = payload["sha256"].as_str().unwrap_or("");
                let bytes = payload["size_bytes"].as_u64().unwrap_or(0);
                let proxy_p = proxy.clone();
                match updater::apply_launcher_update(url, sha, bytes, move |step, pct| {
                    emit_event(
                        &proxy_p,
                        "progress",
                        json!({ "scope": "launcher", "message": step, "percent": pct }),
                    );
                })? {
                    updater::LauncherUpdateOutcome::Restarting => {
                        let proxy_quit = proxy.clone();
                        std::thread::spawn(move || {
                            std::thread::sleep(std::time::Duration::from_millis(250));
                            let _ = proxy_quit.send_event(UserEvent::QuitApp);
                        });
                        Ok(json!({ "restarting": true }))
                    }
                    updater::LauncherUpdateOutcome::NeedsElevation {
                        target_dir,
                        target_exe,
                        already_elevated,
                    } => Ok(json!({
                        "restarting": false,
                        "needs_elevation": true,
                        "target_dir": target_dir,
                        "target_exe": target_exe,
                        "already_elevated": already_elevated,
                    })),
                }
            }
            "relaunch_as_admin" => {
                let auto_upd = payload["auto_update"].as_bool().unwrap_or(true);
                updater::relaunch_as_admin(auto_upd)?;
                let proxy_quit = proxy.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(120));
                    let _ = proxy_quit.send_event(UserEvent::QuitApp);
                });
                Ok(json!({ "relaunched": true }))
            }
            "download_launcher_update_manual" => {
                let url = payload["download_url"]
                    .as_str()
                    .ok_or_else(|| "Missing download URL".to_string())?;
                let sha = payload["sha256"].as_str().unwrap_or("");
                let bytes = payload["size_bytes"].as_u64().unwrap_or(0);
                let proxy_p = proxy.clone();
                let (file_path, target_dir) =
                    updater::download_launcher_update_manual(url, sha, bytes, move |step, pct| {
                        emit_event(
                            &proxy_p,
                            "progress",
                            json!({ "scope": "launcher", "message": step, "percent": pct }),
                        );
                    })?;
                Ok(json!({ "file_path": file_path, "target_dir": target_dir }))
            }
            "inspect_all_saves" => {
                let st = state_arc.lock().unwrap().clone();
                let mut map = serde_json::Map::new();
                for pid in PORT_ORDER {
                    map.insert(pid.to_string(), json!(inspect_saves(pid, &st.profile(pid).data)));
                }
                Ok(json!({
                    "saves_by_port": map,
                    "backups": list_all_backups(),
                }))
            }
            "create_backup" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let label = payload["label"].as_str().unwrap_or("Manual backup");
                let include_storage = payload["include_storage"].as_bool().unwrap_or(true);
                let include_ini = payload["include_ini"].as_bool().unwrap_or(true);
                let data_dir = state_arc.lock().unwrap().profile(port_id).data.clone();
                let entry = create_backup(port_id, &data_dir, label, false, include_storage, include_ini)?;
                Ok(json!({ "backup": entry, "backups": list_all_backups() }))
            }
            "restore_backup" => {
                assert_no_game_running()?;
                let backup_path = payload["backup_path"]
                    .as_str()
                    .ok_or_else(|| "Missing backup path".to_string())?;
                let target_port = payload["target_port_id"].as_str().unwrap_or("vodka");
                let restore_storage = payload["restore_storage"].as_bool().unwrap_or(true);
                let restore_ini = payload["restore_ini"].as_bool().unwrap_or(false);
                let data_dir = state_arc.lock().unwrap().profile(target_port).data.clone();
                let count = restore_or_import_zip(
                    Path::new(backup_path),
                    target_port,
                    &data_dir,
                    restore_storage,
                    restore_ini,
                )?;
                Ok(json!({
                    "restored_files": count,
                    "saves": inspect_saves(target_port, &data_dir),
                    "ini": read_settings_ini(&data_dir),
                    "backups": list_all_backups(),
                }))
            }
            "export_saves" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let include_storage = payload["include_storage"].as_bool().unwrap_or(true);
                let include_ini = payload["include_ini"].as_bool().unwrap_or(true);
                let data_dir = state_arc.lock().unwrap().profile(port_id).data.clone();
                let default_name = format!(
                    "VicePorts_{}_saves_{}.zip",
                    port_id,
                    chrono::Local::now().format("%Y%m%d-%H%M%S")
                );
                if let Some(dest) = rfd::FileDialog::new()
                    .set_title(&format!("Export {} saves", port_display_name(port_id)))
                    .set_file_name(&default_name)
                    .add_filter("ZIP Archive", &["zip"])
                    .save_file()
                {
                    let entry = write_save_zip(
                        port_id,
                        &data_dir,
                        &dest,
                        "Exported",
                        false,
                        include_storage,
                        include_ini,
                    )?;
                    Ok(json!({ "exported": true, "path": dest.to_string_lossy(), "entry": entry }))
                } else {
                    Ok(json!({ "cancelled": true }))
                }
            }
            "import_saves" => {
                assert_no_game_running()?;
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let restore_storage = payload["restore_storage"].as_bool().unwrap_or(true);
                let restore_ini = payload["restore_ini"].as_bool().unwrap_or(false);
                let data_dir = state_arc.lock().unwrap().profile(port_id).data.clone();
                if let Some(src) = rfd::FileDialog::new()
                    .set_title(&format!("Import saves ZIP into {}", port_display_name(port_id)))
                    .add_filter("ZIP Archive", &["zip"])
                    .pick_file()
                {
                    let count = restore_or_import_zip(
                        &src,
                        port_id,
                        &data_dir,
                        restore_storage,
                        restore_ini,
                    )?;
                    Ok(json!({
                        "imported": true,
                        "imported_files": count,
                        "saves": inspect_saves(port_id, &data_dir),
                        "ini": read_settings_ini(&data_dir),
                        "backups": list_all_backups(),
                    }))
                } else {
                    Ok(json!({ "cancelled": true }))
                }
            }
            "transfer_saves" => {
                assert_no_game_running()?;
                let from_id = payload["from_port_id"].as_str().unwrap_or("vodka");
                let to_id = payload["to_port_id"].as_str().unwrap_or("gimzzy");
                let include_storage = payload["include_storage"].as_bool().unwrap_or(true);
                let (from_dir, to_dir) = {
                    let st = state_arc.lock().unwrap();
                    (
                        st.profile(from_id).data.clone(),
                        st.profile(to_id).data.clone(),
                    )
                };
                let count = transfer_saves_between_ports(from_id, &from_dir, to_id, &to_dir, include_storage)?;
                Ok(json!({
                    "transferred_files": count,
                    "to_saves": inspect_saves(to_id, &to_dir),
                    "backups": list_all_backups(),
                }))
            }
            "delete_backup" => {
                let path = payload["path"]
                    .as_str()
                    .ok_or_else(|| "Missing backup path".to_string())?;
                delete_backup(path)?;
                Ok(json!({ "backups": list_all_backups() }))
            }
            "open_folder" => {
                let kind = payload["kind"].as_str().unwrap_or("saves");
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let st = state_arc.lock().unwrap().clone();
                let target = match kind {
                    "saves" => Path::new(&st.profile(port_id).data)
                        .join("7952987A")
                        .join("saves")
                        .to_string_lossy()
                        .to_string(),
                    "data" => st.profile(port_id).data.clone(),
                    "port" => st.profile(port_id).root.clone(),
                    "cache" => st.profile(port_id).cache.clone(),
                    "backups" => {
                        let p = save_backups_root();
                        let _ = std::fs::create_dir_all(&p);
                        p.to_string_lossy().to_string()
                    }
                    "logs" => {
                        let p = errors::logs_dir();
                        let _ = std::fs::create_dir_all(&p);
                        p.to_string_lossy().to_string()
                    }
                    "game" => Path::new(&st.game)
                        .parent()
                        .map(|p| p.to_string_lossy().to_string())
                        .unwrap_or_default(),
                    "exe_dir" => config::exe_origin_dir().to_string_lossy().to_string(),
                    _ => String::new(),
                };
                open_folder_in_explorer(&target)?;
                Ok(json!({ "opened": true }))
            }
            "apply_nvidia_profile" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let root = state_arc.lock().unwrap().profile(port_id).root.clone();
                let exe = config::get_port_exe(port_id, &root);
                let _ = errors::ensure_high_perf_gpu_preference(&exe);
                let msg = errors::apply_nvidia_shader_heap(port_id, &root)?;
                let exe_key = exe.to_string_lossy().to_ascii_lowercase();
                {
                    let mut st = state_arc.lock().unwrap();
                    if !exe_key.is_empty()
                        && !st.setup_done_exes.iter().any(|x| x.eq_ignore_ascii_case(&exe_key))
                    {
                        st.setup_done_exes.push(exe_key);
                        let _ = save_state(&st);
                    }
                }
                Ok(json!({ "applied": true, "message": msg }))
            }
            "install_port_runtimes" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka").to_string();
                let root = state_arc.lock().unwrap().profile(&port_id).root.clone();
                let proxy_p = proxy.clone();
                let pid_p = port_id.clone();
                let msg = updater::repair_port_runtimes(&port_id, &root, move |step, pct| {
                    emit_event(
                        &proxy_p,
                        "progress",
                        json!({ "scope": "runtimes", "port_id": pid_p, "message": step, "percent": pct }),
                    );
                })?;
                Ok(json!({ "ok": true, "message": msg }))
            }
            "open_log_file" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let path = payload["path"]
                    .as_str()
                    .filter(|s| !s.is_empty())
                    .map(std::path::PathBuf::from)
                    .unwrap_or_else(|| errors::latest_log_path(port_id));
                if !path.is_file() {
                    return Err("No session log exists yet for this port.".to_string());
                }
                std::process::Command::new("notepad.exe")
                    .arg(&path)
                    .spawn()
                    .map_err(|e| format!("Failed opening log: {}", e))?;
                Ok(json!({ "opened": true }))
            }
            "open_url" => {
                let url = payload["url"].as_str().unwrap_or("");
                open_url_in_browser(url)?;
                Ok(json!({ "opened": true }))
            }
            "read_latest_log" => {
                let port_id = payload["port_id"].as_str().unwrap_or("vodka");
                let lp = errors::latest_log_path(port_id);
                if !lp.is_file() {
                    Ok(json!({ "exists": false, "path": lp.to_string_lossy(), "content": "" }))
                } else {
                    let raw = std::fs::read_to_string(&lp).unwrap_or_default();
                    let clean = errors::strip_ansi(&raw);
                    let lines: Vec<&str> = clean.lines().collect();
                    let start = lines.len().saturating_sub(250);
                    Ok(json!({
                        "exists": true,
                        "path": lp.to_string_lossy(),
                        "total_lines": lines.len(),
                        "content": lines[start..].join("\n"),
                    }))
                }
            }
            "window_drag" => {
                let _ = proxy.send_event(UserEvent::DragWindow);
                Ok(json!({ "ok": true }))
            }
            "window_minimize" => {
                let _ = proxy.send_event(UserEvent::MinimizeWindow);
                Ok(json!({ "ok": true }))
            }
            "window_toggle_maximize" => {
                let _ = proxy.send_event(UserEvent::ToggleMaximizeWindow);
                Ok(json!({ "ok": true }))
            }
            "window_close" => {
                let _ = proxy.send_event(UserEvent::QuitApp);
                Ok(json!({ "ok": true }))
            }
            "detect_monitors" => Ok(json!(detect_monitors())),
            _ => Err(format!("Unknown IPC command: {}", cmd)),
            }
        })();

        match result {
            Ok(data) => send_ipc_response(
                &proxy,
                id,
                IpcResponse {
                    ok: true,
                    data: Some(data),
                    error: None,
                },
            ),
            Err(err) => send_ipc_response(
                &proxy,
                id,
                IpcResponse {
                    ok: false,
                    data: None,
                    error: Some(err),
                },
            ),
        }
    });
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.iter().any(|a| a.eq_ignore_ascii_case("--check")) {
        run_cli_check();
        return;
    }
    let init_tab = args
        .windows(2)
        .find(|w| w[0].eq_ignore_ascii_case("--tab"))
        .map(|w| w[1].clone())
        .unwrap_or_default();
    let init_lang = args
        .windows(2)
        .find(|w| w[0].eq_ignore_ascii_case("--lang"))
        .map(|w| w[1].clone())
        .unwrap_or_default();

    let auto_update = args.iter().any(|a| a.eq_ignore_ascii_case("--auto-update"));

    let _mutex_handle = match acquire_single_instance_mutex(auto_update) {
        Some(h) => h,
        None => {
            // Focus the already-open Vice Ports window instead of popping up an intrusive MessageBox
            unsafe {
                #[link(name = "user32")]
                extern "system" {
                    fn FindWindowW(lp_class_name: *const u16, lp_window_name: *const u16) -> isize;
                    fn ShowWindow(hwnd: isize, n_cmd_show: i32) -> i32;
                    fn SetForegroundWindow(hwnd: isize) -> i32;
                }
                const SW_RESTORE: i32 = 9;
                let title: Vec<u16> = "Vice Ports\0".encode_utf16().collect();
                let hwnd = FindWindowW(std::ptr::null(), title.as_ptr());
                if hwnd != 0 {
                    ShowWindow(hwnd, SW_RESTORE);
                    SetForegroundWindow(hwnd);
                }
            }
            return;
        }
    };

    let initial_state = load_state();
    let _ = save_state(&initial_state);
    let state_arc = Arc::new(Mutex::new(initial_state));

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let mut wb = WindowBuilder::new()
        .with_title("Vice Ports")
        .with_decorations(false)
        .with_inner_size(LogicalSize::new(1240.0, 820.0))
        .with_min_inner_size(LogicalSize::new(980.0, 660.0))
        .with_resizable(true);
    if let Some(icon) = load_window_icon() {
        wb = wb.with_window_icon(Some(icon));
    }
    let window = wb.build(&event_loop).expect("Failed to create window");

    let state_ipc = state_arc.clone();
    let proxy_ipc = proxy.clone();

    let mut url = "http://viceports.localhost/".to_string();
    let mut qparts = Vec::new();
    if !init_tab.is_empty() {
        qparts.push(format!("tab={}", init_tab));
    }
    if !init_lang.is_empty() {
        qparts.push(format!("lang={}", init_lang));
    }
    if auto_update {
        qparts.push("auto_update=1".to_string());
    }
    if !qparts.is_empty() {
        url.push('?');
        url.push_str(&qparts.join("&"));
    }

    let wv_data_dir = root_state_dir().join("WebView2");
    let _ = std::fs::create_dir_all(&wv_data_dir);
    let mut web_context = WebContext::new(Some(wv_data_dir));

    let webview = WebViewBuilder::with_web_context(&mut web_context)
        .with_custom_protocol("viceports".into(), |_webview_id, request| {
            let path = request.uri().path();
            let (mime, body): (&str, &'static [u8]) = match path {
                "/" | "/index.html" => ("text/html; charset=utf-8", INDEX_HTML),
                "/assets/hero.jpg" => ("image/jpeg", ASSET_HERO),
                "/assets/icon.png" => ("image/png", ASSET_ICON_PNG),
                "/assets/badge_vodka.jpg" => ("image/jpeg", ASSET_BADGE_VODKA),
                "/assets/badge_darner.jpg" => ("image/jpeg", ASSET_BADGE_DARNER),
                "/assets/badge_dagorhir.jpg" => ("image/jpeg", ASSET_BADGE_DAGORHIR),
                "/assets/badge_gimzzy.jpg" => ("image/jpeg", ASSET_BADGE_GIMZZY),
                "/assets/badge_cnf.jpg" => ("image/jpeg", ASSET_BADGE_CNF),
                _ => ("text/plain", b"Not Found"),
            };
            Response::builder()
                .header(CONTENT_TYPE, mime)
                .body(std::borrow::Cow::Borrowed(body))
                .unwrap()
        })
        .with_ipc_handler(move |msg| {
            if let Ok(req) = serde_json::from_str::<IpcRequest>(msg.body()) {
                handle_ipc_request(req, state_ipc.clone(), proxy_ipc.clone());
            }
        })
        .with_url(&url)
        .build(&window)
        .expect("Failed to initialize WebView2");

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                *control_flow = ControlFlow::Exit;
            }
            Event::UserEvent(UserEvent::EvalJs(script)) => {
                let _ = webview.evaluate_script(&script);
            }
            Event::UserEvent(UserEvent::DragWindow) => {
                let _ = window.drag_window();
            }
            Event::UserEvent(UserEvent::MinimizeWindow) => {
                window.set_minimized(true);
            }
            Event::UserEvent(UserEvent::ToggleMaximizeWindow) => {
                window.set_maximized(!window.is_maximized());
            }
            Event::UserEvent(UserEvent::QuitApp) => {
                *control_flow = ControlFlow::Exit;
            }
            _ => {}
        }
    });
}
