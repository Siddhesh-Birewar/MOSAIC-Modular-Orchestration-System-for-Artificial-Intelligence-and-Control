//! Two native hosts, ONE reparented WebView: conversation, cookie and audio state never fork.
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, LogicalPosition, Manager, PhysicalPosition, WindowBuilder, WindowEvent};

#[derive(Default)]
pub struct Presentation {
    pub orb: AtomicBool,
    pub pinned: AtomicBool,
    ready: AtomicBool,
    hotkey_ready: AtomicBool,
    drag: Mutex<Option<DragSession>>,
}

#[derive(Clone, Copy)]
struct DragSession {
    start_x: i32,
    start_y: i32,
    base: PhysicalPosition<i32>,
    scale: f64,
    manual: bool,
    moved: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum DragControl {
    Start(i32, i32),
    Move(i32, i32),
    End(i32, i32),
}

pub fn valid_drag_control(url: &tauri::Url) -> Option<DragControl> {
    if url.scheme() != "mosaic-assistant"
        || url.host_str() != Some("control")
        || url.port().is_some()
        || url.fragment().is_some()
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return None;
    }
    let mut pairs = url.query_pairs();
    let (Some((x_key, x_value)), Some((y_key, y_value)), None) =
        (pairs.next(), pairs.next(), pairs.next())
    else {
        return None;
    };
    if x_key != "x" || y_key != "y" {
        return None;
    }
    let x = x_value.parse::<i32>().ok()?;
    let y = y_value.parse::<i32>().ok()?;
    if x.to_string() != x_value
        || y.to_string() != y_value
        || !(-16384..=16384).contains(&x)
        || !(-16384..=16384).contains(&y)
    {
        return None;
    }
    match url.path() {
        "/drag/start" => Some(DragControl::Start(x, y)),
        "/drag/move" => Some(DragControl::Move(x, y)),
        "/drag/end" => Some(DragControl::End(x, y)),
        _ => None,
    }
}

fn drag_position(session: &DragSession, x: i32, y: i32) -> PhysicalPosition<i32> {
    let x = session.base.x as i64 + ((x - session.start_x) as f64 * session.scale).round() as i64;
    let y = session.base.y as i64 + ((y - session.start_y) as f64 * session.scale).round() as i64;
    PhysicalPosition::new(
        x.clamp(i32::MIN as i64, i32::MAX as i64) as i32,
        y.clamp(i32::MIN as i64, i32::MAX as i64) as i32,
    )
}

pub fn drag_control(app: &AppHandle, command: DragControl) -> tauri::Result<()> {
    let state = app.state::<Presentation>();
    let view = app
        .get_webview("main")
        .ok_or(tauri::Error::WindowNotFound)?;
    let window = view.window();
    if !state.orb.load(Ordering::SeqCst) || window.label() != "orb" {
        return Err(tauri::Error::WindowNotFound);
    }
    match command {
        DragControl::Start(x, y) => {
            let session = DragSession {
                start_x: x,
                start_y: y,
                base: window.outer_position()?,
                scale: window.scale_factor()?,
                manual: false,
                moved: false,
            };
            *state.drag.lock().unwrap() = Some(session);
            // First try the existing native drag. macOS may report success even when
            // its asynchronous callback has no current mouse event; Move supplies a
            // bounded position fallback only after an actual pointer threshold.
            if window.start_dragging().is_err() {
                // A validated pointer stream can still move the orb through the
                // bounded fallback; report only the fixed category.
                eprintln!("native_orb_drag_fallback");
            }
        }
        DragControl::Move(x, y) | DragControl::End(x, y) => {
            let end = matches!(command, DragControl::End(..));
            let session = *state.drag.lock().unwrap();
            if let Some(mut session) = session {
                let current = window.outer_position()?;
                if !session.manual && current != session.base {
                    session.moved = true;
                }
                if session.manual || (!end && !session.moved) {
                    session.manual = true;
                    let target = drag_position(&session, x, y);
                    if target != current {
                        window.set_position(target)?;
                    }
                }
                if end {
                    let observed = session.moved || window.outer_position()? != session.base;
                    eprintln!("native_orb_drag_complete observed={observed}");
                } else {
                    *state.drag.lock().unwrap() = Some(session);
                }
            }
            if end {
                *state.drag.lock().unwrap() = None;
            }
        }
    }
    Ok(())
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
        _ => None,
    }
}
pub fn sync(app: &AppHandle) {
    let Some(state) = app.try_state::<Presentation>() else {
        return;
    };
    let orb = state.orb.load(Ordering::SeqCst);
    let pinned = state.pinned.load(Ordering::SeqCst);
    let hotkey = state.hotkey_ready.load(Ordering::SeqCst);
    if let Some(view) = app.get_webview("main") {
        let mode = if orb { "orb" } else { "dashboard" };
        let _=view.eval(format!("window.__mosaicPresentation='{mode}';window.__mosaicPinned={pinned};window.__mosaicGlobalVoiceKey={hotkey};document.documentElement.dataset.mosaicPresentation='{mode}';window.dispatchEvent(new Event('mosaic-native-presentation'))"));
    }
}
pub fn control(app: &AppHandle, action: &str) -> tauri::Result<()> {
    if action != "dashboard" && !app.try_state::<Presentation>().is_some_and(|s| s.ready.load(Ordering::SeqCst)) {
        return Err(tauri::Error::WindowNotFound);
    }
    let result = present(app, action);
    if result.is_err() && matches!(action, "orb" | "listen") {
        let _ = present(app, "dashboard");
        if let Some(main) = app.get_window("main") {
            let _ = main.show();
            let _ = main.set_title("MOSAIC — Could not open floating assistant");
        }
    }
    result
}

fn present(app: &AppHandle, action: &str) -> tauri::Result<()> {
    let Some(view) = app.get_webview("main") else {
        return Ok(());
    };
    let state = app.state::<Presentation>();
    match action {
        "orb" | "dashboard" | "listen" => {
            *state.drag.lock().unwrap() = None;
            let orb = action != "dashboard";
            let label = if orb { "orb" } else { "main" };
            let host = app.get_window(label).ok_or(tauri::Error::WindowNotFound)?;
            if let Some(privacy) = app.try_state::<crate::display_privacy::DisplayPrivacy>() {
                if let Err(error) = privacy.apply_to_host(&host) {
                    privacy.sync(app, true);
                    eprintln!("native_display_privacy_reapply_failed");
                    return Err(error);
                }
            }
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
            if old.label()!=label {
                // Move keyboard focus with the reparented WKWebView.
                if view.set_focus().is_err() {
                    eprintln!("native_webview_focus_unavailable");
                }
            }
            if old.label()!=label {old.hide()?;}
            let _ = view.eval("window.__mosaicSetNativeMinimized?.(false)");
            if action == "listen" {
                let _ = view.eval("window.dispatchEvent(new Event('mosaic-native-listen'))");
            }
        }
        "hide" => {
            *state.drag.lock().unwrap() = None;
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
        _ => {}
    }
    Ok(())
}
pub fn install(app: &AppHandle, protect_content: bool) -> tauri::Result<()> {
    app.manage(Presentation::default());
    let orb = WindowBuilder::new(app, "orb")
        .title("MOSAIC Assistant")
        .inner_size(330., 370.)
        .min_inner_size(300., 340.)
        .decorations(false)
        .content_protected(protect_content)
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
    orb.on_window_event(move |event| match event {
        WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();
            let _ = control(&handle, "hide");
        }
        WindowEvent::Moved(position) => {
            let state = handle.state::<Presentation>();
            if let Ok(mut guard) = state.drag.try_lock() {
                if let Some(session) = guard.as_mut() {
                    if *position != session.base && !session.moved {
                        session.moved = true;
                        eprintln!("native_orb_position_changed");
                    }
                }
            };
        }
        _ => {}
    });
    if let Some(main) = app.get_window("main") {
        let handle = app.clone();
        main.on_window_event(move |event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if control(&handle, "orb").is_ok() {api.prevent_close();}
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
    app.state::<Presentation>().ready.store(true, Ordering::SeqCst);
    #[cfg(target_os = "macos")]
    {
        if let Some(hotkey) = hotkey::install(app.clone()) {
            app.manage(hotkey);
            app.state::<Presentation>().hotkey_ready.store(true, Ordering::SeqCst);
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
    const KEY_PRESSED:u32=5; // kEventHotKeyPressed in the public Carbon SDK.
    const SIGNATURE:u32=u32::from_be_bytes(*b"MSAI");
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
        fn GetEventParameter(event:*mut c_void, name:u32, expected:u32, actual:*mut u32, size:u32, written:*mut u32, out:*mut c_void)->i32;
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
    extern "C" fn activated(_: *mut c_void, event: *mut c_void, data: *mut c_void) -> i32 {
        if data.is_null() || event.is_null() {
            return -9874;
        }
        let mut received=KeyId{signature:0,id:0};
        let result=unsafe {GetEventParameter(event,u32::from_be_bytes(*b"----"),
            u32::from_be_bytes(*b"hkid"),std::ptr::null_mut(),std::mem::size_of::<KeyId>() as u32,
            std::ptr::null_mut(),(&mut received as *mut KeyId).cast())};
        if result!=0 || received.signature!=SIGNATURE || received.id!=1 {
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
                kind: KEY_PRESSED,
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
                    signature: SIGNATURE,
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
            "mosaic-assistant://control/drag",
            "mosaic-assistant://control/orb?script=x",
            "mosaic-assistant://control:42/orb",
            "mosaic-assistant://evil/listen",
            "https://control/listen",
        ] {
            assert_eq!(valid_control(&url.parse().unwrap()), None);
        }
    }
    #[test]
    fn drag_protocol_accepts_only_bounded_coordinates_and_exact_operations() {
        assert_eq!(
            valid_drag_control(
                &"mosaic-assistant://control/drag/move?x=-12&y=84"
                    .parse()
                    .unwrap()
            ),
            Some(DragControl::Move(-12, 84))
        );
        for raw in [
            "mosaic-assistant://control/drag/move?x=1&y=2&z=3",
            "mosaic-assistant://control/drag/move?x=99999&y=2",
            "mosaic-assistant://control/drag/move?x=1&y=2#fragment",
            "mosaic-assistant://control/drag/move?x=1&y=0;script",
            "mosaic-assistant://other/drag/move?x=1&y=2",
        ] {
            assert_eq!(valid_drag_control(&raw.parse().unwrap()), None);
        }
        let session = DragSession {
            start_x: 100,
            start_y: 200,
            base: PhysicalPosition::new(400, 500),
            scale: 2.0,
            manual: false,
            moved: false,
        };
        assert_eq!(
            drag_position(&session, 120, 185),
            PhysicalPosition::new(440, 470)
        );
    }
}
