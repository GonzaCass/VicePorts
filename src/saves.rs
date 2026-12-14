use crate::config::{port_display_name, save_backups_root};
use chrono::Local;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipArchive, ZipWriter};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SaveInspection {
    pub port_id: String,
    pub data_dir: String,
    pub saves_dir: String,
    pub exists: bool,
    pub file_count: usize,
    pub total_bytes: u64,
    pub last_modified: String,
    pub containers: Vec<String>,
    pub has_storage: bool,
    pub has_settings_ini: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupManifest {
    pub app: String,
    pub port_id: String,
    pub port_name: String,
    pub created_at: String,
    pub label: String,
    pub is_auto: bool,
    pub include_storage: bool,
    pub include_ini: bool,
    pub file_count: usize,
    pub total_bytes: u64,
    pub files: BTreeMap<String, String>, // rel_path -> sha256
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupEntry {
    pub path: String,
    pub filename: String,
    pub port_id: String,
    pub port_name: String,
    pub created_at: String,
    pub label: String,
    pub is_auto: bool,
    pub file_count: usize,
    pub zip_bytes: u64,
    pub total_bytes: u64,
    pub include_storage: bool,
    pub include_ini: bool,
}

fn title_data_dir(data_dir: &str) -> PathBuf {
    Path::new(data_dir).join("7952987A")
}

fn sha256_file(path: &Path) -> Result<String, String> {
    let mut f = File::open(path).map_err(|e| format!("Failed to read {}: {}", path.display(), e))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = f.read(&mut buf).map_err(|e| format!("Read error: {}", e))?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

fn sha256_bytes(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    hex::encode(hasher.finalize())
}

fn collect_files(root: &Path, base: &Path, out: &mut Vec<(String, PathBuf, u64)>) {
    let Ok(entries) = fs::read_dir(root) else {
        return;
    };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_dir() {
            collect_files(&p, base, out);
        } else if p.is_file() {
            if let Ok(rel) = p.strip_prefix(base) {
                let rel_str = rel.to_string_lossy().replace('\\', "/");
                let sz = entry.metadata().map(|m| m.len()).unwrap_or(0);
                out.push((rel_str, p, sz));
            }
        }
    }
}

pub fn inspect_saves(port_id: &str, data_dir: &str) -> SaveInspection {
    let tdir = title_data_dir(data_dir);
    let saves_dir = tdir.join("saves");
    let mut files = Vec::new();
    if saves_dir.is_dir() {
        collect_files(&saves_dir, &saves_dir, &mut files);
    }
    let mut total_bytes = 0u64;
    let mut latest = std::time::SystemTime::UNIX_EPOCH;
    let mut containers = std::collections::BTreeSet::new();

    for (rel, path, sz) in &files {
        total_bytes += *sz;
        if let Ok(meta) = fs::metadata(path) {
            if let Ok(m) = meta.modified() {
                if m > latest {
                    latest = m;
                }
            }
        }
        // Detect Xbox save container names like Player~..., SARC0000~..., SettingsProfile~...
        for seg in rel.split('/') {
            if let Some((prefix, _)) = seg.split_once('~') {
                if !prefix.is_empty() {
                    containers.insert(prefix.to_string());
                }
            }
        }
    }

    let last_modified = if latest == std::time::SystemTime::UNIX_EPOCH {
        String::new()
    } else {
        let dt: chrono::DateTime<Local> = latest.into();
        dt.format("%Y-%m-%d %H:%M:%S").to_string()
    };

    SaveInspection {
        port_id: port_id.to_string(),
        data_dir: data_dir.to_string(),
        saves_dir: saves_dir.to_string_lossy().to_string(),
        exists: !files.is_empty(),
        file_count: files.len(),
        total_bytes,
        last_modified,
        containers: containers.into_iter().collect(),
        has_storage: tdir.join("storage").is_dir(),
        has_settings_ini: tdir.join("settings.ini").is_file(),
    }
}

pub fn write_save_zip(
    port_id: &str,
    data_dir: &str,
    dest_zip: &Path,
    label: &str,
    is_auto: bool,
    include_storage: bool,
    include_ini: bool,
) -> Result<BackupEntry, String> {
    let tdir = title_data_dir(data_dir);
    let saves_dir = tdir.join("saves");
    if !saves_dir.is_dir() {
        return Err(format!(
            "No saves directory found for {} ({}).",
            port_display_name(port_id),
            saves_dir.display()
        ));
    }

    let mut to_pack: Vec<(String, PathBuf, u64)> = Vec::new();
    collect_files(&saves_dir, &tdir, &mut to_pack);
    if to_pack.is_empty() {
        return Err("No save files found to pack.".to_string());
    }
    if include_storage && tdir.join("storage").is_dir() {
        collect_files(&tdir.join("storage"), &tdir, &mut to_pack);
    }
    if include_ini && tdir.join("settings.ini").is_file() {
        let ini_p = tdir.join("settings.ini");
        let sz = fs::metadata(&ini_p).map(|m| m.len()).unwrap_or(0);
        to_pack.push(("settings.ini".to_string(), ini_p, sz));
    }

    if let Some(parent) = dest_zip.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create backup folder: {}", e))?;
    }

    let tmp_zip = dest_zip.with_extension("zip.tmp");
    let file = File::create(&tmp_zip).map_err(|e| format!("Failed to create ZIP: {}", e))?;
    let mut zip = ZipWriter::new(file);
    let opts = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    let mut hashes = BTreeMap::new();
    let mut total_bytes = 0u64;

    for (rel, full_path, sz) in &to_pack {
        let mut data = Vec::new();
        File::open(full_path)
            .and_then(|mut f| f.read_to_end(&mut data))
            .map_err(|e| format!("Failed to read {}: {}", full_path.display(), e))?;
        let digest = sha256_bytes(&data);
        hashes.insert(rel.clone(), digest);
        total_bytes += *sz;

        zip.start_file(rel, opts)
            .map_err(|e| format!("ZIP entry error: {}", e))?;
        zip.write_all(&data)
            .map_err(|e| format!("ZIP write error: {}", e))?;
    }

    let now_str = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let manifest = BackupManifest {
        app: "Vice Ports".to_string(),
        port_id: port_id.to_string(),
        port_name: port_display_name(port_id).to_string(),
        created_at: now_str.clone(),
        label: label.to_string(),
        is_auto,
        include_storage,
        include_ini,
        file_count: to_pack.len(),
        total_bytes,
        files: hashes,
    };

    let manifest_json = serde_json::to_string_pretty(&manifest)
        .map_err(|e| format!("Failed to serialize manifest: {}", e))?;
    zip.start_file("viceports-backup.json", opts)
        .map_err(|e| format!("Failed to write manifest entry: {}", e))?;
    zip.write_all(manifest_json.as_bytes())
        .map_err(|e| format!("Failed to write manifest bytes: {}", e))?;
    zip.finish()
        .map_err(|e| format!("Failed to finalize ZIP: {}", e))?;

    fs::rename(&tmp_zip, dest_zip).or_else(|_| {
        fs::copy(&tmp_zip, dest_zip)?;
        let _ = fs::remove_file(&tmp_zip);
        Ok::<(), std::io::Error>(())
    }).map_err(|e| format!("Failed to save backup ZIP: {}", e))?;

    let zip_bytes = fs::metadata(dest_zip).map(|m| m.len()).unwrap_or(0);
    Ok(BackupEntry {
        path: dest_zip.to_string_lossy().to_string(),
        filename: dest_zip
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string(),
        port_id: port_id.to_string(),
        port_name: port_display_name(port_id).to_string(),
        created_at: now_str,
        label: label.to_string(),
        is_auto,
        file_count: to_pack.len(),
        zip_bytes,
        total_bytes,
        include_storage,
        include_ini,
    })
}

pub fn create_backup(
    port_id: &str,
    data_dir: &str,
    label: &str,
    is_auto: bool,
    include_storage: bool,
    include_ini: bool,
) -> Result<BackupEntry, String> {
    let dir = save_backups_root().join(port_id);
    let stamp = Local::now().format("%Y%m%d-%H%M%S").to_string();
    let tag = if is_auto { "auto" } else { "manual" };
    let slug: String = label
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .take(28)
        .collect();
    let fname = if slug.is_empty() {
        format!("{}_{}_{}.zip", port_id, stamp, tag)
    } else {
        format!("{}_{}_{}_{}.zip", port_id, stamp, tag, slug)
    };
    let dest = dir.join(fname);
    let entry = write_save_zip(
        port_id,
        data_dir,
        &dest,
        label,
        is_auto,
        include_storage,
        include_ini,
    )?;

    // Keep last 8 auto backups per port
    if is_auto {
        let mut autos: Vec<_> = list_backups_for_dir(&dir)
            .into_iter()
            .filter(|b| b.is_auto)
            .collect();
        if autos.len() > 8 {
            autos.sort_by(|a, b| b.created_at.cmp(&a.created_at));
            for old in autos.into_iter().skip(8) {
                let _ = fs::remove_file(&old.path);
            }
        }
    }

    Ok(entry)
}

fn read_backup_entry(path: &Path) -> Option<BackupEntry> {
    let f = File::open(path).ok()?;
    let zip_bytes = f.metadata().ok().map(|m| m.len()).unwrap_or(0);
    let mut archive = ZipArchive::new(f).ok()?;
    let mut mf = archive.by_name("viceports-backup.json").ok()?;
    let mut json = String::new();
    mf.read_to_string(&mut json).ok()?;
    let manifest: BackupManifest = serde_json::from_str(&json).ok()?;
    Some(BackupEntry {
        path: path.to_string_lossy().to_string(),
        filename: path
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string(),
        port_id: manifest.port_id,
        port_name: manifest.port_name,
        created_at: manifest.created_at,
        label: manifest.label,
        is_auto: manifest.is_auto,
        file_count: manifest.file_count,
        zip_bytes,
        total_bytes: manifest.total_bytes,
        include_storage: manifest.include_storage,
        include_ini: manifest.include_ini,
    })
}

fn list_backups_for_dir(dir: &Path) -> Vec<BackupEntry> {
    let mut list = Vec::new();
    let Ok(entries) = fs::read_dir(dir) else {
        return list;
    };
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_file() && p.extension().and_then(|e| e.to_str()) == Some("zip") {
            if let Some(item) = read_backup_entry(&p) {
                list.push(item);
            }
        }
    }
    list
}

pub fn list_all_backups() -> Vec<BackupEntry> {
    let root = save_backups_root();
    let mut all = Vec::new();
    for port in ["vodka", "gimzzy", "cnf"] {
        all.extend(list_backups_for_dir(&root.join(port)));
    }
    all.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    all
}

fn sanitize_zip_rel(raw: &str) -> Option<String> {
    let norm = raw.replace('\\', "/");
    if norm.is_empty()
        || norm.starts_with('/')
        || norm.contains(':')
        || norm.split('/').any(|s| s == ".." || s == ".")
    {
        return None;
    }
    Some(norm)
}

/// Import or restore a save ZIP into target_data_dir\7952987A.
/// Supports:
/// 1) Vice Ports backup ZIPs (with saves/..., storage/..., settings.ini, viceports-backup.json)
/// 2) Raw 7952987A/... ZIPs
/// 3) Raw saves/... or 0009000000000001/... ZIPs
pub fn restore_or_import_zip(
    zip_path: &Path,
    target_port_id: &str,
    target_data_dir: &str,
    restore_storage: bool,
    restore_ini: bool,
) -> Result<usize, String> {
    if target_data_dir.is_empty() {
        return Err("Target port data directory is not set.".to_string());
    }
    let f = File::open(zip_path).map_err(|e| format!("Cannot open ZIP: {}", e))?;
    let mut archive = ZipArchive::new(f).map_err(|e| format!("Invalid ZIP archive: {}", e))?;

    // Check for optional manifest & verify hashes if present
    let manifest: Option<BackupManifest> = archive
        .by_name("viceports-backup.json")
        .ok()
        .and_then(|mut mf| {
            let mut s = String::new();
            mf.read_to_string(&mut s).ok()?;
            serde_json::from_str(&s).ok()
        });

    let mut extracted_files: Vec<(String, Vec<u8>)> = Vec::new();
    let mut total_bytes = 0u64;

    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("ZIP read error: {}", e))?;
        if entry.is_dir() {
            continue;
        }
        let raw_name = entry.name().to_string();
        if raw_name.eq_ignore_ascii_case("viceports-backup.json") {
            continue;
        }
        let Some(clean) = sanitize_zip_rel(&raw_name) else {
            return Err(format!("Unsafe path inside ZIP: {}", raw_name));
        };

        // Normalize target path relative to 7952987A/
        let low = clean.to_ascii_lowercase();
        let mapped = if let Some(rest) = low.strip_prefix("7952987a/") {
            clean[clean.len() - rest.len()..].to_string()
        } else if low.starts_with("saves/")
            || low.starts_with("storage/")
            || low == "settings.ini"
        {
            clean.clone()
        } else if low.starts_with("0009") || low.contains("00007952987a") {
            format!("saves/{}", clean)
        } else {
            // Skip unrelated metadata files
            continue;
        };

        let mapped_low = mapped.to_ascii_lowercase();
        if mapped_low.starts_with("storage/") && !restore_storage {
            continue;
        }
        if mapped_low == "settings.ini" && !restore_ini {
            continue;
        }

        let mut buf = Vec::new();
        entry
            .read_to_end(&mut buf)
            .map_err(|e| format!("Failed reading {}: {}", raw_name, e))?;
        total_bytes += buf.len() as u64;
        if total_bytes > 512 * 1024 * 1024 {
            return Err("Save archive exceeds 512 MiB safety limit.".to_string());
        }

        if let Some(ref m) = manifest {
            if let Some(expected_hash) = m.files.get(&clean) {
                let actual = sha256_bytes(&buf);
                if !actual.eq_ignore_ascii_case(expected_hash) {
                    return Err(format!("SHA-256 mismatch for {} in backup.", clean));
                }
            }
        }

        extracted_files.push((mapped, buf));
    }

    if extracted_files.is_empty() {
        return Err("No valid GTA VI save files found inside the ZIP archive.".to_string());
    }

    // Create automatic pre-restore safety backup if target already has saves
    let existing = inspect_saves(target_port_id, target_data_dir);
    if existing.exists {
        let _ = create_backup(
            target_port_id,
            target_data_dir,
            "pre-restore",
            true,
            true,
            true,
        );
    }

    let tdir = title_data_dir(target_data_dir);
    fs::create_dir_all(&tdir).map_err(|e| format!("Failed to create target data dir: {}", e))?;

    // Clear existing saves folder cleanly before writing restored files so stale files don't corrupt save slots
    let has_save_files = extracted_files
        .iter()
        .any(|(m, _)| m.to_ascii_lowercase().starts_with("saves/"));
    if has_save_files {
        let saves_dir = tdir.join("saves");
        if saves_dir.is_dir() {
            fs::remove_dir_all(&saves_dir)
                .map_err(|e| format!("Failed to clear old saves directory: {}", e))?;
        }
    }

    for (rel, bytes) in &extracted_files {
        let dest = tdir.join(rel.replace('/', "\\"));
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create dir {}: {}", parent.display(), e))?;
        }
        fs::write(&dest, bytes)
            .map_err(|e| format!("Failed to write {}: {}", dest.display(), e))?;
    }

    Ok(extracted_files.len())
}

pub fn transfer_saves_between_ports(
    from_port_id: &str,
    from_data_dir: &str,
    to_port_id: &str,
    to_data_dir: &str,
    include_storage: bool,
) -> Result<usize, String> {
    if from_port_id == to_port_id {
        return Err("Source and destination ports must be different.".to_string());
    }
    let src_tdir = title_data_dir(from_data_dir);
    let src_saves = src_tdir.join("saves");
    if !src_saves.is_dir() {
        return Err(format!("No saves found in {}.", port_display_name(from_port_id)));
    }
    let mut files = Vec::new();
    collect_files(&src_saves, &src_tdir, &mut files);
    if files.is_empty() {
        return Err(format!("No save files found in {}.", port_display_name(from_port_id)));
    }
    if include_storage && src_tdir.join("storage").is_dir() {
        collect_files(&src_tdir.join("storage"), &src_tdir, &mut files);
    }

    // Safety backup of destination first
    let dest_info = inspect_saves(to_port_id, to_data_dir);
    if dest_info.exists {
        let _ = create_backup(
            to_port_id,
            to_data_dir,
            &format!("pre-transfer-from-{}", from_port_id),
            true,
            true,
            true,
        );
    }

    let dst_tdir = title_data_dir(to_data_dir);
    let dst_saves = dst_tdir.join("saves");
    if dst_saves.is_dir() {
        fs::remove_dir_all(&dst_saves)
            .map_err(|e| format!("Failed to clear destination saves: {}", e))?;
    }

    for (rel, src_path, _) in &files {
        let dst_path = dst_tdir.join(rel.replace('/', "\\"));
        if let Some(parent) = dst_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create dir: {}", e))?;
        }
        let expected = sha256_file(src_path)?;
        fs::copy(src_path, &dst_path)
            .map_err(|e| format!("Failed copying {}: {}", rel, e))?;
        let actual = sha256_file(&dst_path)?;
        if expected != actual {
            return Err(format!("SHA-256 verification failed copying {}.", rel));
        }
    }

    Ok(files.len())
}

pub fn delete_backup(path_str: &str) -> Result<(), String> {
    let root = fs::canonicalize(save_backups_root())
        .unwrap_or_else(|_| save_backups_root());
    let target = fs::canonicalize(path_str)
        .map_err(|e| format!("Backup file not found: {}", e))?;
    if !target.starts_with(&root) {
        return Err("Refused to delete file outside SaveBackups directory.".to_string());
    }
    fs::remove_file(&target).map_err(|e| format!("Failed to delete backup: {}", e))
}
