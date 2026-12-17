use std::{
    fs::{self, OpenOptions},
    io,
    os::unix::fs::{MetadataExt, OpenOptionsExt},
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{AppHandle, Manager};

const MARKER: &str = "allow-screen-capture";

fn marker(root: &Path) -> io::Result<PathBuf> {
    let owner = fs::symlink_metadata(root)?.uid();
    let mut dir = root.to_owned();
    for (name, forbidden) in [
        ("Library", 0o022),
        ("Application Support", 0o022),
        ("MOSAIC", 0o077),
        ("personal-alpha", 0o077),
    ] {
        dir.push(name);
        let info = fs::symlink_metadata(&dir)?;
        if !info.is_dir() || info.uid() != owner || info.mode() & forbidden != 0 {
            return Err(io::ErrorKind::PermissionDenied.into());
        }
    }
    let path = dir.join(MARKER);
    match fs::symlink_metadata(&path) {
        Ok(info)
            if !info.is_file()
                || info.uid() != owner
                || info.mode() & 0o077 != 0
                || info.nlink() != 1
                || info.len() != 0 =>
        {
            Err(io::ErrorKind::PermissionDenied.into())
        }
        Ok(_) => Ok(path),
        Err(err) if err.kind() == io::ErrorKind::NotFound => Ok(path),
        Err(err) => Err(err),
    }
}

pub struct DisplayPrivacy {
    home: Option<PathBuf>,
    allowed: Mutex<bool>,
}

impl DisplayPrivacy {
    pub fn new(personal: bool) -> Self {
        let home = personal
            .then(|| std::env::var_os("HOME").map(PathBuf::from))
            .flatten()
            .filter(|p| p.is_absolute());
        let allowed = home
            .as_deref()
            .and_then(|p| marker(p).ok())
            .is_some_and(|p| p.is_file());
        Self {
            home,
            allowed: Mutex::new(allowed),
        }
    }

    pub fn allowed(&self) -> bool {
        *self.allowed.lock().expect("display preference lock")
    }

    pub fn apply_to_host(&self, window: &tauri::Window) -> tauri::Result<()> {
        if self.home.is_some() {
            window.set_content_protected(!self.allowed())?;
        }
        Ok(())
    }

    pub fn sync(&self, app: &AppHandle, failed: bool) {
        if let Some(view) = app.get_webview("main") {
            let available = self.home.is_some();
            let allowed = self.allowed();
            let _ = view.eval(format!("window.__mosaicDisplayPrivacy={{available:{available},allowed:{allowed},failed:{failed}}};window.dispatchEvent(new Event('mosaic-display-privacy'));"));
        }
    }

    pub fn change(&self, app: &AppHandle, allow: bool) -> Result<(), ()> {
        let mut current = self.allowed.lock().map_err(|_| ())?;
        let path = marker(self.home.as_deref().ok_or(())?).map_err(|_| ())?;
        let persist = |enabled| -> io::Result<()> {
            if enabled {
                if !path.is_file() {
                    OpenOptions::new()
                        .mode(0o600)
                        .write(true)
                        .create_new(true)
                        .open(&path)?
                        .sync_all()?;
                }
            } else {
                match fs::remove_file(&path) {
                    Err(err) if err.kind() != io::ErrorKind::NotFound => return Err(err),
                    _ => {}
                }
            }
            Ok(())
        };
        let apply = |enabled: bool| -> Result<(), ()> {
            app.get_window("main")
                .ok_or(())?
                .set_content_protected(!enabled)
                .map_err(|_| ())?;
            if let Some(orb) = app.get_window("orb") {
                orb.set_content_protected(!enabled).map_err(|_| ())?;
            }
            Ok(())
        };
        if let Err(error) = apply(allow).and_then(|_| persist(allow).map_err(|_| ())) {
            let _ = apply(*current);
            let _ = persist(*current);
            return Err(error);
        }
        *current = allow;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{
        os::unix::fs::{symlink, PermissionsExt},
        time::{SystemTime, UNIX_EPOCH},
    };

    #[test]
    fn marker_defaults_to_protected_and_rejects_linked_or_public_preferences() {
        let id = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let root = std::env::temp_dir().join(format!(
            "mosaic-display-preference-{}-{id}",
            std::process::id()
        ));
        let target = root.join("Library/Application Support/MOSAIC/personal-alpha");
        fs::create_dir_all(&target).unwrap();
        for directory in [target.clone(), target.parent().unwrap().to_path_buf()] {
            fs::set_permissions(directory, fs::Permissions::from_mode(0o700)).unwrap();
        }
        let path = marker(&root).unwrap();
        assert!(!path.exists());
        OpenOptions::new()
            .write(true)
            .create_new(true)
            .mode(0o600)
            .open(&path)
            .unwrap();
        assert!(marker(&root).unwrap().exists());
        fs::set_permissions(&path, fs::Permissions::from_mode(0o644)).unwrap();
        assert!(marker(&root).is_err());
        fs::remove_file(&path).unwrap();
        symlink(target.join("elsewhere"), &path).unwrap();
        assert!(marker(&root).is_err());
        fs::remove_dir_all(root).unwrap();
    }
}
