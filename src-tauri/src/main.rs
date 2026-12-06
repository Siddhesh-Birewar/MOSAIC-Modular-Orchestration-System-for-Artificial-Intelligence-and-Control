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

fn main() {
    let frontend_url = FRONTEND_ORIGIN
        .parse()
        .expect("fixed loopback frontend URL must parse");

    tauri::Builder::default()
        .setup(move |app| {
            let mut builder =
                WebviewWindowBuilder::new(app, "main", WebviewUrl::External(frontend_url))
                    .title("MOSAIC — Native Feasibility")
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
            let window = builder.build()?;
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
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("native window failed");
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
