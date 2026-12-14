use serde::{Deserialize, Serialize};
use std::collections::HashSet;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonitorInfo {
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub refresh_hz: u32,
    pub primary: bool,
    pub ultrawide: bool,
    pub aspect: String,
    pub resolution: String,
}

fn format_aspect(w: u32, h: u32) -> String {
    if h == 0 {
        return "16:9".to_string();
    }
    let r = w as f64 / h as f64;
    if (r - 32.0 / 9.0).abs() < 0.15 {
        "32:9".to_string()
    } else if (r - 21.0 / 9.0).abs() < 0.15 {
        "21:9".to_string()
    } else if (r - 16.0 / 9.0).abs() < 0.08 {
        "16:9".to_string()
    } else if (r - 16.0 / 10.0).abs() < 0.08 {
        "16:10".to_string()
    } else if (r - 4.0 / 3.0).abs() < 0.08 {
        "4:3".to_string()
    } else if r < 1.0 {
        "Portrait".to_string()
    } else {
        format!("{:.2}:1", r)
    }
}

pub fn detect_monitors() -> Vec<MonitorInfo> {
    let mut monitors = Vec::new();
    let mut seen_res = HashSet::new();

    unsafe {
        use windows_sys::Win32::Graphics::Gdi::{
            EnumDisplayDevicesW, EnumDisplaySettingsW, DEVMODEW, DISPLAY_DEVICEW,
            DISPLAY_DEVICE_ACTIVE, DISPLAY_DEVICE_PRIMARY_DEVICE, ENUM_CURRENT_SETTINGS,
        };

        let mut dev_idx: u32 = 0;
        loop {
            let mut dd: DISPLAY_DEVICEW = std::mem::zeroed();
            dd.cb = std::mem::size_of::<DISPLAY_DEVICEW>() as u32;
            if EnumDisplayDevicesW(std::ptr::null(), dev_idx, &mut dd, 0) == 0 {
                break;
            }
            dev_idx += 1;

            if (dd.StateFlags & DISPLAY_DEVICE_ACTIVE) == 0 {
                continue;
            }
            let primary = (dd.StateFlags & DISPLAY_DEVICE_PRIMARY_DEVICE) != 0;

            let mut dm: DEVMODEW = std::mem::zeroed();
            dm.dmSize = std::mem::size_of::<DEVMODEW>() as u16;
            if EnumDisplaySettingsW(dd.DeviceName.as_ptr(), ENUM_CURRENT_SETTINGS, &mut dm) == 0 {
                continue;
            }

            let w = dm.dmPelsWidth;
            let h = dm.dmPelsHeight;
            let hz = dm.dmDisplayFrequency;
            if w < 640 || h < 480 {
                continue;
            }

            let name_len = dd
                .DeviceName
                .iter()
                .position(|&c| c == 0)
                .unwrap_or(dd.DeviceName.len());
            let dev_name = String::from_utf16_lossy(&dd.DeviceName[..name_len])
                .trim_start_matches(r"\\.\")
                .to_string();

            let res_str = format!("{}x{}", w, h);
            let ultrawide = (w as f64 / h as f64) > 1.9;
            let key = (res_str.clone(), primary);
            if seen_res.insert(key) {
                monitors.push(MonitorInfo {
                    name: dev_name,
                    width: w,
                    height: h,
                    refresh_hz: hz,
                    primary,
                    ultrawide,
                    aspect: format_aspect(w, h),
                    resolution: res_str,
                });
            }
        }
    }

    // Sort primary monitor first, then by pixel count descending
    monitors.sort_by(|a, b| {
        b.primary
            .cmp(&a.primary)
            .then_with(|| (b.width * b.height).cmp(&(a.width * a.height)))
    });

    monitors
}
