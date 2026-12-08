//! Two native hosts, ONE reparented WebView: conversation, cookie and audio state never fork.
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, LogicalPosition, Manager, WindowBuilder, WindowEvent};

#[derive(Default)]
pub struct Presentation {
    pub orb: AtomicBool,
    pub pinned: AtomicBool,
}
pub fn valid_control(url: &tauri::Url) -> Option<&str> {
    if url.scheme() != "mosaic-assistant"
        || url.host_str() != Some("control")
        || url.port().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return None;
    }
    match url.path() {
        "/orb" => Some("orb"),
        "/dashboard" => Some("dashboard"),
        "/listen" => Some("listen"),
        "/hide" => Some("hide"),
        "/pin" => Some("pin"),
        "/unpin" => Some("unpin"),
        "/drag" => Some("drag"),
        _ => None,
    }
}
pub fn sync(app: &AppHandle) {
    let Some(state) = app.try_state::<Presentation>() else {
        return;
    };
    let orb = state.orb.load(Ordering::SeqCst);
    let pinned = state.pinned.load(Ordering::SeqCst);
    if let Some(view) = app.get_webview("main") {
        let mode = if orb { "orb" } else { "dashboard" };
        let _=view.eval(format!("window.__mosaicPresentation='{mode}';window.__mosaicPinned={pinned};document.documentElement.dataset.mosaicPresentation='{mode}';window.dispatchEvent(new Event('mosaic-native-presentation'))"));
    }
}
pub fn control(app: &AppHandle, action: &str) -> tauri::Result<()> {
    let Some(view) = app.get_webview("main") else {
        return Ok(());
    };
    let state = app.state::<Presentation>();
    match action {
        "orb" | "dashboard" | "listen" => {
            let orb = action != "dashboard";
            let label = if orb { "orb" } else { "main" };
            let host = app.get_window(label).ok_or(tauri::Error::WindowNotFound)?;
            let old = view.window();
            // WKWebView reparenting expands the target window to its former size.
            // Keep the host's pre-move size so the compact view cannot be cropped.
            let target_size = host.inner_size()?;
            if std::env::var("MOSAIC_NATIVE_FLOATING_FIXTURE").as_deref() == Ok("1") {
                let initial = host.inner_size()?;
                eprintln!(
                    "native_presentation_before {label} old={} host={}x{}",
                    old.label(),
                    initial.width,
                    initial.height
                );
            }
            if old.label() != label {
                view.reparent(&host)?;
                host.set_size(target_size)?;
                view.set_position(LogicalPosition::new(0., 0.))?;
                view.set_size(target_size)?;
                view.set_auto_resize(true)?;
                old.hide()?;
            }
            if std::env::var("MOSAIC_NATIVE_FLOATING_FIXTURE").as_deref() == Ok("1") {
                let host_size = host.inner_size()?;
                let view_size = view.size()?;
                eprintln!(
                    "native_presentation_size {label} host={}x{} view={}x{}",
                    host_size.width, host_size.height, view_size.width, view_size.height
                );
            }
            state.orb.store(orb, Ordering::SeqCst);
            sync(app);
            host.show()?;
            host.unminimize()?;
            host.set_focus()?;
            let _ = view.eval("window.__mosaicSetNativeMinimized?.(false)");
            if action == "listen" {
                let _ = view.eval("window.dispatchEvent(new Event('mosaic-native-listen'))");
            }
        }
        "hide" => {
            let _=view.eval("window.dispatchEvent(new Event('mosaic-native-stop'));window.__mosaicSetNativeMinimized?.(true)");
            view.window().hide()?;
        }
        "pin" | "unpin" => {
            let pinned = action == "pin";
            state.pinned.store(pinned, Ordering::SeqCst);
            if let Some(orb) = app.get_window("orb") {
                orb.set_always_on_top(pinned)?;
            }
            sync(app);
        }
        "drag" => {
            // The WebView is reparented; never drag the hidden dashboard host.
            if !state.orb.load(Ordering::SeqCst) || view.window().label() != "orb" {
                return Err(tauri::Error::WindowNotFound);
            }
            view.window().start_dragging()?;
        }
        _ => {}
    }
    Ok(())
}
pub fn install(app: &AppHandle) -> tauri::Result<()> {
    app.manage(Presentation::default());
    let orb = WindowBuilder::new(app, "orb")
        .title("MOSAIC Assistant")
        .inner_size(330., 370.)
        .min_inner_size(300., 340.)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(false)
        .skip_taskbar(true)
        .visible(false)
        .resizable(false)
        .build()?;
    if std::env::var("MOSAIC_NATIVE_FLOATING_FIXTURE").as_deref() == Ok("1") {
        let initial = orb.inner_size()?;
        eprintln!("native_orb_created {}x{}", initial.width, initial.height);
    }
    let handle = app.clone();
    orb.on_window_event(move |event| {
        if let WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            let _ = control(&handle, "hide");
        }
    });
    if let Some(main) = app.get_window("main") {
        let handle = app.clone();
        main.on_window_event(move |event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = control(&handle, "orb");
            }
        });
    }
    let open = MenuItem::with_id(app, "dashboard", "Open MOSAIC", true, None::<&str>)?;
    let show = MenuItem::with_id(app, "orb", "Show assistant", true, None::<&str>)?;
    let listen = MenuItem::with_id(app, "listen", "Listen · ⌘⇧Space", true, None::<&str>)?;
    let hide = MenuItem::with_id(app, "hide", "Hide assistant", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit MOSAIC", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &listen, &open, &hide, &quit])?;
    let mut tray = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("MOSAIC")
        .on_menu_event(|app, event| {
            if event.id.as_ref() == "quit" {
                app.exit(0);
            } else {
                let _ = control(app, event.id.as_ref());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    #[cfg(target_os = "macos")]
    {
        if let Some(hotkey) = hotkey::install(app.clone()) {
            app.manage(hotkey);
        } else {
            eprintln!("native_shortcut_unavailable");
        }
    }
    Ok(())
}
#[cfg(target_os = "macos")]
mod hotkey {
    use super::*;
    use std::ffi::c_void;
    #[repr(C)]
    struct EventType {
        class: u32,
        kind: u32,
    }
    #[repr(C)]
    struct KeyId {
        signature: u32,
        id: u32,
    }
    #[link(name = "Carbon", kind = "framework")]
    extern "C" {
        fn GetApplicationEventTarget() -> *mut c_void;
        fn InstallEventHandler(
            target: *mut c_void,
            handler: extern "C" fn(*mut c_void, *mut c_void, *mut c_void) -> i32,
            count: u32,
            types: *const EventType,
            data: *mut c_void,
            out: *mut *mut c_void,
        ) -> i32;
        fn RegisterEventHotKey(
            code: u32,
            modifiers: u32,
            id: KeyId,
            target: *mut c_void,
            options: u32,
            out: *mut *mut c_void,
        ) -> i32;
        fn UnregisterEventHotKey(key: *mut c_void) -> i32;
        fn RemoveEventHandler(handler: *mut c_void) -> i32;
    }
    pub struct Hotkey {
        key: usize,
        handler: usize,
        data: usize,
    }
    impl Drop for Hotkey {
        fn drop(&mut self) {
            unsafe {
                UnregisterEventHotKey(self.key as *mut c_void);
                RemoveEventHandler(self.handler as *mut c_void);
                drop(Box::from_raw(self.data as *mut AppHandle));
            }
        }
    }
    extern "C" fn activated(_: *mut c_void, _: *mut c_void, data: *mut c_void) -> i32 {
        if data.is_null() {
            return -9874;
        }
        let handle = unsafe { &*(data as *const AppHandle) }.clone();
        let task = handle.clone();
        let _ = handle.run_on_main_thread(move || {
            let _ = control(&task, "listen");
        });
        0
    }
    pub fn install(app: AppHandle) -> Option<Hotkey> {
        unsafe {
            let data = Box::into_raw(Box::new(app));
            let mut handler = std::ptr::null_mut();
            let mut key = std::ptr::null_mut();
            let event = EventType {
                class: u32::from_be_bytes(*b"keyb"),
                kind: 6,
            };
            if InstallEventHandler(
                GetApplicationEventTarget(),
                activated,
                1,
                &event,
                data.cast(),
                &mut handler,
            ) != 0
            {
                drop(Box::from_raw(data));
                return None;
            }
            if RegisterEventHotKey(
                49,
                (1 << 8) | (1 << 9),
                KeyId {
                    signature: u32::from_be_bytes(*b"MSAI"),
                    id: 1,
                },
                GetApplicationEventTarget(),
                0,
                &mut key,
            ) != 0
            {
                RemoveEventHandler(handler);
                drop(Box::from_raw(data));
                return None;
            }
            Some(Hotkey {
                key: key as usize,
                handler: handler as usize,
                data: data as usize,
            })
        }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn native_controls_have_no_arbitrary_paths_or_parameters() {
        assert_eq!(
            valid_control(&"mosaic-assistant://control/orb".parse().unwrap()),
            Some("orb")
        );
        for url in [
            "mosaic-assistant://control/execute",
            "mosaic-assistant://control/orb?script=x",
            "mosaic-assistant://control:42/orb",
            "mosaic-assistant://evil/listen",
            "https://control/listen",
        ] {
            assert_eq!(valid_control(&url.parse().unwrap()), None);
        }
    }
}
