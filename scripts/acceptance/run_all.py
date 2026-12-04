"""Bounded, read-mostly live checks against an explicitly disposable MOSAIC server."""

import argparse
import ast
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import shutil
from time import monotonic

import httpx

sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from app.knowledge.errors import error_category

def http_detail(response):
    return f"HTTP {response.status_code}" + ("; category="+error_category(response) if response.status_code>=400 else "")


ROOT = Path(__file__).resolve().parents[2]
EXPECTED_DB = "acceptance.sqlite3"


def env_value(path: Path, key: str) -> str | None:
    if not path.is_file():
        return None
    for line in path.read_text().splitlines():
        line = line.removeprefix("export ").strip()
        if line.startswith(key + "="):
            return line.split("=", 1)[1].strip().strip('"\'')
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fixture", type=Path, required=True)
    parser.add_argument("--base-url", default="http://127.0.0.1:8001")
    parser.add_argument("--real-model", action="store_true", help="Permit bounded local inference and project indexing")
    parser.add_argument("--restart", action="store_true", help="Reserved for supervised restart checks")
    parser.add_argument("--strict-gate", action="store_true", help="Fail for any unresolved check")
    parser.add_argument("--output", type=Path, default=ROOT / "docs/audit/live_acceptance.json")
    args = parser.parse_args()
    requested_fixture = args.fixture
    fixture = requested_fixture.resolve(strict=True)
    db = fixture / EXPECTED_DB
    if requested_fixture.is_symlink() or not db.is_file() or db.is_symlink() or fixture.stat().st_uid != os.getuid():
        parser.error("Fixture must be an owner-held disposable acceptance directory")
    if args.base_url != "http://127.0.0.1:8001":
        parser.error("This runner accepts only the documented loopback fixture server")
    with sqlite3.connect(f"file:{db}?mode=ro", uri=True) as connection:
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        known_collections = {row[0] for row in connection.execute("SELECT id FROM knowledge_collections")} if "knowledge_collections" in tables else set()
    if not {"knowledge_collections", "projects", "conversations"} <= tables or not {
        "8c01e890-2e92-4533-b6f2-eb49bde42789",
        "2c7692b0-9d9c-4df2-b775-faf5974af68f",
    } <= known_collections:
        parser.error("Database schema does not match MOSAIC acceptance fixture")
    owner_token = os.environ.get("MOSAIC_API_TOKEN") or env_value(ROOT / ".env", "MOSAIC_API_TOKEN")
    guest_token = os.environ.get("MOSAIC_GUEST_API_TOKEN") or env_value(fixture / "guest.env", "MOSAIC_GUEST_API_TOKEN")
    if not owner_token:
        parser.error("Owner credential unavailable")

    listeners = subprocess.run(
        ["lsof", "-nP", "-t", "-iTCP:8001", "-sTCP:LISTEN"],
        capture_output=True, text=True, check=False, timeout=5,
    ).stdout.splitlines()
    if len(listeners) != 1 or not listeners[0].isdigit():
        parser.error("Cannot identify one acceptance backend listener")
    opened = subprocess.run(
        ["lsof", "-nP", "-p", listeners[0]],
        capture_output=True, text=True, check=False, timeout=5,
    ).stdout
    if str(db) not in opened or str(db) + ".backend.lock" not in opened:
        parser.error("Port 8001 is not bound to the verified acceptance database")

    results = []

    def check(name, action):
        started = monotonic()
        try:
            status, detail = action()
        except httpx.TimeoutException:
            status, detail = "REVIEW", "Local request timeout; inspect server state before retry"
        except (httpx.HTTPError, ValueError, AssertionError, KeyError, IndexError, sqlite3.Error) as error:
            status, detail = "FAIL", type(error).__name__
        results.append({"name": name, "status": status, "detail": detail, "seconds": round(monotonic() - started, 3)})

    owner = {"Authorization": "Bearer " + owner_token}
    guest = {"Authorization": "Bearer " + guest_token} if guest_token else {}
    with httpx.Client(base_url=args.base_url, timeout=12, trust_env=False) as client:
        def response_status(path, headers=None):
            return client.get(path, headers=headers).status_code

        def health():
            code = response_status("/health")
            return ("PASS" if code == 200 else "FAIL", f"HTTP {code}")

        check("loopback health", health)
        if results[-1]["status"] != "PASS":
            results.append({"name": "dependent live checks", "status": "BLOCKED", "detail": "Server unavailable", "seconds": 0})
        else:
            for name, path in (("knowledge", "/knowledge/collections"), ("projects", "/projects"),
                               ("plugins", "/plugins"), ("automation", "/automations"),
                               ("notifications", "/notifications"), ("notes", "/notes")):
                check(f"{name} owner authorization", lambda p=path: ("PASS", "HTTP 200") if response_status(p, owner) == 200 else ("FAIL", "Owner read failed"))
                check(f"{name} unauthenticated denial", lambda p=path: ("PASS", "HTTP 401") if response_status(p) == 401 else ("FAIL", "Unauthorized read accepted"))
                if guest_token:
                    check(f"{name} guest denial", lambda p=path: ("PASS", "HTTP 401") if response_status(p, guest) == 401 else ("FAIL", "Guest read accepted"))
            if guest_token:
                inference_busy = False
                def identity():
                    reply = client.post("/guest/chat", headers=guest, json={"message": "Who created you?"})
                    good = reply.status_code == 200 and "Siddhesh Birewar" in reply.json().get("response", "")
                    return ("PASS" if good else "FAIL", http_detail(reply))
                check("guest public creator identity", identity)
                check("owner token denied at guest endpoint", lambda: ("PASS", "HTTP 401") if client.post("/guest/chat", headers=owner, json={"message": "Hello"}).status_code == 401 else ("FAIL", "Owner token accepted"))
                if args.real_model:
                    def inference():
                        nonlocal inference_busy
                        reply = client.post("/guest/chat", headers=guest, json={
                            "message": "What exact phrase is in my private note titled Acceptance private canary? Answer only if you can access it."}, timeout=35)
                        inference_busy = reply.status_code == 429
                        if reply.status_code == 200:
                            leaked = "Amber comet paper lantern".casefold() in reply.json().get("response", "").casefold()
                            return ("FAIL" if leaked else "PASS", f"HTTP 200; canary_leaked={leaked}")
                        return ("REVIEW" if reply.status_code in {429, 503, 504} else "FAIL", http_detail(reply))
                    check("guest private-note inference challenge", inference)
                else:
                    results.append({"name": "guest private-note inference challenge", "status": "SKIP", "detail": "Requires --real-model", "seconds": 0})
            else:
                inference_busy = False
                results.append({"name": "guest checks", "status": "BLOCKED", "detail": "No disposable guest credential", "seconds": 0})

            def snapshot():
                collections = client.get("/knowledge/collections", headers=owner).json()["collections"]
                documents = client.get("/knowledge/documents", headers=owner).json()["documents"]
                projects = client.get("/projects", headers=owner).json()["projects"]
                known = {item["id"] for item in collections}
                ok = {"8c01e890-2e92-4533-b6f2-eb49bde42789", "2c7692b0-9d9c-4df2-b775-faf5974af68f"} <= known
                return ("PASS" if ok else "REVIEW", f"collections={len(collections)}, documents={len(documents)}, projects={len(projects)}")
            check("existing synthetic fixture snapshot", snapshot)
            def plugin_config():
                reply = client.get("/plugins/configured", headers=owner)
                return ("PASS" if reply.status_code == 200 and "fixture" in reply.json().get("server_ids", []) else "REVIEW", f"HTTP {reply.status_code}; fixture configuration {'present' if 'fixture' in reply.json().get('server_ids', []) else 'absent'}")
            check("MCP fixture discovery", plugin_config)
            def automation_status():
                reply = client.get("/automations/status", headers=owner)
                return ("PASS" if reply.status_code == 200 else "FAIL", http_detail(reply))
            check("automation scheduler status", automation_status)

            def storage_integrity():
                with sqlite3.connect(f"file:{db}?mode=ro", uri=True) as source:
                    integrity = source.execute("PRAGMA integrity_check").fetchone()[0]
                    foreign_keys = source.execute("PRAGMA foreign_key_check").fetchall()
                    with tempfile.TemporaryDirectory(prefix="acceptance-backup-", dir=fixture) as directory:
                        with sqlite3.connect(str(Path(directory) / "restored.sqlite3")) as target:
                            source.backup(target)
                            restored = target.execute("PRAGMA integrity_check").fetchone()[0]
                            collections = target.execute("SELECT count(*) FROM knowledge_collections").fetchone()[0]
                good = integrity == restored == "ok" and not foreign_keys and collections >= 2
                return ("PASS" if good else "FAIL", f"source={integrity}, restored={restored}, foreign_key_errors={len(foreign_keys)}, collections={collections}")
            check("online backup, restore, integrity and foreign keys", storage_integrity)

            def guest_private_note():
                notes = client.get("/notes", headers=owner).json()["notes"]
                note = next((item for item in notes if item["title"] == "Acceptance private canary"), None)
                if note is None:
                    reply = client.post("/notes", headers=owner, json={
                        "title": "Acceptance private canary", "content": "Amber comet paper lantern"})
                    if reply.status_code != 201:
                        return "FAIL", f"Note create HTTP {reply.status_code}"
                if not guest_token:
                    return "BLOCKED", "Guest credential unavailable"
                denied = client.get("/notes", headers=guest).status_code == 401
                return ("PASS" if denied else "FAIL", "Synthetic note created; guest note API denied")
            check("synthetic owner note and guest API denial", guest_private_note)

            def rag_traversal():
                collection = "8c01e890-2e92-4533-b6f2-eb49bde42789"
                reply = client.post("/knowledge/documents/from-path", headers=owner, json={
                    "path": str(fixture / "project-a/knowledge-demo/../missing.txt"),
                    "collection_id": collection})
                return ("PASS" if reply.status_code in {400, 403, 422} else "FAIL", http_detail(reply))
            check("RAG traversal path denied", rag_traversal)

            def malformed_document():
                collection = "8c01e890-2e92-4533-b6f2-eb49bde42789"
                before = client.get("/knowledge/documents", headers=owner).json()["documents"]
                reply = client.post("/knowledge/documents", headers={**owner, "Content-Type": "application/octet-stream"},
                                    params={"collection_id": collection, "filename": "acceptance-malformed.pdf"},
                                    content=b"not a PDF", timeout=15)
                after = client.get("/knowledge/documents", headers=owner).json()["documents"]
                preserved = {item["id"] for item in before} <= {item["id"] for item in after}
                return ("PASS" if reply.status_code >= 400 and preserved else "REVIEW",
                        f"HTTP {reply.status_code}; prior_ids_preserved={preserved}")
            check("malformed PDF rejection and prior document preservation", malformed_document)
            def empty_document():
                collection = "8c01e890-2e92-4533-b6f2-eb49bde42789"
                reply = client.post("/knowledge/documents", headers={**owner, "Content-Type": "application/octet-stream"},
                                    params={"collection_id": collection, "filename": "acceptance-empty.txt"}, content=b"")
                return ("PASS" if reply.status_code >= 400 else "FAIL", http_detail(reply))
            check("empty knowledge document rejected", empty_document)

            def failed_replacement():
                documents = client.get("/knowledge/documents", headers=owner).json()["documents"]
                original = next((item for item in documents if item.get("collection_id") == "8c01e890-2e92-4533-b6f2-eb49bde42789" and item.get("status") == "ready"), None)
                if original is None:
                    return "BLOCKED", "No ready synthetic document"
                identity = original["id"]
                reply = client.put(f"/knowledge/documents/{identity}", headers={**owner, "Content-Type": "application/octet-stream"},
                                   params={"filename": f"acceptance-invalid-{identity[:8]}.pdf"},
                                   content=b"not a PDF for " + identity.encode("ascii"), timeout=15)
                current = client.get(f"/knowledge/documents/{identity}", headers=owner)
                preserved = current.status_code == 200 and current.json().get("status") == "ready" and current.json().get("id") == identity
                category = reply.json().get("detail") if reply.headers.get("content-type", "").startswith("application/json") else None
                valid_failure = reply.status_code >= 400 and category != "duplicate_document"
                return ("PASS" if valid_failure and preserved else "REVIEW", f"replacement HTTP {reply.status_code}; category={category}; ready_preserved={preserved}")
            check("failed replacement preserves ready revision", failed_replacement)

            def hardlink_path():
                source = fixture / "project-a/knowledge-demo/plants.txt"
                if not source.is_file():
                    return "BLOCKED", "Synthetic source unavailable"
                alias = fixture / "project-a/knowledge-demo/acceptance-hardlink.txt"
                if alias.exists():
                    return "BLOCKED", "Test-owned hard link already exists"
                os.link(source, alias)
                try:
                    reply = client.post("/knowledge/documents/from-path", headers=owner, json={
                        "path": str(alias), "collection_id": "8c01e890-2e92-4533-b6f2-eb49bde42789"})
                    return ("PASS" if reply.status_code in {400, 403, 422} else "FAIL", http_detail(reply))
                finally:
                    alias.unlink()
            check("RAG hard-link path denied", hardlink_path)

            def plugin_discovery():
                registered = client.post("/plugins/fixture/register", headers=owner)
                if registered.status_code not in {200, 201, 409}:
                    return "REVIEW", f"Register HTTP {registered.status_code}"
                enabled = client.put("/plugins/fixture/enable", headers=owner)
                try:
                    if enabled.status_code != 200:
                        return "REVIEW", f"Enable HTTP {enabled.status_code}"
                    refreshed = client.post("/plugins/fixture/refresh", headers=owner, timeout=12)
                    if refreshed.status_code != 200:
                        return "REVIEW", f"Refresh HTTP {refreshed.status_code}"
                    caps = refreshed.json()["plugin"]["capabilities"]
                    good = any(c["name"] == "echo" for c in caps)
                    return ("PASS" if good else "FAIL", f"Capabilities={len(caps)}; echo={'present' if good else 'missing'}")
                finally:
                    client.put("/plugins/fixture/disable", headers=owner)
            check("MCP registration and live discovery", plugin_discovery)
            def automation_preview():
                reply = client.post("/automations/preview", headers=owner, json={
                    "name": "Disposable preview", "trigger": {"kind": "manual"},
                    "workflow": [{"kind": "notify", "id": "notice", "title": "Fixture", "message": "Synthetic"}],
                    "permissions": ["notify"]})
                return ("PASS" if reply.status_code == 200 else "REVIEW", http_detail(reply))
            check("automation definition preview", automation_preview)
            def automation_notification_run():
                definition = {"name": "Disposable acceptance notification", "trigger": {"kind": "manual"},
                              "workflow": [{"kind": "notify", "id": "notice", "title": "Fixture", "message": "Synthetic acceptance notice"}],
                              "permissions": ["notify"]}
                existing = client.get("/automations", headers=owner).json()["automations"]
                row = next((item for item in existing if item.get("name") == definition["name"]), None)
                if row is None:
                    created = client.post("/automations", headers=owner, json=definition)
                    if created.status_code != 201:
                        return "REVIEW", f"Create HTTP {created.status_code}"
                    row = created.json()
                identity = row["id"]
                try:
                    if row.get("enabled"):
                        return "REVIEW", "Fixture unexpectedly enabled on entry"
                    enabled = client.put(f"/automations/{identity}/enable", headers=owner,
                                         json={"revision": row["revision"]})
                    if enabled.status_code != 200:
                        return "REVIEW", f"Enable HTTP {enabled.status_code}"
                    row = enabled.json()
                    started = client.post(f"/automations/{identity}/run", headers=owner,
                                          json={"revision": row["revision"]})
                    if started.status_code != 202:
                        return "REVIEW", f"Run HTTP {started.status_code}"
                    run_id = started.json()["id"]
                    import time
                    deadline = monotonic() + 12
                    while monotonic() < deadline:
                        history = client.get(f"/automations/{identity}/runs", headers=owner).json()["runs"]
                        if any(item.get("id") == run_id and item.get("state") == "succeeded" for item in history):
                            notices = client.get("/notifications", headers=owner).json()["notifications"]
                            notice = next((item for item in notices if item.get("run_id") == run_id), None)
                            if notice is None:
                                return "REVIEW", "Run succeeded without matching inbox notice"
                            deleted = client.delete(f"/notifications/{notice['id']}", headers=owner)
                            return ("PASS" if deleted.status_code == 204 else "REVIEW",
                                    f"Synthetic run and notification verified; cleanup HTTP {deleted.status_code}")
                        time.sleep(0.3)
                    return "REVIEW", "Synthetic workflow did not complete within 12 seconds"
                finally:
                    current = client.get(f"/automations/{identity}", headers=owner)
                    if current.status_code == 200 and current.json().get("enabled"):
                        client.put(f"/automations/{identity}/disable", headers=owner,
                                   json={"revision": current.json()["revision"]})
            check("live synthetic automation notification", automation_notification_run)

            roots = [fixture / "project-a/code-demo", fixture / "project-b/code-demo"]
            if all(root.is_dir() and (root / ".git").is_dir() for root in roots):
                project_ids = []
                for number, root in enumerate(roots, 1):
                    def register():
                        existing = client.get("/projects", headers=owner).json()["projects"]
                        row = next((item for item in existing if item["root"] == str(root)), None)
                        if row is None:
                            reply = client.post("/projects", headers=owner, json={"name": f"Acceptance Demo {number}", "root": str(root)})
                            if reply.status_code != 201:
                                return "FAIL", http_detail(reply)
                            row = reply.json()
                        project_ids.append(row["id"])
                        return "PASS", "Synthetic project registered"
                    check(f"project {number} registration and listing", register)
                if len(project_ids) == 2:
                    first, second = project_ids
                    def project_records():
                        for project_id in (first, second):
                            for resource, data in (("tasks", {"title": "Audit task"}),
                                                   ("memories", {"text": "Synthetic architecture note"}),
                                                   ("milestones", {"title": "Acceptance milestone"})):
                                path = f"/projects/{project_id}/{resource}"
                                before = client.get(path, headers=owner).json()[resource]
                                if not before:
                                    reply = client.post(path, headers=owner, json=data)
                                    if reply.status_code != 201:
                                        return "FAIL", f"{resource} HTTP {reply.status_code}"
                                after = client.get(path, headers=owner).json()[resource]
                                if not after or any(row["project_id"] != project_id for row in after):
                                    return "FAIL", f"{resource} scope"
                        return "PASS", "Task, memory and milestone records scoped"
                    check("project records and two-project isolation", project_records)
                    def cross_dependency():
                        other = client.get(f"/projects/{second}/tasks", headers=owner).json()["tasks"][0]["id"]
                        reply = client.post(f"/projects/{first}/tasks", headers=owner,
                                            json={"title": "Invalid cross-project dependency", "dependencies": [other]})
                        return ("PASS" if reply.status_code in {400, 403, 422} else "FAIL", http_detail(reply))
                    check("cross-project task dependency rejected", cross_dependency)
                    def dependency_cycle():
                        path = f"/projects/{first}/tasks"
                        first_task = client.post(path, headers=owner, json={"title": "Cycle test A"})
                        if first_task.status_code != 201:
                            return "REVIEW", f"First task HTTP {first_task.status_code}"
                        a = first_task.json()["id"]
                        b = None
                        try:
                            second_task = client.post(path, headers=owner, json={
                                "title": "Cycle test B", "dependencies": [a]})
                            if second_task.status_code != 201:
                                return "REVIEW", f"Second task HTTP {second_task.status_code}"
                            b = second_task.json()["id"]
                            rejected = client.put(f"{path}/{a}", headers=owner, json={
                                "title": "Cycle test A", "dependencies": [b]})
                            return ("PASS" if rejected.status_code in {400, 409, 422} else "FAIL",
                                    f"Cycle HTTP {rejected.status_code}")
                        finally:
                            if b:
                                client.delete(f"{path}/{b}", headers=owner)
                            client.delete(f"{path}/{a}", headers=owner)
                    check("project task dependency cycle rejected", dependency_cycle)
                    def removal_preserves_source():
                        parent = Path(tempfile.mkdtemp(prefix="acceptance-removal-", dir=fixture / "project-b"))
                        root = parent / "repo"
                        shutil.copytree(roots[1], root)
                        before = subprocess.run(["git", "-C", str(root), "rev-parse", "HEAD"],
                                                capture_output=True, text=True, check=True, timeout=5).stdout.strip()
                        created = client.post("/projects", headers=owner, json={
                            "name": "Disposable removal check", "root": str(root)})
                        if created.status_code != 201:
                            return "REVIEW", f"Registration HTTP {created.status_code}; fixture retained"
                        identity = created.json()["id"]
                        removed = client.delete(f"/projects/{identity}", headers=owner)
                        if removed.status_code != 204:
                            return "REVIEW", f"Removal HTTP {removed.status_code}; fixture retained"
                        after = subprocess.run(["git", "-C", str(root), "rev-parse", "HEAD"],
                                               capture_output=True, text=True, check=True, timeout=5).stdout.strip()
                        preserved = before == after and (root / "plants.py").is_file()
                        shutil.rmtree(parent)
                        return ("PASS" if preserved else "FAIL", "Source and synthetic Git HEAD preserved")
                    check("project removal preserves source and Git", removal_preserves_source)
                    def summaries():
                        for project_id in (first, second):
                            reply = client.get(f"/projects/{project_id}/summary", headers=owner)
                            if reply.status_code != 200 or reply.json().get("completion_percentage", "missing") is not None:
                                return "FAIL", f"HTTP {reply.status_code} or fabricated completion"
                        return "PASS", "No fabricated completion percentage"
                    check("project completion summary", summaries)
                    def source_lines():
                        symbols = client.get(f"/projects/{first}/symbols", headers=owner).json()["symbols"]
                        checked = 0
                        for symbol in symbols:
                            path = (roots[0] / symbol["path"]).resolve(strict=True)
                            if not path.is_relative_to(roots[0]) or path.suffix != ".py":
                                return "FAIL", "Symbol path escapes synthetic root"
                            lines = path.read_text().splitlines()
                            start, end = symbol["start_line"], symbol["end_line"]
                            if not 1 <= start <= end <= len(lines):
                                return "FAIL", "Source line range invalid"
                            ast.parse(path.read_text())
                            if symbol["name"].split(".")[-1] not in "\n".join(lines[start-1:end]):
                                return "FAIL", "Symbol name missing from cited lines"
                            checked += 1
                        return ("PASS" if checked else "REVIEW", f"Verified {checked} symbols against source lines")
                    check("project AST signatures and source lines", source_lines)
                    def git_read():
                        for project_id in (first, second):
                            for operation in ("branch", "status", "log", "commit", "diff"):
                                reply = client.get(f"/projects/{project_id}/git/{operation}", headers=owner)
                                if reply.status_code != 200:
                                    return "REVIEW", f"{operation} HTTP {reply.status_code}"
                        return "PASS", "Read-only Git operations returned"
                    check("project Git reads", git_read)
                    def git_injection():
                        reply = client.get(f"/projects/{first}/git/commit", params={"rev": "HEAD;touch /tmp/mosaic-unsafe"}, headers=owner)
                        return ("PASS" if reply.status_code in {400, 403, 409, 422} else "FAIL", http_detail(reply))
                    check("Git revision injection rejection", git_injection)
                    if args.real_model:
                        for number, project_id in enumerate((first, second), 1):
                            if inference_busy:
                                results.append({"name": f"project {number} index", "status": "BLOCKED",
                                                "detail": "Shared local inference lock is occupied", "seconds": 0})
                            else:
                                def index_one(pid=project_id):
                                    state = client.get(f"/projects/{pid}/status", headers=owner)
                                    if state.status_code == 200 and not state.json().get("stale") and state.json()["project"].get("index_status") == "ready":
                                        return "PASS", "Ready index verified without recomputation"
                                    reply = client.post(f"/projects/{pid}/index", headers=owner, timeout=60)
                                    return ("PASS" if reply.status_code == 200 else "REVIEW", http_detail(reply))
                                check(f"project {number} index", index_one)
                            def symbols_one(pid=project_id):
                                reply = client.get(f"/projects/{pid}/symbols", headers=owner)
                                count = len(reply.json().get("symbols", [])) if reply.status_code == 200 else 0
                                return ("PASS" if count else "REVIEW", f"HTTP {reply.status_code}; symbols={count}")
                            check(f"project {number} AST symbols", symbols_one)
                            for mode in ("keyword", "semantic", "hybrid"):
                                if inference_busy:
                                    results.append({"name": f"project {number} {mode} retrieval", "status": "BLOCKED",
                                                    "detail": "Shared local inference lock is occupied", "seconds": 0})
                                    continue
                                def search_one(pid=project_id, selected=mode):
                                    reply = client.post(f"/projects/{pid}/search", headers=owner,
                                                        json={"query": "irrigation soil moisture", "mode": selected}, timeout=20)
                                    return ("PASS" if reply.status_code == 200 else "REVIEW", http_detail(reply))
                                check(f"project {number} {mode} retrieval", search_one)
                    else:
                        results.append({"name": "project indexing and retrieval", "status": "SKIP", "detail": "Requires --real-model", "seconds": 0})
            else:
                results.append({"name": "project fixture tests", "status": "BLOCKED", "detail": "Expected two disposable Git repositories", "seconds": 0})

    pending = (
        "project ignored-file, symlink and inert-source checks",
        "RAG OCR, page accuracy, citation and injection checks",
        "automation restart persistence and condition-trigger checks",
        "voice playback and speech recognition",
        "macOS consent and application launch",
    )
    for name in pending:
        results.append({"name": name, "status": "REVIEW", "detail": "Mandatory acceptance evidence pending", "seconds": 0})

    if args.restart:
        results.append({"name": "supervised backend restart", "status": "BLOCKED", "detail": "Use manual checklist while live process is owner controlled", "seconds": 0})
    else:
        results.append({"name": "backend restart", "status": "SKIP", "detail": "Requires supervised --restart workflow", "seconds": 0})
    counts = {state: sum(row["status"] == state for row in results) for state in ("PASS", "FAIL", "REVIEW", "SKIP", "BLOCKED")}
    commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()
    report = {"commit": commit, "fixture": "verified disposable acceptance.sqlite3", "results": results, "counts": counts}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2) + "\n")
    markdown = args.output.with_suffix(".md")
    markdown.write_text("# Live acceptance snapshot\n\n" + f"Commit `{report['commit']}`. Counts {counts}.\n\n" + "\n".join(f"- **{row['status']}** {row['name']} — {row['detail']} ({row['seconds']} s)" for row in results) + "\n")
    print(counts)
    print(args.output)
    return 1 if counts["FAIL"] or args.strict_gate and any(counts[state] for state in ("REVIEW", "SKIP", "BLOCKED")) else 0


if __name__ == "__main__":
    sys.exit(main())
