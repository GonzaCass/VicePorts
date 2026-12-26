use crate::config::{
    detect_cpu_info, find_installed_package, find_port, get_adjacent_install_base, get_port_exe,
    port_display_name, root_state_dir, strip_verbatim_prefix, PortProfile, APP_VERSION,
    is_legacy_port, LAUNCHER_REPO, VODKA_STATUS_URL, uses_native_launcher,
};
use crate::launcher::{assert_no_game_running, enable_firewall_block, test_port_files};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{Read, Write};
use std::os::windows::fs::MetadataExt;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use zip::ZipArchive;

const CREATE_NO_WINDOW: u32 = 0x08000000;
const USER_AGENT: &str = "Vice-Ports-Windows/2.0";

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PortUpdateInfo {
    pub port_id: String,
    pub installed_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub is_installed: bool,
    #[serde(default)]
    pub is_prerelease: bool,
    #[serde(default)]
    pub discontinued: bool,
    pub download_url: String,
    pub asset_name: String,
    pub size_bytes: u64,
    pub sha256: String,
    pub published_at: String,
    pub release_url: String,
    #[serde(default)]
    pub release_notes: String,
    pub error: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LauncherUpdateInfo {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub download_url: String,
    pub asset_name: String,
    pub size_bytes: u64,
    pub sha256: String,
    pub release_notes: String,
    pub release_url: String,
    pub error: String,
}

#[derive(Deserialize)]
struct GhAsset {
    name: String,
    browser_download_url: String,
    #[serde(default)]
    size: u64,
    #[serde(default)]
    digest: Option<String>,
}

#[derive(Deserialize)]
struct GhRelease {
    tag_name: String,
    #[serde(default)]
    html_url: String,
    #[serde(default)]
    body: Option<String>,
    #[serde(default)]
    published_at: Option<String>,
    #[serde(default)]
    prerelease: bool,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    assets: Vec<GhAsset>,
}

fn parse_prerelease_rank(pre: &str) -> (u8, Vec<u32>, String) {
    let low = pre.trim().to_ascii_lowercase();
    let tier = if low.starts_with("alpha") || low.starts_with('a') {
        1
    } else if low.starts_with("beta") || low.starts_with('b') {
        2
    } else if low.starts_with("rc") {
        3
    } else if low.starts_with("post") {
        5
    } else {
        4
    };
    let nums: Vec<u32> = low
        .split(|c: char| !c.is_ascii_digit())
        .filter(|s| !s.is_empty())
        .filter_map(|s| s.parse::<u32>().ok())
        .collect();
    (tier, nums, low)
}

fn parse_ver_parts(v: &str) -> Option<(Vec<u32>, Option<String>)> {
    let clean = v.trim().trim_start_matches(|c| c == 'v' || c == 'V');
    let (core, pre) = match clean.split_once('-') {
        Some((c, p)) if !p.trim().is_empty() => (c, Some(p.trim().to_string())),
        _ => (clean, None),
    };
    let parts: Option<Vec<u32>> = core.split('.').map(|p| p.parse::<u32>().ok()).collect();
    let vec = parts?;
    if vec.len() < 2 {
        return None;
    }
    Some((vec, pre))
}

/// Returns true if `latest` is strictly newer than `current`
/// (supports 2/3/4-part versions and prerelease tags such as `0.9.0-rc.4 > 0.9.0-rc.2 > 0.8.1`).
pub fn is_newer_version(current: &str, latest: &str) -> bool {
    if current.trim().is_empty() {
        return true;
    }
    if current.trim().eq_ignore_ascii_case(latest.trim()) {
        return false;
    }
    match (parse_ver_parts(current), parse_ver_parts(latest)) {
        (Some((cparts, cpre)), Some((lparts, lpre))) => {
            let max_len = cparts.len().max(lparts.len());
            for i in 0..max_len {
                let cv = *cparts.get(i).unwrap_or(&0);
                let lv = *lparts.get(i).unwrap_or(&0);
                if lv != cv {
                    return lv > cv;
                }
            }
            match (cpre, lpre) {
                (None, None) => false,
                (Some(_), None) => true,  // stable beats prerelease of same core version
                (None, Some(_)) => false, // prerelease does not beat stable of same core version
                (Some(cp), Some(lp)) => {
                    let (ct, cnums, cs) = parse_prerelease_rank(&cp);
                    let (lt, lnums, ls) = parse_prerelease_rank(&lp);
                    if lt != ct {
                        return lt > ct;
                    }
                    let plen = cnums.len().max(lnums.len());
                    for i in 0..plen {
                        let cv = *cnums.get(i).unwrap_or(&0);
                        let lv = *lnums.get(i).unwrap_or(&0);
                        if lv != cv {
                            return lv > cv;
                        }
                    }
                    ls > cs
                }
            }
        }
        _ => false,
    }
}

fn http_agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout_connect(std::time::Duration::from_secs(12))
        .timeout_read(std::time::Duration::from_secs(30))
        .user_agent(USER_AGENT)
        .build()
}

fn extract_sha_from_sums(sums_text: &str, asset_name: &str) -> String {
    for line in sums_text.lines() {
        let t = line.trim();
        let parts: Vec<&str> = t.split_whitespace().collect();
        if parts.len() >= 2 {
            let hash = parts[0];
            let fname = parts[1].trim_start_matches('*');
            if hash.len() == 64
                && hash.chars().all(|c| c.is_ascii_hexdigit())
                && fname.eq_ignore_ascii_case(asset_name)
            {
                return hash.to_ascii_lowercase();
            }
        }
    }
    String::new()
}

fn fetch_sha256_from_sums_url(agent: &ureq::Agent, sums_url: &str, asset_name: &str) -> String {
    if let Ok(resp) = agent.get(sums_url).call() {
        if let Ok(text) = resp.into_string() {
            return extract_sha_from_sums(&text, asset_name);
        }
    }
    String::new()
}

fn extract_sha_from_body(body: &str, asset_name: &str) -> String {
    for line in body.lines() {
        if line.contains(asset_name) {
            for token in line.split(|c: char| !c.is_ascii_hexdigit()) {
                if token.len() == 64 {
                    return token.to_ascii_lowercase();
                }
            }
        }
    }
    String::new()
}

fn github_release_via_redirect(
    agent: &ureq::Agent,
    slug: &str,
    port_id: &str,
) -> Result<(String, String, String, u64, String, String), String> {
    let url = format!("https://github.com/{}/releases/latest", slug);
    let resp = agent
        .get(&url)
        .call()
        .map_err(|e| format!("GitHub redirect failed: {}", e))?;
    let final_url = resp.get_url().to_string();
    let prefix = format!("https://github.com/{}/releases/tag/", slug);
    let tag = final_url
        .strip_prefix(&prefix)
        .ok_or_else(|| "Could not resolve latest release tag on GitHub.".to_string())?
        .trim_end_matches('/')
        .to_string();
    let asset_name = if port_id == "vipt" {
        format!("VODKA-PathTracing-{}.zip", tag.trim_start_matches('v'))
    } else if port_id == "cnf" {
        format!("larp-{}-windows-FULL.zip", tag)
    } else if port_id == "darner" {
        "darner.exe".to_string()
    } else if port_id == "dagorhir" {
        let variant = detect_cpu_info().dagorhir_variant;
        format!("Dagorhir-{}-{}.zip", tag, variant)
    } else {
        "VicePorts.exe".to_string()
    };
    let dl_base = format!("https://github.com/{}/releases/download/{}", slug, tag);
    let sums_url = format!("{}/SHA256SUMS.txt", dl_base);
    let sha = fetch_sha256_from_sums_url(agent, &sums_url, &asset_name);
    let version = tag.trim_start_matches(|c| c == 'v' || c == 'V').to_string();
    let dl_url = format!("{}/{}", dl_base, asset_name);
    Ok((version, dl_url, asset_name, 0, sha, final_url))
}

const LMB_REPO: &str = "larp-more-better/larp-more-better";
const LMB_MIRROR: &str = "github/larp-more-better--larp-more-better";
const HUSTLER_REPO: &str = "NanJiangZhe/JiangChe-Hustler";
const GTA_HUB: &str = "https://git.gtahub.st";
const BOGDY_ORIGIN: &str = "https://git.victorybogdy.com";
const BOGDY_REPO: &str = "victory-bogdy/victory-bogdy";
const COROQ_REPO: &str = "InternalEXE/coroq";
const SUSPECT_REPO: &str = "DKSus17/Suspect";
const VIPT_REPO: &str = "noasden/VIPT";
const TEQUILA_REPO: &str = "recompdev/tequila";
const TEQUILA_MIRROR: &str = "github/recompdev--tequila";
const CONTINUED_REPO: &str = "ClemEsBot1/vodka-continued";
const RDNA_REPO: &str = "VGLALALA/vodka-rdna";
const DARNER_REPO: &str = "TrustNo1/Darner";
const LARPCITY_ORIGIN: &str = "https://git.larpcity.xyz";
const LARPCITY_REPO: &str = "larpcity/larp";

fn release_origins(id: &str) -> Vec<String> {
    match id {
        "bogdy" => vec![format!("{BOGDY_ORIGIN}/{BOGDY_REPO}")],
        "coroq" => vec![format!("{GTA_HUB}/{COROQ_REPO}")],
        "suspect" => vec![format!("https://github.com/{SUSPECT_REPO}")],
        "continued" => vec![format!("{GTA_HUB}/{CONTINUED_REPO}")],
        "tequila" => vec![format!("https://github.com/{TEQUILA_REPO}"), format!("{GTA_HUB}/{TEQUILA_MIRROR}")],
        "vipt" => vec![format!("https://github.com/{VIPT_REPO}")],
        "rdna" => vec![format!("{GTA_HUB}/{RDNA_REPO}")],
        "darner" => vec![format!("{GTA_HUB}/{DARNER_REPO}")],
        "cnf" => vec![format!("{LARPCITY_ORIGIN}/{LARPCITY_REPO}")],
        "hustler" => vec![format!("{GTA_HUB}/{HUSTLER_REPO}")],
        "lmb" => vec![format!("https://github.com/{LMB_REPO}"), format!("{GTA_HUB}/{LMB_MIRROR}")],
        _ => Vec::new(),
    }
}

fn release_version_tag(tag: &str) -> &str {
    tag.strip_prefix("launcher-")
        .or_else(|| tag.strip_prefix("vodka-continued-"))
        .unwrap_or(tag)
}

fn pick_port_asset<'a>(
    port_id: &str,
    rel: &'a GhRelease,
    dagorhir_variant: &str,
) -> Option<&'a GhAsset> {
    match port_id {
        "bogdy" if rel.tag_name.starts_with("launcher-v") => rel.assets.iter()
            .find(|a| a.name == "VIctory-Bogdy-Launcher.exe" && a.size > 0),
        "bogdy" => None,
        "coroq" => {
            let version = rel.tag_name.strip_prefix('v')?;
            let name = format!("Coroq-{version}-windows-x64.zip");
            rel.assets.iter().find(|a| a.name == name && a.size > 0)
        }
        "suspect" => rel.assets.iter()
            .find(|a| a.name == "VIctory-Suspect-Launcher.exe" && a.size > 0),
        "continued" => rel.assets.iter().find(|a| a.name == "vodka-continued-win64.zip" && a.size > 0),
        "tequila" => rel.assets.iter().find(|a| a.name == "tequila-win64.zip" && a.size > 0),
        "vipt" => {
            let version = rel.tag_name.strip_prefix('v')?;
            let name = format!("VODKA-PathTracing-{version}.zip");
            rel.assets.iter().find(|a| a.name == name && a.size > 0)
        }
        "rdna" => rel.assets.iter().find(|a| a.name == "vodka-rdna-win64.zip" && a.size > 0),
        "hustler" => {
            let name = format!("JiangChe-Hustler-{}-win64.zip", rel.tag_name);
            rel.assets.iter().find(|a| a.name == name && a.size > 0)
        }
        "lmb" => {
            let version = rel.tag_name.strip_prefix('v')?;
            let name = format!("LarpMoreBetter-{version}.zip");
            rel.assets.iter().find(|a| a.name == name && a.size > 0)
        }
        "gimzzy" => rel
            .assets
            .iter()
            .find(|a| a.name.starts_with("GimzzyLarpV") && a.name.ends_with(".zip")),
        "darner" => rel
            .assets
            .iter()
            .find(|a| a.name.eq_ignore_ascii_case("darner.exe"))
            .or_else(|| {
                rel.assets.iter().find(|a| {
                    let low = a.name.to_ascii_lowercase();
                    low.contains("darner") && low.ends_with(".zip") && !low.contains("source")
                })
            }),
        "dagorhir" => {
            let target_suffix = format!("-{}.zip", dagorhir_variant).to_ascii_lowercase();
            rel.assets
                .iter()
                .find(|a| {
                    let low = a.name.to_ascii_lowercase();
                    low.starts_with("dagorhir-") && low.ends_with(&target_suffix)
                })
                .or_else(|| {
                    rel.assets.iter().find(|a| {
                        let low = a.name.to_ascii_lowercase();
                        low.starts_with("dagorhir-") && low.ends_with("-universal.zip")
                    })
                })
        }
        _ => rel
            .assets
            .iter()
            .find(|a| a.name.starts_with("larp-v") && a.name.ends_with("-windows-FULL.zip")),
    }
}

fn select_best_release(
    agent: &ureq::Agent,
    releases: Vec<GhRelease>,
    port_id: &str,
    dagorhir_variant: &str,
    include_prereleases: bool,
) -> Result<(String, String, String, u64, String, String, String, bool, String), String> {
    let mut best: Option<(&GhRelease, &GhAsset, String)> = None;
    for rel in &releases {
        if rel.draft {
            continue;
        }
        if rel.prerelease && !include_prereleases {
            continue;
        }
        let Some(asset) = pick_port_asset(port_id, rel, dagorhir_variant) else {
            continue;
        };
        let ver = release_version_tag(&rel.tag_name)
            .trim_start_matches(|c| c == 'v' || c == 'V')
            .to_string();
        let take = match &best {
            None => true,
            Some((_, _, best_ver)) => is_newer_version(best_ver, &ver),
        };
        if take {
            best = Some((rel, asset, ver));
        }
    }

    let (rel, asset, ver) =
        best.ok_or_else(|| "No portable Windows package found in recent releases.".to_string())?;

    let origins = release_origins(port_id);
    let verified_base = if !origins.is_empty() {
        let tag = &rel.tag_name;
        if parse_ver_parts(release_version_tag(tag)).is_none()
            || !tag.bytes().all(|c| c.is_ascii_alphanumeric() || matches!(c, b'.' | b'-'))
        {
            return Err("Invalid port release tag.".to_string());
        }
        Some(origins.into_iter().map(|origin| format!("{origin}/releases/download/{tag}"))
            .find(|base| asset.browser_download_url == format!("{base}/{}", asset.name))
            .ok_or_else(|| "Unexpected port package URL.".to_string())?)
    } else {
        None
    };

    let mut sha = asset
        .digest
        .as_deref()
        .unwrap_or("")
        .trim_start_matches("sha256:")
        .to_string();
    if sha.is_empty() {
        if let Some(sums) = rel
            .assets
            .iter()
            .find(|a| {
                let plain = a.name.eq_ignore_ascii_case("SHA256SUMS.txt");
                if let Some(base) = &verified_base {
                    let named = match port_id {
                        "lmb" => a.name == format!("LarpMoreBetter-{ver}.SHA256SUMS.txt"),
                        "bogdy" => a.name == "SHA256.txt",
                        "hustler" => a.name == format!("SHA256SUMS-{}.txt", rel.tag_name),
                        _ => false,
                    };
                    (plain || named) && a.browser_download_url == format!("{base}/{}", a.name)
                        || (plain && port_id == "coroq"
                            && a.browser_download_url == format!(
                                "{GTA_HUB}/{COROQ_REPO}/raw/branch/downloads/{}/SHA256SUMS.txt",
                                rel.tag_name
                            ))
                } else {
                    plain
                }
            })
        {
            sha = fetch_sha256_from_sums_url(agent, &sums.browser_download_url, &asset.name);
        }
    }
    if sha.is_empty() {
        if let Some(body) = &rel.body {
            sha = extract_sha_from_body(body, &asset.name);
        }
    }

    if verified_base.is_some()
        && (sha.len() != 64 || !sha.bytes().all(|c| c.is_ascii_hexdigit()))
    {
        return Err("The port release is missing a valid SHA-256 for this package.".to_string());
    }

    Ok((
        ver,
        asset.browser_download_url.clone(),
        asset.name.clone(),
        asset.size,
        sha,
        rel.published_at.clone().unwrap_or_default(),
        rel.html_url.clone(),
        rel.prerelease,
        rel.body.clone().unwrap_or_default(),
    ))
}

pub fn check_port_update(
    port_id: &str,
    installed_version: &str,
    is_installed: bool,
    include_prereleases: bool,
) -> PortUpdateInfo {
    let mut info = PortUpdateInfo {
        port_id: port_id.to_string(),
        installed_version: installed_version.to_string(),
        latest_version: String::new(),
        has_update: false,
        is_installed,
        is_prerelease: false,
        discontinued: port_id == "vodka",
        download_url: String::new(),
        asset_name: String::new(),
        size_bytes: 0,
        sha256: String::new(),
        published_at: String::new(),
        release_url: String::new(),
        release_notes: String::new(),
        error: String::new(),
    };

    if info.discontinued {
        info.release_url = VODKA_STATUS_URL.to_string();
        return info;
    }
    if is_legacy_port(port_id) {
        return info;
    }

    let agent = http_agent();

    let result: Result<(String, String, String, u64, String, String, String, bool, String), String> =
        match port_id {
            "hustler" | "rdna" | "coroq" | "darner" | "bogdy" | "cnf" | "continued" => {
                let (origin, repo) = match port_id {
                    "hustler" => (GTA_HUB, HUSTLER_REPO),
                    "continued" => (GTA_HUB, CONTINUED_REPO),
                    "rdna" => (GTA_HUB, RDNA_REPO),
                    "coroq" => (GTA_HUB, COROQ_REPO),
                    "darner" => (GTA_HUB, DARNER_REPO),
                    "bogdy" => (BOGDY_ORIGIN, BOGDY_REPO),
                    _ => (LARPCITY_ORIGIN, LARPCITY_REPO),
                };
                let api = format!("{origin}/api/v1/repos/{repo}/releases?limit=10");
                agent
                    .get(&api)
                    .call()
                    .map_err(|e| format!("{} release API error: {}", port_display_name(port_id), e))
                    .and_then(|r| {
                        r.into_json::<Vec<GhRelease>>()
                            .map_err(|e| format!("{} release data error: {}", port_display_name(port_id), e))
                    })
                    .and_then(|rels| {
                        // The direct LarpCity adapter follows the stable Windows NVIDIA ZIP.
                        select_best_release(&agent, rels, port_id, "", include_prereleases && port_id != "cnf")
                    })
            }
            "lmb" | "suspect" | "tequila" | "vipt" => {
                let slug = match port_id {
                    "lmb" => LMB_REPO,
                    "tequila" => TEQUILA_REPO,
                    "vipt" => VIPT_REPO,
                    _ => SUSPECT_REPO,
                };
                // The releases list includes prereleases.
                let api = format!("https://api.github.com/repos/{}/releases?per_page=10", slug);
                let primary = agent
                    .get(&api)
                    .set("Accept", "application/vnd.github+json")
                    .call()
                    .map_err(|e| format!("GitHub API error: {}", e))
                    .and_then(|r| {
                        r.into_json::<Vec<GhRelease>>()
                            .map_err(|e| format!("GitHub JSON error: {}", e))
                    })
                    .and_then(|rels| {
                        select_best_release(
                            &agent,
                            rels,
                            port_id,
                            "",
                            include_prereleases,
                        )
                    });

                primary.or_else(|err| {
                    if matches!(port_id, "lmb" | "tequila") {
                        let mirror = if port_id == "lmb" { LMB_MIRROR } else { TEQUILA_MIRROR };
                        let api = format!("{GTA_HUB}/api/v1/repos/{mirror}/releases?limit=10");
                        return agent.get(&api).call()
                            .map_err(|e| format!("{err}; GTA HUB: {e}"))?
                            .into_json::<Vec<GhRelease>>()
                            .map_err(|e| format!("LMB mirror release data error: {e}"))
                            .and_then(|rels| select_best_release(&agent, rels, port_id, "", include_prereleases));
                    }
                    if port_id == "vipt" {
                        return github_release_via_redirect(&agent, slug, port_id)
                            .and_then(|(ver, url, name, size, hash, release_url)| {
                                if hash.len() != 64 {
                                    return Err("VIPT's published SHA-256 is unavailable.".to_string());
                                }
                                Ok((ver, url, name, size, hash, String::new(), release_url, false, String::new()))
                            });
                    }
                    Err(err)
                })
            }
            _ => Err("Unknown port id".to_string()),
        };

    match result {
        Ok((ver, dl_url, name, sz, sha, pub_at, rel_url, is_pre, notes)) => {
            info.latest_version = ver.clone();
            info.download_url = dl_url;
            info.asset_name = name;
            info.size_bytes = sz;
            info.sha256 = sha;
            info.published_at = pub_at;
            info.release_url = rel_url;
            info.is_prerelease = is_pre;
            info.release_notes = notes;
            info.has_update = is_installed && is_newer_version(installed_version, &ver);
        }
        Err(e) => {
            info.error = e;
        }
    }
    info
}

pub fn download_with_progress<F>(
    url: &str,
    dest: &Path,
    expected_bytes: u64,
    mut on_progress: F,
) -> Result<(u64, String), String>
where
    F: FnMut(u64, u64),
{
    let agent = ureq::AgentBuilder::new()
        .timeout_connect(std::time::Duration::from_secs(20))
        .timeout_read(std::time::Duration::from_secs(120))
        .user_agent(USER_AGENT)
        .build();

    let resp = agent
        .get(url)
        .call()
        .map_err(|e| format!("Download failed: {}", e))?;

    let total = resp
        .header("Content-Length")
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(expected_bytes);

    let mut reader = resp.into_reader();
    let mut out = File::create(dest).map_err(|e| format!("Failed creating download file: {}", e))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    let mut downloaded = 0u64;
    let mut last_emit = std::time::Instant::now();

    loop {
        let n = reader
            .read(&mut buf)
            .map_err(|e| format!("Network read error: {}", e))?;
        if n == 0 {
            break;
        }
        out.write_all(&buf[..n])
            .map_err(|e| format!("Disk write error: {}", e))?;
        hasher.update(&buf[..n]);
        downloaded += n as u64;
        if last_emit.elapsed().as_millis() >= 120 {
            on_progress(downloaded, total);
            last_emit = std::time::Instant::now();
        }
    }
    out.flush().map_err(|e| format!("Flush error: {}", e))?;
    on_progress(downloaded, total.max(downloaded));

    let digest = hex::encode(hasher.finalize());
    Ok((downloaded, digest))
}

fn safe_extract_port_zip(zip_path: &Path, dest: &Path) -> Result<(), String> {
    fs::create_dir_all(dest).map_err(|e| format!("Failed creating extract dir: {}", e))?;
    let f = File::open(zip_path).map_err(|e| format!("Cannot open ZIP: {}", e))?;
    let mut archive = ZipArchive::new(f).map_err(|e| format!("Corrupt ZIP archive: {}", e))?;

    let mut total_size = 0u64;
    for i in 0..archive.len() {
        let entry = archive
            .by_index(i)
            .map_err(|e| format!("ZIP index error: {}", e))?;
        let name = entry.name();
        if name.contains("..") || name.starts_with('/') || name.starts_with('\\') || name.contains(':') {
            return Err(format!("ZIP contains unsafe path: {}", name));
        }
        if let Some(mode) = entry.unix_mode() {
            if (mode & 0o170000) == 0o120000 {
                return Err("ZIP contains symlinks (blocked for safety).".to_string());
            }
        }
        total_size += entry.size();
        if total_size > 2 * 1024 * 1024 * 1024 {
            return Err("ZIP uncompressed contents exceed 2 GiB limit.".to_string());
        }
    }

    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("ZIP extract error: {}", e))?;
        let out_path = dest.join(entry.name().replace('/', "\\"));
        if entry.is_dir() {
            fs::create_dir_all(&out_path).map_err(|e| format!("mkdir failed: {}", e))?;
        } else {
            if let Some(p) = out_path.parent() {
                fs::create_dir_all(p).map_err(|e| format!("mkdir failed: {}", e))?;
            }
            let mut out = File::create(&out_path)
                .map_err(|e| format!("Failed writing {}: {}", out_path.display(), e))?;
            std::io::copy(&mut entry, &mut out)
                .map_err(|e| format!("Failed extracting {}: {}", out_path.display(), e))?;
        }
    }
    Ok(())
}

fn copy_dir_recursive(src: &Path, dst: &Path) -> Result<(), String> {
    if src.is_file() {
        if let Some(p) = dst.parent() {
            fs::create_dir_all(p).map_err(|e| format!("mkdir failed: {}", e))?;
        }
        fs::copy(src, dst).map_err(|e| format!("copy failed: {}", e))?;
        return Ok(());
    }
    fs::create_dir_all(dst).map_err(|e| format!("mkdir failed: {}", e))?;
    for entry in fs::read_dir(src).map_err(|e| format!("readdir failed: {}", e))?.flatten() {
        let sp = entry.path();
        let dp = dst.join(entry.file_name());
        if sp.is_dir() {
            copy_dir_recursive(&sp, &dp)?;
        } else if sp.is_file() {
            fs::copy(&sp, &dp).map_err(|e| format!("copy failed: {}", e))?;
        }
    }
    Ok(())
}

fn copy_vodka_backup_tree(src: &Path, dst: &Path) -> Result<(), String> {
    let meta = fs::symlink_metadata(src).map_err(|e| e.to_string())?;
    if meta.file_attributes() & 0x400 != 0 {
        return Err(format!("Backup skipped because the source contains a reparse point: {}", src.display()));
    }
    if meta.is_file() {
        return copy_dir_recursive(src, dst);
    }
    fs::create_dir_all(dst).map_err(|e| e.to_string())?;
    for entry in fs::read_dir(src).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        copy_vodka_backup_tree(&entry.path(), &dst.join(entry.file_name()))?;
    }
    Ok(())
}

pub fn migrate_vodka_to_continued(
    original: &PortProfile,
    target: &mut PortProfile,
    game: &Path,
) -> Result<PathBuf, String> {
    assert_no_game_running()?;
    let target_root = Path::new(&target.root);
    let game_dir = game.parent().ok_or_else(|| "Game folder missing.".to_string())?;
    let backup_dir = target_root.parent().ok_or_else(|| "Continued install folder missing.".to_string())?
        .join("vodka-backup");
    fs::create_dir(&backup_dir).map_err(|e| format!("Could not create the VODKA backup: {e}"))?;

    let title = "7952987A";
    let source_data = Path::new(&original.data).join(title);
    let target_data = target_root.join("data");
    if !original.data.is_empty() && source_data.is_dir() {
        let backup = backup_dir.join("data").join(title);
        copy_vodka_backup_tree(&source_data, &backup)?;
        copy_vodka_backup_tree(&backup, &target_data.join(title))?;
    }
    let old_root = Path::new(&original.root);
    for name in ["launcher-config.json", "bindings.ini"] {
        let from = old_root.join(name);
        if from.is_file() {
            copy_vodka_backup_tree(&from, &backup_dir.join(name))?;
            if name == "bindings.ini" {
                copy_dir_recursive(&backup_dir.join(name), &target_root.join(name))?;
            }
        }
    }
    if !backup_dir.join("launcher-config.json").is_file() {
        if let Some(roaming) = std::env::var_os("APPDATA") {
            let global = PathBuf::from(roaming).join("app.skuza.vodka").join("launcher-config.json");
            let is_original = fs::read(&global).ok()
                .and_then(|bytes| serde_json::from_slice::<serde_json::Value>(&bytes).ok())
                .and_then(|cfg| cfg["paths"]["larpExe"].as_str().map(PathBuf::from))
                .and_then(|exe| fs::canonicalize(exe).ok())
                .is_some_and(|exe| fs::canonicalize(old_root.join("vodka.exe")).ok().as_ref() == Some(&exe));
            if is_original {
                copy_vodka_backup_tree(&global, &backup_dir.join("launcher-config.json"))?;
            }
        }
    }
    let profile_json = serde_json::to_vec_pretty(original).map_err(|e| e.to_string())?;
    fs::write(backup_dir.join("vice-ports-profile.json"), profile_json).map_err(|e| e.to_string())?;
    target.data = target_data.to_string_lossy().into_owned();
    crate::launcher::seed_continued_config(target, game_dir)?;
    Ok(backup_dir)
}

pub fn install_or_update_port<F>(
    port_id: &str,
    profile: &mut PortProfile,
    game_exe: &str,
    include_prereleases: bool,
    mut on_progress: F,
) -> Result<String, String>
where
    F: FnMut(&str, u32),
{
    if port_id == "vodka" {
        return Err("VODKA is discontinued. Installed copies can still be launched.".to_string());
    }
    if is_legacy_port(port_id) {
        return Err("This port is available for existing installations only.".to_string());
    }
    assert_no_game_running()?;
    if game_exe.is_empty() || !Path::new(game_exe).is_file() {
        return Err("Select game_scarlett_master.exe first.".to_string());
    }

    on_progress("Checking latest release...", 5);
    let is_installed = !profile.root.is_empty() && find_port(Path::new(&profile.root), port_id).is_some();
    let release = check_port_update(port_id, &profile.version, is_installed, include_prereleases);
    if !release.error.is_empty() {
        return Err(release.error);
    }
    if is_installed && is_newer_version(&release.latest_version, &profile.version) {
        return Ok(format!(
            "{} v{} is newer than the selected release.",
            port_display_name(port_id), profile.version
        ));
    }
    if is_installed && !release.has_update && profile.version == release.latest_version {
        if test_port_files(port_id, &profile.root).is_ok() {
            return Ok(format!(
                "{} v{} is already up to date.",
                port_display_name(port_id),
                profile.version
            ));
        }
    }

    let legacy = root_state_dir().join("Ports").to_string_lossy().to_string();
    let install_base = if !profile.install_base.is_empty() && profile.install_base != legacy {
        PathBuf::from(&profile.install_base)
    } else {
        get_adjacent_install_base(game_exe)
    };

    let nonce = format!(
        "{:08x}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() as u32)
            .unwrap_or(1)
    );
    let work = install_base.join(format!("{}-{}-{}", port_id, release.latest_version, nonce));
    fs::create_dir_all(&work).map_err(|e| format!("Failed creating install dir: {}", e))?;
    let is_exe_asset = release.asset_name.to_ascii_lowercase().ends_with(".exe");
    let extract_dir = work.join("package");
    let dl_path = if is_exe_asset {
        fs::create_dir_all(&extract_dir).map_err(|e| format!("Failed creating package dir: {}", e))?;
        extract_dir.join(&release.asset_name)
    } else {
        work.join("download.zip")
    };

    on_progress(
        &format!(
            "Downloading {} v{}...",
            port_display_name(port_id),
            release.latest_version
        ),
        10,
    );

    let (dl_bytes, actual_sha) = download_with_progress(
        &release.download_url,
        &dl_path,
        release.size_bytes,
        |done, total| {
            let pct = if total > 0 {
                10 + ((done as f64 / total as f64) * 55.0) as u32
            } else {
                35
            };
            let mb_done = done as f64 / 1_048_576.0;
            let mb_tot = total as f64 / 1_048_576.0;
            let msg = if total > 0 {
                format!(
                    "Downloading {} v{} ({:.1} / {:.1} MB)...",
                    port_display_name(port_id),
                    release.latest_version,
                    mb_done,
                    mb_tot
                )
            } else {
                format!(
                    "Downloading {} v{} ({:.1} MB)...",
                    port_display_name(port_id),
                    release.latest_version,
                    mb_done
                )
            };
            on_progress(&msg, pct.min(65));
        },
    )?;

    if release.size_bytes > 0 && dl_bytes != release.size_bytes {
        let _ = fs::remove_file(&dl_path);
        return Err("Downloaded file size does not match release metadata.".to_string());
    }
    if !release.sha256.is_empty() && !actual_sha.eq_ignore_ascii_case(&release.sha256) {
        let _ = fs::remove_file(&dl_path);
        return Err("SHA-256 checksum mismatch! Update aborted.".to_string());
    }

    if !is_exe_asset {
        on_progress("Extracting package safely...", 70);
        safe_extract_port_zip(&dl_path, &extract_dir)?;
        let _ = fs::remove_file(&dl_path);
    }

    let new_root = find_installed_package(&extract_dir, port_id)
        .ok_or_else(|| "Release package does not contain the expected port executable.".to_string())?;
    let new_root = strip_verbatim_prefix(new_root);
    if port_id == "continued" && !profile.root.is_empty() {
        let previous = Path::new(&profile.root);
        if profile.data.is_empty() && previous.join("data").is_dir() {
            profile.data = previous.join("data").to_string_lossy().into_owned();
        }
        let config = previous.join("launcher-config.json");
        if config.is_file() && !new_root.join("launcher-config.json").exists() {
            let mut settings: serde_json::Value = serde_json::from_slice(
                &fs::read(&config).map_err(|e| e.to_string())?
            ).map_err(|e| e.to_string())?;
            settings["paths"]["larpExe"] = serde_json::json!(new_root.join("vodka-continued.exe"));
            let bytes = serde_json::to_vec_pretty(&settings).map_err(|e| e.to_string())?;
            fs::write(new_root.join("launcher-config.json"), bytes).map_err(|e| e.to_string())?;
        }
    }
    if port_id == "vipt" && !profile.root.is_empty() {
        for item in ["config.json", "data", "settings-backup"] {
            let from = Path::new(&profile.root).join(item);
            let to = new_root.join(item);
            if from.exists() && !to.exists() {
                copy_dir_recursive(&from, &to)?;
            }
        }
    }

    // Carry over optional runtimes for VODKA / Darner
    if port_id == "darner" && !profile.root.is_empty() {
        let old_root = Path::new(&profile.root);
        for item in ["D3D12", "dlss", "fsr", "streamline", "mfg", "dlss5-compat", "shader-replace", "SDL3.dll"] {
            let src = old_root.join(item);
            let dst = new_root.join(item);
            if src.exists() && !dst.exists() {
                let _ = copy_dir_recursive(&src, &dst);
            }
        }
    }

    // VODKA: carry over runtimes & run get-runtimes.ps1 (including Streamline + MFG for native DLSS FG!)
    if port_id == "vodka" {
        on_progress("Preparing VODKA runtimes (D3D12, DLSS, Streamline, MFG, FSR, SDL3)...", 78);
        if !profile.root.is_empty() {
            let old_root = Path::new(&profile.root);
            for item in [
                "D3D12",
                "dlss",
                "dlss-int8",
                "fsr",
                "xess",
                "streamline",
                "mfg",
                "SDL3.dll",
                "sdl3-license.txt",
            ] {
                let src = old_root.join(item);
                let dst = new_root.join(item);
                if src.exists() && !dst.exists() {
                    let _ = copy_dir_recursive(&src, &dst);
                }
            }
        }
        let _ = run_vodka_get_runtimes(
            &new_root,
            &["D3D12", "DLSS", "Streamline", "MFG", "FSR", "SDL3"],
        );
    }

    test_port_files(port_id, &new_root.to_string_lossy())?;

    // Windows Defender scan
    on_progress("Running Windows Defender scan...", 88);
    let defender = PathBuf::from(
        std::env::var_os("ProgramFiles").unwrap_or_else(|| "C:\\Program Files".into()),
    )
    .join("Windows Defender")
    .join("MpCmdRun.exe");
    if defender.is_file() {
        let status = Command::new(&defender)
            .args([
                "-Scan",
                "-ScanType",
                "3",
                "-File",
                &new_root.to_string_lossy(),
            ])
            .creation_flags(CREATE_NO_WINDOW)
            .status();
        if let Ok(st) = status {
            if !st.success() {
                return Err("Windows Defender scan did not complete cleanly.".to_string());
            }
        }
    }

    if profile.offline {
        let _ = enable_firewall_block(&get_port_exe(port_id, &new_root.to_string_lossy()));
    }

    // Preserve saves & cache
    on_progress("Preserving saves & shader cache...", 94);
    let target_data = install_base.join("Data").join(port_id);
    if !profile.data.is_empty()
        && Path::new(&profile.data) != target_data
        && Path::new(&profile.data).is_dir()
        && !target_data.exists()
    {
        copy_dir_recursive(Path::new(&profile.data), &target_data)?;
    }

    if !uses_native_launcher(port_id) && (profile.data.is_empty() || !Path::new(&profile.data).exists()) {
        profile.data = target_data.to_string_lossy().to_string();
    }
    if !uses_native_launcher(port_id) && profile.cache.is_empty() {
        profile.cache = root_state_dir()
            .join("Cache")
            .join(port_id)
            .to_string_lossy()
            .to_string();
    }
    profile.root = new_root.to_string_lossy().to_string();
    profile.version = release.latest_version.clone();
    profile.install_base = install_base.to_string_lossy().to_string();
    let _ = fs::write(work.join("vice-ports.version"), &release.latest_version);

    on_progress("Done!", 100);
    let verified = if !release.sha256.is_empty() {
        "SHA-256 verified"
    } else {
        "HTTPS + Defender verified"
    };
    Ok(format!(
        "{} v{} ready ({}).",
        port_display_name(port_id),
        release.latest_version,
        verified
    ))
}

pub fn check_launcher_update() -> LauncherUpdateInfo {
    let mut info = LauncherUpdateInfo {
        current_version: APP_VERSION.to_string(),
        latest_version: APP_VERSION.to_string(),
        has_update: false,
        download_url: String::new(),
        asset_name: String::new(),
        size_bytes: 0,
        sha256: String::new(),
        release_notes: String::new(),
        release_url: format!("https://github.com/{}/releases", LAUNCHER_REPO),
        error: String::new(),
    };

    let agent = http_agent();
    let api = format!("https://api.github.com/repos/{}/releases/latest", LAUNCHER_REPO);

    let resp = agent
        .get(&api)
        .set("Accept", "application/vnd.github+json")
        .call();

    match resp {
        Ok(r) => match r.into_json::<GhRelease>() {
            Ok(rel) => {
                let ver = rel
                    .tag_name
                    .trim_start_matches(|c| c == 'v' || c == 'V')
                    .to_string();
                let asset = rel.assets.iter().find(|a| {
                    let low = a.name.to_ascii_lowercase();
                    low.ends_with(".exe") && (low.contains("vice") || low.contains("port"))
                });
                if let Some(a) = asset {
                    let mut sha = a
                        .digest
                        .as_deref()
                        .unwrap_or("")
                        .trim_start_matches("sha256:")
                        .to_string();
                    if sha.is_empty() {
                        if let Some(sums) = rel
                            .assets
                            .iter()
                            .find(|x| x.name.eq_ignore_ascii_case("SHA256SUMS.txt"))
                        {
                            sha = fetch_sha256_from_sums_url(
                                &agent,
                                &sums.browser_download_url,
                                &a.name,
                            );
                        }
                    }
                    info.latest_version = ver.clone();
                    info.has_update = is_newer_version(APP_VERSION, &ver);
                    info.download_url = a.browser_download_url.clone();
                    info.asset_name = a.name.clone();
                    info.size_bytes = a.size;
                    info.sha256 = sha;
                    info.release_notes = rel.body.unwrap_or_default();
                    info.release_url = rel.html_url;
                } else {
                    info.latest_version = ver;
                }
            }
            Err(e) => info.error = format!("Invalid release payload: {}", e),
        },
        Err(ureq::Error::Status(404, _)) => {
            // No release published yet — not an error
            info.has_update = false;
        }
        Err(_) => {
            // Fallback to HTML redirect (avoids GitHub 403/429 unauthenticated API rate limit)
            match github_release_via_redirect(&agent, LAUNCHER_REPO, "launcher") {
                Ok((ver, dl_url, asset_name, sz, sha, rel_url)) => {
                    info.latest_version = ver.clone();
                    info.has_update = is_newer_version(APP_VERSION, &ver);
                    info.download_url = dl_url;
                    info.asset_name = asset_name;
                    info.size_bytes = sz;
                    info.sha256 = sha;
                    info.release_url = rel_url;
                }
                Err(e) => {
                    info.error = format!("Could not check launcher update: {}", e);
                }
            }
        }
    }

    info
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum LauncherUpdateOutcome {
    Restarting,
    NeedsElevation {
        target_dir: String,
        target_exe: String,
        already_elevated: bool,
    },
}

/// Checks whether the current process can create & delete files in `dir`.
pub fn can_write_dir(dir: &Path) -> bool {
    let probe = dir.join(format!(".vp_write_probe_{}.tmp", std::process::id()));
    match File::create(&probe) {
        Ok(mut f) => {
            let ok = f.write_all(b"1").is_ok();
            drop(f);
            let _ = fs::remove_file(&probe);
            ok
        }
        Err(_) => false,
    }
}

/// Returns true if the current Windows process is running elevated (Administrator).
pub fn is_process_elevated() -> bool {
    unsafe {
        #[link(name = "kernel32")]
        extern "system" {
            fn GetCurrentProcess() -> isize;
            fn CloseHandle(h: isize) -> i32;
        }
        #[link(name = "advapi32")]
        extern "system" {
            fn OpenProcessToken(proc_handle: isize, desired_access: u32, token: *mut isize) -> i32;
            fn GetTokenInformation(
                token: isize,
                info_class: u32,
                info: *mut std::ffi::c_void,
                info_len: u32,
                return_len: *mut u32,
            ) -> i32;
        }
        const TOKEN_QUERY: u32 = 0x0008;
        const TOKEN_ELEVATION: u32 = 20;
        let mut token: isize = 0;
        if OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &mut token) == 0 {
            return false;
        }
        let mut elevation: u32 = 0;
        let mut ret_len: u32 = 0;
        let ok = GetTokenInformation(
            token,
            TOKEN_ELEVATION,
            (&mut elevation as *mut u32).cast(),
            std::mem::size_of::<u32>() as u32,
            &mut ret_len,
        );
        CloseHandle(token);
        ok != 0 && elevation != 0
    }
}

/// Relaunches the current VicePorts.exe elevated via Windows UAC (`ShellExecuteW` "runas").
pub fn relaunch_as_admin(auto_update: bool) -> Result<(), String> {
    let current_exe = std::env::current_exe()
        .map_err(|e| format!("Cannot locate current executable: {}", e))?;
    let exe_dir = current_exe
        .parent()
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."));

    let verb_w: Vec<u16> = "runas\0".encode_utf16().collect();
    let file_w: Vec<u16> = format!("{}\0", current_exe.to_string_lossy())
        .encode_utf16()
        .collect();
    let params_str = if auto_update { "--auto-update" } else { "" };
    let params_w: Vec<u16> = format!("{}\0", params_str).encode_utf16().collect();
    let dir_w: Vec<u16> = format!("{}\0", exe_dir.to_string_lossy())
        .encode_utf16()
        .collect();

    let hinst = unsafe {
        #[link(name = "shell32")]
        extern "system" {
            fn ShellExecuteW(
                hwnd: isize,
                lp_operation: *const u16,
                lp_file: *const u16,
                lp_parameters: *const u16,
                lp_directory: *const u16,
                n_show_cmd: i32,
            ) -> isize;
        }
        const SW_SHOWNORMAL: i32 = 1;
        ShellExecuteW(
            0,
            verb_w.as_ptr(),
            file_w.as_ptr(),
            if params_str.is_empty() {
                std::ptr::null()
            } else {
                params_w.as_ptr()
            },
            dir_w.as_ptr(),
            SW_SHOWNORMAL,
        )
    };

    if hinst > 32 {
        Ok(())
    } else {
        Err("UAC elevation was cancelled or denied by Windows.".to_string())
    }
}

/// Download the new launcher EXE, verify SHA-256, and schedule an atomic self-replace + restart.
/// If the launcher sits in a protected folder without write permission, returns `NeedsElevation`
/// instead of failing with Access Denied.
pub fn apply_launcher_update<F>(
    download_url: &str,
    expected_sha256: &str,
    expected_bytes: u64,
    mut on_progress: F,
) -> Result<LauncherUpdateOutcome, String>
where
    F: FnMut(&str, u32),
{
    let current_exe = std::env::current_exe()
        .map_err(|e| format!("Cannot locate current executable: {}", e))?;
    let dir = current_exe
        .parent()
        .ok_or_else(|| "Invalid executable path".to_string())?;

    if !can_write_dir(dir) {
        return Ok(LauncherUpdateOutcome::NeedsElevation {
            target_dir: dir.to_string_lossy().to_string(),
            target_exe: current_exe.to_string_lossy().to_string(),
            already_elevated: is_process_elevated(),
        });
    }

    let updates_dir = root_state_dir().join("updates");
    fs::create_dir_all(&updates_dir)
        .map_err(|e| format!("Failed creating staging folder: {}", e))?;
    let staged = updates_dir.join("VicePorts.exe.new");

    on_progress("Downloading Vice Ports update...", 10);
    let (_, actual_sha) = download_with_progress(download_url, &staged, expected_bytes, |done, tot| {
        let pct = if tot > 0 {
            10 + ((done as f64 / tot as f64) * 80.0) as u32
        } else {
            50
        };
        on_progress("Downloading Vice Ports update...", pct.min(90));
    })?;

    if !expected_sha256.is_empty() && !actual_sha.eq_ignore_ascii_case(expected_sha256) {
        let _ = fs::remove_file(&staged);
        return Err("Launcher update SHA-256 verification failed!".to_string());
    }

    on_progress("Applying update and restarting...", 96);

    let pid = std::process::id();
    let cur_str = current_exe.to_string_lossy().replace('\'', "''");
    let new_str = staged.to_string_lossy().replace('\'', "''");
    let ps_script = format!(
        "Start-Sleep -Milliseconds 350; \
         for ($i=0; $i -lt 40; $i++) {{ if (-not (Get-Process -Id {pid} -ErrorAction SilentlyContinue)) {{ break }}; Start-Sleep -Milliseconds 250 }}; \
         Copy-Item -LiteralPath '{new_str}' -Destination '{cur_str}' -Force; \
         Remove-Item -LiteralPath '{new_str}' -Force -ErrorAction SilentlyContinue; \
         Start-Process -FilePath '{cur_str}'"
    );

    Command::new("powershell.exe")
        .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &ps_script])
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .map_err(|e| format!("Failed launching updater helper: {}", e))?;

    Ok(LauncherUpdateOutcome::Restarting)
}

/// Fallback for protected folders when the user declines Admin elevation:
/// downloads & verifies the new VicePorts.exe into `%LOCALAPPDATA%\Vice Ports\updates\VicePorts.exe`
/// and opens both the downloaded file and the target folder in Windows Explorer for manual replacement.
pub fn download_launcher_update_manual<F>(
    download_url: &str,
    expected_sha256: &str,
    expected_bytes: u64,
    mut on_progress: F,
) -> Result<(String, String), String>
where
    F: FnMut(&str, u32),
{
    let current_exe = std::env::current_exe()
        .map_err(|e| format!("Cannot locate current executable: {}", e))?;
    let target_dir = current_exe
        .parent()
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_default();

    let updates_dir = root_state_dir().join("updates");
    fs::create_dir_all(&updates_dir)
        .map_err(|e| format!("Failed creating updates folder: {}", e))?;
    let dest = updates_dir.join("VicePorts.exe");

    on_progress("Downloading VicePorts.exe for manual replace...", 10);
    let (_, actual_sha) = download_with_progress(download_url, &dest, expected_bytes, |done, tot| {
        let pct = if tot > 0 {
            10 + ((done as f64 / tot as f64) * 85.0) as u32
        } else {
            50
        };
        on_progress("Downloading VicePorts.exe for manual replace...", pct.min(95));
    })?;

    if !expected_sha256.is_empty() && !actual_sha.eq_ignore_ascii_case(expected_sha256) {
        let _ = fs::remove_file(&dest);
        return Err("SHA-256 verification failed for downloaded VicePorts.exe!".to_string());
    }

    on_progress("Download verified! Opening folders...", 100);
    let dest_str = dest.to_string_lossy().to_string();
    let _ = Command::new("explorer.exe")
        .arg(format!("/select,{}", dest_str))
        .spawn();
    if !target_dir.is_empty() {
        let _ = Command::new("explorer.exe").arg(&target_dir).spawn();
    }
    Ok((dest_str, target_dir))
}

/// Runs VODKA's `scripts\get-runtimes.ps1` via PowerShell `-Command` with a real `@(...)` array
/// so Windows PowerShell 5.1 `[ValidateSet]` binds each component properly.
pub fn run_vodka_get_runtimes(port_root: &Path, components: &[&str]) -> Result<String, String> {
    let rt_script = port_root.join("scripts").join("get-runtimes.ps1");
    if !rt_script.is_file() {
        return Err(format!(
            "Runtime script not found: {}",
            rt_script.display()
        ));
    }

    let safe_script = rt_script.to_string_lossy().replace('\'', "''");
    let safe_dest = port_root.to_string_lossy().replace('\'', "''");

    let run_once = |comps: &[&str]| -> Result<std::process::Output, String> {
        let arr = comps
            .iter()
            .map(|c| format!("'{}'", c.replace('\'', "''")))
            .collect::<Vec<_>>()
            .join(",");
        let cmd = format!(
            "& '{safe_script}' -Destination '{safe_dest}' -Components @({arr}); exit $LASTEXITCODE"
        );
        Command::new("powershell.exe")
            .args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", &cmd])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .map_err(|e| format!("Failed running get-runtimes.ps1: {}", e))
    };

    let out = run_once(components)?;
    if out.status.success() {
        return Ok(String::from_utf8_lossy(&out.stdout).trim().to_string());
    }

    // Fallback for older VODKA scripts that did not include MFG in ValidateSet
    let stderr = String::from_utf8_lossy(&out.stderr).to_string();
    if components.contains(&"MFG") && stderr.contains("ValidateSet") {
        let reduced: Vec<&str> = components.iter().copied().filter(|&c| c != "MFG").collect();
        if !reduced.is_empty() {
            let out2 = run_once(&reduced)?;
            if out2.status.success() {
                return Ok(String::from_utf8_lossy(&out2.stdout).trim().to_string());
            }
            let err2 = String::from_utf8_lossy(&out2.stderr).trim().to_string();
            return Err(if err2.is_empty() {
                "Runtime download failed.".to_string()
            } else {
                err2
            });
        }
    }

    let err = stderr.trim().to_string();
    Err(if err.is_empty() {
        format!(
            "get-runtimes.ps1 exited with code {}.",
            out.status.code().unwrap_or(1)
        )
    } else {
        err
    })
}

/// Download/verify all recommended runtimes for an already-installed port (e.g. VODKA Streamline + MFG + DLSS + FSR + D3D12 + SDL3).
pub fn repair_port_runtimes<F>(
    port_id: &str,
    port_root: &str,
    mut on_progress: F,
) -> Result<String, String>
where
    F: FnMut(&str, u32),
{
    assert_no_game_running()?;
    if port_root.is_empty() {
        return Err("Select or download the port folder first.".to_string());
    }
    let root = Path::new(port_root);
    if !root.is_dir() {
        return Err(format!("Port folder does not exist: {}", port_root));
    }

    match port_id {
        "vodka" => {
            on_progress(
                "Verifying & downloading VODKA runtimes (D3D12, DLSS, Streamline, MFG, FSR, SDL3)...",
                20,
            );
            run_vodka_get_runtimes(
                root,
                &["D3D12", "DLSS", "Streamline", "MFG", "FSR", "SDL3"],
            )?;
            on_progress("Runtimes verified!", 100);
            Ok("VODKA runtimes verified (D3D12, DLSS, Streamline, MFG, FSR, SDL3).".to_string())
        }
        "darner" => {
            let exe = get_port_exe("darner", port_root);
            if !exe.is_file() {
                return Err("darner.exe not found.".to_string());
            }
            on_progress("Checking Darner runtimes...", 30);
            let _ = Command::new(&exe)
                .args(["get-dlss"])
                .current_dir(root)
                .creation_flags(CREATE_NO_WINDOW)
                .status();
            on_progress("Done!", 100);
            Ok("Darner runtimes checked.".to_string())
        }
        _ => Err(format!(
            "{} bundles its own runtimes. Use 'Update port' to reinstall cleanly.",
            port_display_name(port_id)
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::{check_port_update, download_with_progress, is_newer_version, safe_extract_port_zip};
    use crate::{config::find_installed_package, launcher::test_port_files};
    use std::fs;

    #[test]
    #[ignore = "Downloads the current Hustler release from GTA HUB"]
    fn verifies_and_extracts_live_hustler_package() {
        verify_live_package("hustler");
    }

    #[test]
    #[ignore = "Downloads the current full LMB release"]
    fn verifies_and_extracts_live_lmb_package() {
        verify_live_package("lmb");
    }

    #[test]
    fn discontinued_vodka_has_no_update_or_download() {
        let release = check_port_update("vodka", "0.9.2", true, true);
        assert!(release.discontinued && release.is_installed);
        assert!(!release.has_update && release.download_url.is_empty());
        assert_eq!(release.release_url, crate::config::VODKA_STATUS_URL);
    }

    #[test]
    #[ignore = "Downloads the newly supported Windows packages"]
    fn verifies_ranked_windows_releases() {
        for id in ["bogdy", "coroq", "suspect", "rdna", "darner", "cnf"] {
            eprintln!("Checking {id}");
            verify_live_package(id);
        }
    }

    #[test]
    fn vodka_backup_has_independent_save_copies() {
        use super::copy_vodka_backup_tree;
        let work = std::env::temp_dir().join(format!("viceports-vodka-backup-{}", std::process::id()));
        fs::create_dir(&work).unwrap();
        let source = work.join("vodka");
        let backup = work.join("backup");
        let target = work.join("continued");
        fs::create_dir_all(source.join("saves")).unwrap();
        fs::write(source.join("saves").join("slot"), "original").unwrap();
        let result = (|| -> Result<(), String> {
            copy_vodka_backup_tree(&source, &backup)?;
            copy_vodka_backup_tree(&backup, &target)?;
            fs::write(target.join("saves").join("slot"), "migrated").map_err(|e| e.to_string())?;
            for dir in [&source, &backup] {
                if fs::read_to_string(dir.join("saves").join("slot")).map_err(|e| e.to_string())? != "original" {
                    return Err("Continued modified an original save or its backup.".to_string());
                }
            }
            Ok(())
        })();
        fs::remove_dir_all(&work).unwrap();
        result.unwrap();
    }

    #[test]
    #[ignore = "Downloads the new VODKA fork packages"]
    fn verifies_vodka_fork_packages() {
        for id in ["continued", "tequila", "vipt"] {
            eprintln!("Checking {id}");
            verify_live_package(id);
        }
    }

    fn verify_live_package(id: &str) {
        let release = check_port_update(id, "", false, false);
        assert!(release.error.is_empty(), "{}", release.error);
        assert_eq!(release.sha256.len(), 64);

        let nonce = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let work = std::env::temp_dir().join(format!("{id}-viceports-check-{nonce}"));
        fs::create_dir(&work).unwrap();
        let result = (|| -> Result<(), String> {
            let package = work.join("package");
            let is_exe = release.asset_name.ends_with(".exe");
            let archive = if is_exe {
                fs::create_dir(&package).map_err(|e| e.to_string())?;
                package.join(&release.asset_name)
            } else {
                work.join("download.zip")
            };
            let (size, sha) = download_with_progress(
                &release.download_url, &archive, release.size_bytes, |_, _| {},
            )?;
            if (release.size_bytes > 0 && size != release.size_bytes) || !sha.eq_ignore_ascii_case(&release.sha256) {
                return Err("The download did not match the release metadata.".to_string());
            }
            if !is_exe {
                safe_extract_port_zip(&archive, &package)?;
            }
            let root = find_installed_package(&package, id)
                .ok_or_else(|| "The port binaries were not detected.".to_string())?;
            if id == "rdna" {
                assert!(crate::config::find_port(&root, "vodka").is_none());
            }
            if id == "lmb" {
                assert!(crate::config::find_port(&root, "cnf").is_none());
                assert_eq!(crate::config::get_port_version(id, &root), release.latest_version);
            }
            test_port_files(id, &root.to_string_lossy())
        })();
        fs::remove_dir_all(&work).unwrap();
        result.unwrap();
    }

    #[test]
    fn compares_semver_and_rc_prereleases_properly() {
        assert!(is_newer_version("0.8.1", "0.9.0-rc.4"));
        assert!(is_newer_version("0.9.0-rc.2", "0.9.0-rc.4"));
        assert!(is_newer_version("0.9.0-rc.4", "0.9.0"));
        assert!(!is_newer_version("0.9.0-rc.4", "0.9.0-rc.4"));
        assert!(!is_newer_version("0.9.0", "0.9.0-rc.4"));
        assert!(!is_newer_version("0.9.0-rc.4", "0.8.1"));
        assert!(is_newer_version("2026.12.13.01", "2026.12.13.02"));
        assert!(is_newer_version("0.4", "0.4.1"));
    }
}
