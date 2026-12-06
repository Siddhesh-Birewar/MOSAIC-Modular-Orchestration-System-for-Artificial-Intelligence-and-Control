use std::{
    io::{BufRead, BufReader},
    process::{Child, Command, Stdio},
    sync::mpsc,
    time::Duration,
};
use tauri::{
    webview::{NewWindowResponse, PermissionResponse},
    WebviewUrl, WebviewWindowBuilder,
};

const FRONTEND_ORIGIN: &str = "http://127.0.0.1:3162";

fn allowed_navigation(url: &tauri::Url) -> bool {
    url.scheme() == "http"
        && url.host_str() == Some("127.0.0.1")
        && url.port_or_known_default() == Some(3162)
        && url.username().is_empty()
        && url.password().is_none()
}

#[cfg(debug_assertions)]
fn start_managed_fixture() -> Result<(Child, mpsc::Receiver<String>), &'static str> {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .ok_or("fixture_root_missing")?;
    let script = root.join("scripts/acceptance/i11_native_services.py");
    let python = std::path::Path::new("/private/tmp/mosaic-i01-venv/bin/python");
    if !script.is_file() || !python.is_file() {
        return Err("fixture_runtime_missing");
    }
    let mut child = Command::new(python)
        .arg(script)
        .current_dir(root)
        .env_clear()
        .env("PATH", "/usr/bin:/bin:/opt/homebrew/bin")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "fixture_spawn_failed")?;
    let stdout = if let Some(stdout) = child.stdout.take() {
        stdout
    } else {
        let _ = child.kill();
        let _ = child.wait();
        return Err("fixture_pipe_missing");
    };
    let (sender, receiver) = mpsc::channel();
    std::thread::spawn(move || {
        for line in BufReader::new(stdout).lines() {
            let Ok(line) = line else { break };
            if line == "READY"
                || line == "SERVICE_EXIT backend"
                || line == "SERVICE_EXIT frontend"
                || line.starts_with("STARTUP_FAILED ")
            {
                if sender.send(line).is_err() {
                    break;
                }
            }
        }
    });
    match receiver.recv_timeout(Duration::from_secs(40)) {
        Ok(line) if line == "READY" => Ok((child, receiver)),
        Ok(line) if line == "STARTUP_FAILED port_occupied" => {
            let _ = child.wait();
            Err("port_occupied")
        }
        Ok(line) if line == "STARTUP_FAILED prerequisites" => {
            let _ = child.wait();
            Err("fixture_prerequisites_missing")
        }
        _ => {
            let _ = child.kill();
            let _ = child.wait();
            Err("fixture_readiness_failed")
        }
    }
}

fn main() {
    #[cfg(not(debug_assertions))]
    {
        eprintln!("native_release_disabled_until_service_security_review");
        std::process::exit(1);
    }
    #[cfg(debug_assertions)]
    let (mut managed_child, service_events) =
        if std::env::var_os("MOSAIC_NATIVE_MANAGED_FIXTURE").is_some() {
            match start_managed_fixture() {
                Ok((child, events)) => (Some(child), Some(events)),
                Err(reason) => {
                    eprintln!("native_startup_failed {reason}");
                    std::process::exit(1);
                }
            }
        } else {
            (None, None)
        };
    #[cfg(not(debug_assertions))]
    let service_events: Option<mpsc::Receiver<String>> = None;
    let frontend_url = FRONTEND_ORIGIN
        .parse()
        .expect("fixed native URL must parse");

    let outcome = tauri::Builder::default()
        .setup(move |app| {
            let mut builder =
                WebviewWindowBuilder::new(app, "main", WebviewUrl::External(frontend_url))
                    .initialization_script(include_str!("../scripts/native-visibility.js"))
                    .title(if service_events.is_some() {
                        "MOSAIC — Disposable Fixture"
                    } else {
                        "MOSAIC — Native Feasibility"
                    })
                    .inner_size(1440.0, 900.0)
                    .min_inner_size(800.0, 600.0)
                    .content_protected(false)
                    .on_navigation(allowed_navigation)
                    .on_new_window(|_, _| NewWindowResponse::Deny)
                    .on_permission_request(|_, _| PermissionResponse::Deny)
                    .on_download(|_, _| false);
            if std::env::var_os("MOSAIC_NATIVE_FRAME_PROBE").is_some() {
                builder = builder
                    .initialization_script(include_str!("../scripts/frame-probe.js"))
                    .on_document_title_changed(|_, title| {
                        if let Some(sample) = title.strip_prefix("MOSAIC_PROBE ") {
                            if sample
                                .chars()
                                .all(|ch| ch.is_ascii_digit() || ch == ',' || ch == '.')
                            {
                                eprintln!("native_frame_probe {sample}");
                            }
                        }
                    });
            }
            if std::env::var_os("MOSAIC_NATIVE_START_ORB_PROBE").is_some() {
                builder =
                    builder.initialization_script(include_str!("../scripts/initial-orb-probe.js"));
            }
            match std::env::var("MOSAIC_NATIVE_PROFILE").as_deref() {
                Ok("halo-only") => {
                    builder = builder
                        .initialization_script(include_str!("../scripts/hide-face-probe.js"));
                }
                Ok("face-only") => {
                    builder = builder
                        .initialization_script(include_str!("../scripts/hide-halo-probe.js"));
                }
                _ => {}
            }
            if std::env::var_os("MOSAIC_NATIVE_LIFECYCLE_PROBE").is_some() {
                builder = builder
                    .initialization_script(include_str!("../scripts/lifecycle-probe.js"))
                    .on_document_title_changed(|_, title| {
                        if let Some(sample) = title.strip_prefix("MOSAIC_LIFECYCLE ") {
                            if sample.chars().all(|ch| ch.is_ascii_digit() || ch == ',') {
                                eprintln!("native_lifecycle_probe {sample}");
                            }
                        }
                    });
            }
            let window = builder.build()?;
            if let Some(events) = service_events {
                let watched_window = window.clone();
                std::thread::spawn(move || {
                    for event in events {
                        if event.starts_with("SERVICE_EXIT ") {
                            let _ = watched_window.set_title("MOSAIC — Local service unavailable");
                            eprintln!("native_{event}");
                            break;
                        }
                    }
                });
            }
            let observed_window = window.clone();
            std::thread::spawn(move || {
                let mut last_minimized = false;
                loop {
                    std::thread::sleep(std::time::Duration::from_millis(500));
                    let Ok(minimized) = observed_window.is_minimized() else {
                        break;
                    };
                    if minimized != last_minimized {
                        last_minimized = minimized;
                        let signal = if minimized { "true" } else { "false" };
                        let _ = observed_window
                            .eval(format!("window.__mosaicSetNativeMinimized?.({signal})"));
                    }
                }
            });
            let size = window.inner_size()?;
            eprintln!(
                "native_window_created width={} height={}",
                size.width, size.height
            );
            if std::env::var_os("MOSAIC_NATIVE_RESIZE_PROBE").is_some() {
                let resized_window = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(5));
                    if resized_window
                        .set_size(tauri::LogicalSize::new(960.0, 700.0))
                        .is_ok()
                    {
                        eprintln!("native_resize_probe width=960 height=700");
                    }
                });
            }
            if std::env::var_os("MOSAIC_NATIVE_SIGNAL_PROBE").is_some() {
                let signal_window = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(8));
                    for cycle in 1..=2 {
                        let _ = signal_window.eval("window.__mosaicSetNativeMinimized?.(true)");
                        eprintln!("native_signal_probe cycle={} state=paused", cycle);
                        std::thread::sleep(std::time::Duration::from_secs(12));
                        let _ = signal_window.eval("window.__mosaicSetNativeMinimized?.(false)");
                        eprintln!("native_signal_probe cycle={} state=resumed", cycle);
                        std::thread::sleep(std::time::Duration::from_secs(12));
                    }
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!());
    #[cfg(debug_assertions)]
    if let Some(mut child) = managed_child.take() {
        drop(child.stdin.take());
        let deadline = std::time::Instant::now() + Duration::from_secs(7);
        while std::time::Instant::now() < deadline {
            if child.try_wait().ok().flatten().is_some() {
                break;
            }
            std::thread::sleep(Duration::from_millis(100));
        }
        if child.try_wait().ok().flatten().is_none() {
            let _ = child.kill();
        }
        let _ = child.wait();
    }
    if let Err(error) = outcome {
        eprintln!("native_window_failed {error}");
    }
}

#[cfg(test)]
mod tests {
    use super::allowed_navigation;

    #[test]
    fn navigation_is_confined_to_exact_loopback_origin() {
        for allowed in [
            "http://127.0.0.1:3162/",
            "http://127.0.0.1:3162/notes?fixture=1",
        ] {
            assert!(allowed_navigation(&allowed.parse().unwrap()), "{allowed}");
        }
        for denied in [
            "https://127.0.0.1:3162/",
            "http://127.0.0.1:3163/",
            "http://localhost:3162/",
            "http://127.0.0.2:3162/",
            "http://user@127.0.0.1:3162/",
            "http://127.0.0.1.evil.test:3162/",
            "https://example.com/",
        ] {
            assert!(!allowed_navigation(&denied.parse().unwrap()), "{denied}");
        }
    }
}
