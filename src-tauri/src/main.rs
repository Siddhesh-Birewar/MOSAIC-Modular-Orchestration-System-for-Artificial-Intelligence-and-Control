mod assistant;
mod display_privacy;
use std::{
    io::{BufRead, BufReader},
    process::{Child, Command, Stdio},
    sync::{mpsc, Arc, atomic::{AtomicU8, Ordering}},
    time::Duration,
};
use tauri::Manager;
use tauri::{
    webview::{NewWindowResponse, PermissionKind, PermissionResponse},
    WebviewUrl, WebviewWindowBuilder,
};

const FRONTEND_ORIGIN: &str = "http://127.0.0.1:3162/native";

fn valid_desktop_session(value: &str) -> bool {
    value.len() == 64
        && value
            .bytes()
            .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
}

fn forward_application_selections(command: &mut Command, allowed: &str) -> Result<(), &'static str> {
    if allowed.len() > 2048 || allowed.chars().any(char::is_control) {
        return Err("invalid_native_application_allowlist");
    }
    command.env("MOSAIC_NATIVE_ALLOWED_APPLICATIONS", allowed);
    Ok(())
}

fn permission_response(voice_mode: bool, kind: PermissionKind) -> PermissionResponse {
    if voice_mode && kind == PermissionKind::Microphone {
        PermissionResponse::Allow
    } else {
        PermissionResponse::Deny
    }
}

fn allowed_navigation(url: &tauri::Url, port: u16) -> bool {
    url.scheme() == "http"
        && url.host_str() == Some("127.0.0.1")
        && url.port_or_known_default() == Some(port)
        && url.username().is_empty()
        && url.password().is_none()
        && matches!(url.path(), "/native" | "/native/")
}

fn bootstrap_page(url: &tauri::Url) -> bool {
    url.as_str() == "tauri://localhost/starting.html"
}

fn desktop_navigation(url: &tauri::Url, stage: &AtomicU8, port: u16) -> bool {
    if bootstrap_page(url) {
        return stage.compare_exchange(0, 1, Ordering::SeqCst, Ordering::SeqCst).is_ok();
    }
    matches!(stage.load(Ordering::SeqCst), 2 | 3) && allowed_navigation(url, port)
}

fn allowed_error_navigation(url: &tauri::Url) -> bool {
    url.scheme() == "tauri"
        && url.host_str() == Some("localhost")
        && matches!(url.path(), "/" | "/index.html")
        && url.query().is_none()
        && url.fragment().is_none()
}

fn alternate_inspection(real: bool) -> bool {
    real && cfg!(debug_assertions)
        && std::env::var("MOSAIC_NATIVE_INSPECTION_ALTERNATE_PORTS").as_deref() == Ok("1")
        && std::env::var("MOSAIC_NATIVE_INSPECT_WINDOW").as_deref() == Ok("1")
        && std::env::var("MOSAIC_NATIVE_PERSONAL_DATA").as_deref() != Ok("1")
        && std::env::var("MOSAIC_NATIVE_DESKTOP_SESSION").is_ok_and(|session| valid_desktop_session(&session))
}

#[cfg(debug_assertions)]
fn start_managed_services(real: bool) -> Result<(Child, mpsc::Receiver<String>), &'static str> {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .ok_or("fixture_root_missing")?;
    let script = root.join("scripts/acceptance/i11_native_services.py");
    let venv = root.join("backend/.venv");
    let python = venv.join("bin/python");
    let reviewed_script = script
        .symlink_metadata()
        .is_ok_and(|metadata| metadata.is_file() && !metadata.file_type().is_symlink());
    let reviewed_venv = venv
        .symlink_metadata()
        .is_ok_and(|metadata| metadata.is_dir() && !metadata.file_type().is_symlink())
        && venv.join("pyvenv.cfg").is_file();
    let reviewed_python = python
        .canonicalize()
        .is_ok_and(|resolved| resolved.starts_with("/opt/homebrew/Cellar/python@3.14/"));
    if !reviewed_script || !reviewed_venv || !reviewed_python || !python.is_file() {
        return Err("fixture_runtime_missing");
    }
    let mut command = Command::new(&python);
    command
        .arg(script)
        .arg(if real { "real" } else { "fixture" })
        .env_clear()
        .env("PATH", "/usr/bin:/bin:/opt/homebrew/bin");
    if !real && std::env::var("MOSAIC_NATIVE_FIXTURE_ALTERNATE_PORTS").as_deref() == Ok("1") {
        command.env("MOSAIC_NATIVE_FIXTURE_ALTERNATE_PORTS", "1");
    }
    if alternate_inspection(real) {
        command.env("MOSAIC_NATIVE_INSPECTION_ALTERNATE_PORTS", "1");
    }
    if real {
        if let Ok(session) = std::env::var("MOSAIC_NATIVE_DESKTOP_SESSION") {
            if !valid_desktop_session(&session) {
                return Err("desktop_credentials_invalid");
            }
            let expiry = std::env::var("MOSAIC_NATIVE_SESSION_EXPIRES")
                .map_err(|_| "desktop_credentials_invalid")?;
            command
                .env("MOSAIC_NATIVE_DESKTOP_SESSION", session)
                .env("MOSAIC_NATIVE_SESSION_EXPIRES", expiry);
            // The supervisor applies the canonical registered-app allowlist.
            // Preserve explicit launcher selections across env_clear without
            // granting an arbitrary executable or skipping one-time approvals.
            let allowed = std::env::var("MOSAIC_NATIVE_ALLOWED_APPLICATIONS").unwrap_or_default();
            forward_application_selections(&mut command, &allowed)?;
        }
        let chat = std::env::var("MOSAIC_NATIVE_CHAT_UNLOCK").map_err(|_| "unlocks_missing")?;
        let productivity =
            std::env::var("MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK").map_err(|_| "unlocks_missing")?;
        if !(32..=128).contains(&chat.len())
            || !(32..=128).contains(&productivity.len())
            || !chat
                .bytes()
                .all(|byte| byte.is_ascii_graphic() || byte == b' ')
            || !productivity
                .bytes()
                .all(|byte| byte.is_ascii_graphic() || byte == b' ')
            || chat == productivity
        {
            return Err("unlocks_missing");
        }
        command
            .env("MOSAIC_NATIVE_CHAT_UNLOCK", chat)
            .env("MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK", productivity);
        if let Ok(seconds) = std::env::var("MOSAIC_NATIVE_MODEL_IDLE_SECONDS") {
            if seconds.parse::<u16>().is_ok_and(|value| (5..=300).contains(&value)) {
                command.env("MOSAIC_NATIVE_MODEL_IDLE_SECONDS", seconds);
            }
        }
        if std::env::var("MOSAIC_NATIVE_VOICE_ACCEPTANCE").as_deref() == Ok("1") {
            command.env("MOSAIC_NATIVE_VOICE_ACCEPTANCE", "1");
        }
        if std::env::var("MOSAIC_NATIVE_PERSONAL_DATA").as_deref() == Ok("1") {
            if std::env::var("MOSAIC_NATIVE_DESKTOP_SESSION").is_err() {
                return Err("personal_profile_requires_desktop");
            }
            command.env("MOSAIC_NATIVE_PERSONAL_DATA", "1");
        }
    }
    let mut child = command
        .current_dir(root)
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
            if line == "READY real"
                || line == "READY fixture"
                || line == "WAKE activity"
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
        Ok(line) if line == if real { "READY real" } else { "READY fixture" } => {
            Ok((child, receiver))
        }
        Ok(line) if line == "STARTUP_FAILED port_occupied" => {
            let _ = child.wait();
            Err("port_occupied")
        }
        Ok(line) if line == "STARTUP_FAILED prerequisites" => {
            let _ = child.wait();
            Err("fixture_prerequisites_missing")
        }
        Ok(line) if line == "STARTUP_FAILED unlocks_missing" => {
            let _ = child.wait();
            Err("unlocks_missing")
        }
        Ok(line) if line == "STARTUP_FAILED runtime_unavailable" => {
            let _ = child.wait();
            Err("runtime_unavailable")
        }
        Ok(line) if line == "STARTUP_FAILED model_unavailable" => {
            let _ = child.wait();
            Err("model_unavailable")
        }
        Ok(line) if line == "STARTUP_FAILED voice_prerequisites" => {
            let _ = child.wait();
            Err("voice_prerequisites")
        }
        Ok(line) if line == "STARTUP_FAILED personal_storage_invalid" => {
            let _ = child.wait();
            Err("personal_storage_invalid")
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
    let mut startup_error = None;
    #[cfg(debug_assertions)]
    let fixture_mode = std::env::var("MOSAIC_NATIVE_MANAGED_FIXTURE").as_deref() == Ok("1");
    #[cfg(debug_assertions)]
    let real_mode = std::env::var("MOSAIC_NATIVE_REAL_ACCEPTANCE").as_deref() == Ok("1");
    #[cfg(debug_assertions)]
    let voice_mode =
        real_mode && std::env::var("MOSAIC_NATIVE_VOICE_ACCEPTANCE").as_deref() == Ok("1");
    #[cfg(not(debug_assertions))]
    let fixture_mode = false;
    #[cfg(not(debug_assertions))]
    let real_mode = false;
    #[cfg(not(debug_assertions))]
    let voice_mode = false;
    #[cfg(debug_assertions)]
    let (mut managed_child, service_events) = if fixture_mode ^ real_mode {
        match start_managed_services(real_mode) {
            Ok((child, events)) => (Some(child), Some(events)),
            Err(reason) => {
                eprintln!("native_startup_failed {reason}");
                startup_error = Some(reason);
                (None, None)
            }
        }
    } else {
        eprintln!("native_startup_failed explicit_mode_required");
        startup_error = Some("explicit_mode_required");
        (None, None)
    };
    #[cfg(not(debug_assertions))]
    let service_events: Option<mpsc::Receiver<String>> = None;
    #[cfg(not(debug_assertions))]
    let startup_error: Option<&'static str> = None;
    let error_page = startup_error.is_some();
    let desktop_session = if real_mode {
        std::env::var("MOSAIC_NATIVE_DESKTOP_SESSION")
            .ok()
            .filter(|s| valid_desktop_session(s))
    } else {
        None
    };
    let alternate_fixture = std::env::var("MOSAIC_NATIVE_MANAGED_FIXTURE").as_deref() == Ok("1")
        && std::env::var("MOSAIC_NATIVE_FIXTURE_ALTERNATE_PORTS").as_deref() == Ok("1");
    let alternate_port = alternate_fixture || alternate_inspection(real_mode);
    let frontend_port = if alternate_port { 3163 } else { 3162 };
    let origin = if alternate_port {
        "http://127.0.0.1:3163/native"
    } else {
        FRONTEND_ORIGIN
    };
    let frontend_url = origin.parse().expect("fixed native URL must parse");

    let outcome = tauri::Builder::default()
        .setup(move |app| {
            let handle=app.handle().clone();
            let inspection = cfg!(debug_assertions) && real_mode && desktop_session.is_some()
                && std::env::var("MOSAIC_NATIVE_PERSONAL_DATA").as_deref() != Ok("1")
                && std::env::var("MOSAIC_NATIVE_INSPECT_WINDOW").as_deref() == Ok("1");
            let desktop = !error_page && desktop_session.is_some();
            let privacy = display_privacy::DisplayPrivacy::new(desktop && std::env::var("MOSAIC_NATIVE_PERSONAL_DATA").as_deref() == Ok("1"));
            let protect_content = real_mode && !inspection && !privacy.allowed();
            app.manage(privacy);
            let start_orb = fixture_mode && !error_page && std::env::var("MOSAIC_NATIVE_FLOATING_FIXTURE").as_deref()==Ok("1");
            let (loaded, bootstrap) = mpsc::channel();
            let stage = Arc::new(AtomicU8::new(0));
            let gate = stage.clone();
            let progress = stage.clone();
            let initial_url = if desktop {
                WebviewUrl::App("starting.html".into())
            } else if error_page {
                WebviewUrl::App("index.html".into())
            } else {
                WebviewUrl::External(frontend_url)
            };
            let mut builder = WebviewWindowBuilder::new(app, "main", initial_url)
                // Only owner-selected personal mode retains local appearance/voice
                // preferences. Auth grants remain process-local and per-launch.
                .incognito(!(real_mode && desktop_session.is_some()
                    && std::env::var("MOSAIC_NATIVE_PERSONAL_DATA").as_deref() == Ok("1")))
                .transparent(true)
                .visible(true)
                .on_page_load(move |view,event|{
                    if event.event() != tauri::webview::PageLoadEvent::Finished {return;}
                    if desktop && bootstrap_page(event.url()) {
                        let _ = loaded.send(());
                    } else if !error_page {
                        assistant::sync(view.app_handle());
                        view.app_handle().state::<display_privacy::DisplayPrivacy>().sync(view.app_handle(), false);
                    }
                })
                .initialization_script(include_str!("../scripts/native-visibility.js"))
                .initialization_script(include_str!("../scripts/service-failure.js"))
                .title(if error_page {
                    "MOSAIC — Startup failed"
                } else if desktop_session.is_some() {
                    "MOSAIC"
                } else if real_mode {
                    "MOSAIC — Real AI Acceptance · Disposable Data"
                } else if service_events.is_some() {
                    "MOSAIC — Disposable Fixture"
                } else {
                    "MOSAIC — Native Feasibility"
                })
                .inner_size(1440.0, 900.0)
                .min_inner_size(800.0, 600.0)
                .content_protected(protect_content)
                .on_navigation(move |url| {
                    if desktop && url.as_str()=="mosaic-assistant://control/ready" {
                        if progress.compare_exchange(2,3,Ordering::SeqCst,Ordering::SeqCst).is_ok() {
                            eprintln!("native_dashboard_authenticated");
                        }
                        return false;
                    }
                    if error_page { return allowed_error_navigation(url); }
                    if desktop && gate.load(Ordering::SeqCst) != 3 {
                        return desktop_navigation(url, &gate, frontend_port);
                    }
                    if desktop && gate.load(Ordering::SeqCst)==3 {
                        let allow = match url.as_str() {
                            "mosaic-assistant://control/screenshots-allow" => Some(true),
                            "mosaic-assistant://control/screenshots-protect" => Some(false),
                            _ => None,
                        };
                        if let Some(allow) = allow {
                            let preference = handle.state::<display_privacy::DisplayPrivacy>();
                            let failed = preference.change(&handle, allow).is_err();
                            preference.sync(&handle, failed);
                            return false;
                        }
                    }
                    if let Some(command)=assistant::valid_drag_control(url) {
                        if assistant::drag_control(&handle,command).is_err() {
                            eprintln!("native_control_failed drag");
                        }
                        return false;
                    }
                    if let Some(action)=assistant::valid_control(url){
                        if assistant::control(&handle,action).is_err() {
                            // Fixed action name only; never log a URL, backend response or credential.
                            eprintln!("native_control_failed {action}");
                        }
                        return false;
                    }
                    let allowed = allowed_navigation(url, frontend_port);
                    if !allowed {
                        eprintln!("native_security_deny navigation");
                    }
                    allowed
                })
                .on_new_window(|_, _| {
                    eprintln!("native_security_deny new_window");
                    NewWindowResponse::Deny
                })
                .on_permission_request(move |_, kind| {
                    let response = permission_response(voice_mode, kind);
                    if response == PermissionResponse::Deny {
                        eprintln!("native_security_deny permission");
                    }
                    response
                })
                .on_download(|_, _| {
                    eprintln!("native_security_deny download");
                    false
                });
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
            if std::env::var_os("MOSAIC_NATIVE_SECURITY_PROBE").is_some()
                && !error_page
                && !real_mode
            {
                builder = builder
                    .initialization_script(include_str!("../scripts/security-probe.js"))
                    .on_document_title_changed(|_, title| {
                        if let Some(status) = title.strip_prefix("MOSAIC_SECURITY ") {
                            if matches!(
                                status,
                                "window_attempted"
                                    | "download_attempted"
                                    | "permission_denied"
                                    | "permission_unexpected_grant"
                                    | "navigation_attempted"
                            ) {
                                eprintln!("native_security_probe {status}");
                            }
                        }
                    });
            }
            let window = builder.build()?;
            if !error_page && assistant::install(app.handle(), protect_content).is_err() {
                eprintln!("native_assistant_unavailable dashboard_only");
                window.set_title("MOSAIC — Floating assistant unavailable")?;
            }
            if desktop {
                // WKWebView can still be loading the bundled document when build returns.
                // Wait off the UI thread. Never race it with a second navigation.
                let view = window.clone();
                let session = desktop_session.expect("validated desktop session");
                std::thread::spawn(move || {
                    let start = || -> Result<(), &'static str> {
                        bootstrap.recv_timeout(Duration::from_secs(10)).map_err(|_|"bootstrap")?;
                        let cookie = tauri::webview::Cookie::parse(format!(
                            "mosaic_desktop={session}; Domain=127.0.0.1; Path=/api; HttpOnly; SameSite=Strict"
                        )).map_err(|_|"cookie")?.into_owned();
                        view.set_cookie(cookie).map_err(|_|"cookie")?;
                        stage.store(2, Ordering::SeqCst);
                        view.navigate(origin.parse().expect("fixed origin")).map_err(|_|"navigation")?;
                        for _ in 0..200 {
                            if stage.load(Ordering::SeqCst)==3 { return Ok(()); }
                            std::thread::sleep(Duration::from_millis(100));
                        }
                        Err("dashboard_session")
                    };
                    if let Err(reason)=start() {
                        eprintln!("native_startup_incomplete {reason}");
                        let _=view.set_title("MOSAIC — Could not connect to the private dashboard");
                        let _=view.eval("if(location.protocol==='tauri:'){document.querySelector('p').textContent='The private dashboard could not start. Quit MOSAIC and reopen it.'}else{window.__mosaicServiceFailed?.()}");
                        let _=view.show();
                    }
                });
            }
            if start_orb && assistant::control(app.handle(),"orb").is_err() {
                let _=assistant::control(app.handle(),"dashboard");
                window.show()?;
            }
            if let Some(events) = service_events {
                let watched_window = window.clone();
                std::thread::spawn(move || {
                    for event in events {
                        if event == "WAKE activity" {
                            let handle = watched_window.app_handle().clone();
                            let task_handle = handle.clone();
                            let _ = handle.run_on_main_thread(move || {
                                let _ = assistant::control(&task_handle, "orb");
                                if let Some(view) = task_handle.get_webview("main") {
                                    let _ = view.eval("window.dispatchEvent(new Event('mosaic-native-wake'))");
                                }
                            });
                        }
                        if event.starts_with("SERVICE_EXIT ") {
                            let _ = assistant::control(watched_window.app_handle(),"dashboard");
                            let _ = watched_window.set_title("MOSAIC — Local service unavailable");
                            let _ = watched_window.eval("window.__mosaicServiceFailed?.()");
                            eprintln!("native_{event}");
                            break;
                        }
                    }
                });
            }
            let observed_view = app.get_webview("main").expect("single assistant view");
            std::thread::spawn(move || {
                let mut last_minimized = false;
                loop {
                    std::thread::sleep(std::time::Duration::from_millis(500));
                    let minimized = match observed_view.window().is_minimized() {
                        Ok(value) => value,
                        Err(_) => {
                            eprintln!("native_minimize_observation_failed");
                            break;
                        }
                    };
                    if minimized != last_minimized {
                        last_minimized = minimized;
                        eprintln!("native_minimized_state {}", if minimized { 1 } else { 0 });
                        let signal = if minimized { "true" } else { "false" };
                        if observed_view
                            .eval(format!("window.__mosaicSetNativeMinimized?.({signal})"))
                            .is_err()
                        {
                            eprintln!("native_minimize_signal_failed");
                        }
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
            if std::env::var_os("MOSAIC_NATIVE_REAL_MINIMIZE_PROBE").is_some() {
                let probe_window = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_secs(8));
                    if probe_window.minimize().is_ok() {
                        eprintln!("native_real_minimize_probe minimized");
                        std::thread::sleep(Duration::from_secs(20));
                        if probe_window.unminimize().is_ok() {
                            eprintln!("native_real_minimize_probe restored");
                        }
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
        let deadline = std::time::Instant::now() + Duration::from_secs(if voice_mode { 28 } else { 7 });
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
    use super::{
        allowed_error_navigation, allowed_navigation, permission_response, valid_desktop_session,
    };
    use tauri::webview::{PermissionKind, PermissionResponse};

    #[test]
    fn desktop_authority_is_exact_random_hex_only() {
        assert!(valid_desktop_session(&"b".repeat(64)));
        assert!(!valid_desktop_session(&"b".repeat(63)));
        assert!(!valid_desktop_session(&"B".repeat(64)));
        assert!(!valid_desktop_session(&format!("{}\n", "b".repeat(63))));
    }

    #[test]
    fn explicit_application_selection_survives_clean_environment() {
        let mut command = std::process::Command::new("unused-fixture");
        command.env_clear();
        super::forward_application_selections(&mut command, "Calculator").unwrap();
        assert!(command.get_envs().any(|(key,value)| key == "MOSAIC_NATIVE_ALLOWED_APPLICATIONS"
            && value == Some(std::ffi::OsStr::new("Calculator"))));
        assert!(super::forward_application_selections(&mut command, "Calculator\n").is_err());
    }

    #[test]
    fn only_explicit_voice_mode_allows_microphone() {
        assert_eq!(
            permission_response(false, PermissionKind::Microphone),
            PermissionResponse::Deny
        );
        assert_eq!(
            permission_response(true, PermissionKind::Microphone),
            PermissionResponse::Allow
        );
        assert_eq!(
            permission_response(true, PermissionKind::Camera),
            PermissionResponse::Deny
        );
        assert_eq!(
            permission_response(true, PermissionKind::DisplayCapture),
            PermissionResponse::Deny
        );
    }

    #[test]
    fn navigation_is_confined_to_exact_loopback_origin() {
        for allowed in [
            "http://127.0.0.1:3162/native",
            "http://127.0.0.1:3162/native#notes",
        ] {
            assert!(allowed_navigation(&allowed.parse().unwrap(), 3162), "{allowed}");
        }
        for denied in [
            "https://127.0.0.1:3162/",
            "http://127.0.0.1:3163/",
            "http://localhost:3162/",
            "http://127.0.0.2:3162/",
            "http://user@127.0.0.1:3162/",
            "http://127.0.0.1.evil.test:3162/",
            "http://127.0.0.1:3162/",
            "http://127.0.0.1:3162/notes",
            "https://example.com/",
        ] {
            assert!(!allowed_navigation(&denied.parse().unwrap(), 3162), "{denied}");
        }
    }

    #[test]
    fn personal_bootstrap_is_single_use_and_precedes_authorized_navigation() {
        let stage = super::AtomicU8::new(0);
        let allows = |s: &str| super::desktop_navigation(&s.parse().unwrap(), &stage, 3162);
        assert!(!allows(super::FRONTEND_ORIGIN));
        assert!(!allows("tauri://localhost/starting.html?x"));
        assert!(allows("tauri://localhost/starting.html"));
        assert!(!allows("tauri://localhost/starting.html"));
        assert!(!allows(super::FRONTEND_ORIGIN));
        stage.store(2, super::Ordering::SeqCst);
        assert!(allows(super::FRONTEND_ORIGIN));
        assert!(!allows("tauri://localhost/starting.html"));
        assert!(!allows("http://127.0.0.1:3162/"));
    }

    #[test]
    fn alternate_inspection_has_one_exact_navigation_origin() {
        let stage = super::AtomicU8::new(2);
        let allows = |s: &str| super::desktop_navigation(&s.parse().unwrap(), &stage, 3163);
        assert!(allows("http://127.0.0.1:3163/native"));
        assert!(!allows(super::FRONTEND_ORIGIN));
        assert!(!allows("http://127.0.0.1:3163/"));
        assert!(!allows("http://localhost:3163/native"));
    }

    #[test]
    fn startup_view_is_confined_to_bundled_page() {
        assert!(allowed_error_navigation(
            &"tauri://localhost/index.html".parse().unwrap()
        ));
        assert!(!allowed_error_navigation(
            &"tauri://localhost/other".parse().unwrap()
        ));
        assert!(!allowed_error_navigation(
            &"http://127.0.0.1:3162/".parse().unwrap()
        ));
    }
}
