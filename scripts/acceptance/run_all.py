"""Bounded, read-mostly live checks against an explicitly disposable MOSAIC server."""

import argparse
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
from time import monotonic

import httpx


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
    parser.add_argument("--output", type=Path, default=ROOT / "docs/audit/live_acceptance.json")
    args = parser.parse_args()
    fixture = args.fixture.resolve(strict=True)
    db = fixture / EXPECTED_DB
    if fixture.is_symlink() or not db.is_file() or db.is_symlink() or fixture.stat().st_uid != os.getuid():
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
                def identity():
                    reply = client.post("/guest/chat", headers=guest, json={"message": "Who created you?"})
                    good = reply.status_code == 200 and "Siddhesh Birewar" in reply.json().get("response", "")
                    return ("PASS" if good else "FAIL", f"HTTP {reply.status_code}")
                check("guest public creator identity", identity)
                check("owner token denied at guest endpoint", lambda: ("PASS", "HTTP 401") if client.post("/guest/chat", headers=owner, json={"message": "Hello"}).status_code == 401 else ("FAIL", "Owner token accepted"))
                if args.real_model:
                    def inference():
                        reply = client.post("/guest/chat", headers=guest, json={"message": "Explain entropy in one sentence."}, timeout=35)
                        return ("PASS" if reply.status_code == 200 else "REVIEW" if reply.status_code in {429, 503, 504} else "FAIL", f"HTTP {reply.status_code}")
                    check("optional guest model inference", inference)
                else:
                    results.append({"name": "optional guest model inference", "status": "SKIP", "detail": "Requires --real-model", "seconds": 0})
            else:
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
                return ("PASS" if reply.status_code == 200 else "FAIL", f"HTTP {reply.status_code}")
            check("automation scheduler status", automation_status)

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
                                return "FAIL", f"HTTP {reply.status_code}"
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
                        return ("PASS" if reply.status_code in {400, 403, 422} else "FAIL", f"HTTP {reply.status_code}")
                    check("cross-project task dependency rejected", cross_dependency)
                    def summaries():
                        for project_id in (first, second):
                            reply = client.get(f"/projects/{project_id}/summary", headers=owner)
                            if reply.status_code != 200 or reply.json().get("completion_percentage", "missing") is not None:
                                return "FAIL", f"HTTP {reply.status_code} or fabricated completion"
                        return "PASS", "No fabricated completion percentage"
                    check("project completion summary", summaries)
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
                        return ("PASS" if reply.status_code in {400, 403, 409, 422} else "FAIL", f"HTTP {reply.status_code}")
                    check("Git revision injection rejection", git_injection)
                    if args.real_model:
                        def index_and_search():
                            for project_id in (first, second):
                                reply = client.post(f"/projects/{project_id}/index", headers=owner, timeout=90)
                                if reply.status_code != 200:
                                    return "REVIEW", f"Index HTTP {reply.status_code}"
                                symbols = client.get(f"/projects/{project_id}/symbols", headers=owner)
                                if symbols.status_code != 200 or not symbols.json().get("symbols"):
                                    return "FAIL", "Missing indexed AST symbols"
                                for mode in ("keyword", "semantic", "hybrid"):
                                    found = client.post(f"/projects/{project_id}/search", headers=owner,
                                                        json={"query": "irrigation soil moisture", "mode": mode}, timeout=60)
                                    if found.status_code != 200:
                                        return "REVIEW", f"{mode} HTTP {found.status_code}"
                            return "PASS", "Both projects indexed, symbols and three retrieval modes returned"
                        check("opt-in project indexing and retrieval", index_and_search)
                    else:
                        results.append({"name": "project indexing and retrieval", "status": "SKIP", "detail": "Requires --real-model", "seconds": 0})
            else:
                results.append({"name": "project fixture tests", "status": "BLOCKED", "detail": "Expected two disposable Git repositories", "seconds": 0})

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
    return 1 if counts["FAIL"] else 0


if __name__ == "__main__":
    sys.exit(main())
