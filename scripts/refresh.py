"""Brings every starter up to date, so that a repository born from them raises no alert and gets no update.

Usage: python3 scripts/refresh.py <cutoff> [<report.md>]

`cutoff` (ISO 8601) is the newest publication date taken for a version update: the projects' Dependabot waits
3 days, the starters 2, and this runs daily, so a project never finds a version older than its cooldown that
the starters have not taken. Security fixes ignore the cutoff, as Dependabot does.

- npm (every folder with a `package-lock.json`): direct dependencies raised to their newest non-major version
  published before the cutoff, lock updated with `--before`; then `npm audit fix`, then an `overrides` entry for
  each package still vulnerable (a transitive pinned by its parent); an override no longer needed is dropped.
- uv (every folder with a `uv.lock`): `uv lock --upgrade --exclude-newer`, then a plain `uv lock` so that the
  cutoff is not written in the lock; a package `pip-audit` still reports is upgraded without cutoff.
- Docker: every `FROM image:tag@sha256:…` gets the digest the tag points to today.

Exit 3 when a vulnerability is left (no fixed version, or a fix that needs code): the files keep what could be
updated, and the report says what is left. Any other failure exits 1 and leaves nothing worth committing.
"""

import json
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STABLE = re.compile(r"^(\d+)\.(\d+)\.(\d+)$")
RANGE = re.compile(r"^([\^~]?)(\d+\.\d+\.\d+)$")
FROM = re.compile(r"^(FROM\s+)(\S+?):(\S+?)@(sha256:[0-9a-f]{64})", re.MULTILINE)

report: list[str] = []
left: list[str] = []


def run(*args: str, cwd: Path, check: bool = True) -> str:
    done = subprocess.run(args, check=False, cwd=cwd, capture_output=True, text=True)
    if check and done.returncode != 0:
        sys.exit(f"{' '.join(args)} ({cwd.name}) : {done.stderr.strip()[-2000:]}")
    return done.stdout


def version(text: str) -> tuple[int, int, int] | None:
    found = STABLE.match(text)
    return (int(found[1]), int(found[2]), int(found[3])) if found else None


def lock_versions(folder: Path) -> dict[str, str]:
    packages = json.loads((folder / "package-lock.json").read_text())["packages"]
    return {path.removeprefix("node_modules/"): p["version"] for path, p in packages.items() if path and "version" in p}


def npm_install(folder: Path, cutoff: str | None = None) -> None:
    """Without a cutoff, the lock keeps what it holds and only what changed is resolved, to its newest version:
    a security fix ignores the cutoff."""
    before = [f"--before={cutoff}"] if cutoff else []
    run("npm", "install", *before, "--ignore-scripts", "--no-audit", "--no-fund", cwd=folder)


def npm_vulnerable(folder: Path) -> dict[str, dict]:
    done = subprocess.run(["npm", "audit", "--json"], check=False, cwd=folder, capture_output=True, text=True)
    vulnerabilities = json.loads(done.stdout or "{}").get("vulnerabilities", {})
    # A package listed only because it depends on a vulnerable one carries no advisory of its own.
    return {name: v for name, v in vulnerabilities.items() if any(isinstance(via, dict) for via in v["via"])}


def npm_direct(folder: Path, cutoff: datetime) -> None:
    manifest_path = folder / "package.json"
    manifest = json.loads(manifest_path.read_text())
    locked = lock_versions(folder)
    for section in ("dependencies", "devDependencies"):
        for name, spec in manifest.get(section, {}).items():
            current, wanted = version(locked.get(name, "")), RANGE.match(spec)
            if not current or not wanted:
                continue
            times = json.loads(run("npm", "view", name, "time", "--json", cwd=folder))
            candidates = [
                v
                for text, published in times.items()
                if (v := version(text)) and v[0] == current[0] and datetime.fromisoformat(published) <= cutoff
            ]
            best = max(candidates, default=current)
            if best > current:
                newest = ".".join(map(str, best))
                manifest[section][name] = f"{wanted[1] or '^'}{newest}"
                report.append(f"- `{folder.name}` · {name} {locked[name]} → {newest}")
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")


def npm_security(folder: Path) -> None:
    manifest_path = folder / "package.json"
    if npm_vulnerable(folder):
        run("npm", "audit", "fix", "--ignore-scripts", "--no-fund", cwd=folder, check=False)
    for name in npm_vulnerable(folder):
        latest = run("npm", "view", name, "version", cwd=folder).strip()
        manifest = json.loads(manifest_path.read_text())
        manifest.setdefault("overrides", {})[name] = f"^{latest}"
        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
        npm_install(folder)
        report.append(f"- `{folder.name}` · override {name} ^{latest} (faille sur une transitive)")
    for name, v in npm_vulnerable(folder).items():
        left.append(f"- `{folder.name}` · {name} {v['range']} ({v['severity']}) : aucune version corrigée applicable")


def npm_prune_overrides(folder: Path) -> None:
    manifest_path = folder / "package.json"
    for name in list(json.loads(manifest_path.read_text()).get("overrides", {})):
        before = manifest_path.read_text(), (folder / "package-lock.json").read_text()
        manifest = json.loads(before[0])
        del manifest["overrides"][name]
        if not manifest["overrides"]:
            del manifest["overrides"]
        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
        npm_install(folder)
        if name in npm_vulnerable(folder):
            manifest_path.write_text(before[0])
            (folder / "package-lock.json").write_text(before[1])
        else:
            report.append(f"- `{folder.name}` · override {name} retiré (plus nécessaire)")


def npm(folder: Path, cutoff: str) -> None:
    npm_direct(folder, datetime.fromisoformat(cutoff))
    npm_install(folder, cutoff)
    run("npm", "update", f"--before={cutoff}", "--ignore-scripts", "--no-audit", "--no-fund", cwd=folder)
    npm_security(folder)
    npm_prune_overrides(folder)


def uv_vulnerable(folder: Path) -> list[dict]:
    requirements = run(
        "uv",
        "export",
        "--format",
        "requirements-txt",
        "--no-hashes",
        "--all-extras",
        "--no-emit-project",
        "--quiet",
        cwd=folder,
    )
    (folder / ".refresh-requirements.txt").write_text(requirements)
    try:
        done = subprocess.run(
            [
                "uvx",
                "pip-audit",
                "--requirement",
                ".refresh-requirements.txt",
                "--no-deps",
                "--disable-pip",
                "--format",
                "json",
                "--progress-spinner",
                "off",
            ],
            check=False,
            cwd=folder,
            capture_output=True,
            text=True,
        )
    finally:
        (folder / ".refresh-requirements.txt").unlink()
    if not done.stdout.strip():
        sys.exit(f"pip-audit ({folder.name}) : {done.stderr.strip()[-2000:]}")
    return [d for d in json.loads(done.stdout)["dependencies"] if d.get("vulns")]


def uv(folder: Path, cutoff: str) -> None:
    before = (folder / "uv.lock").read_text()
    old = dict(re.findall(r'^name = "([^"]+)"\nversion = "([^"]+)"', before, re.MULTILINE))
    run("uv", "lock", "--upgrade", "--exclude-newer", cutoff, "--quiet", cwd=folder)
    run("uv", "lock", "--quiet", cwd=folder)
    for package in uv_vulnerable(folder):
        run("uv", "lock", "--upgrade-package", package["name"], "--quiet", cwd=folder)
    after = (folder / "uv.lock").read_text()
    new = dict(re.findall(r'^name = "([^"]+)"\nversion = "([^"]+)"', after, re.MULTILINE))
    report.extend(f"- `{folder.name}` · {n} {old[n]} → {v}" for n, v in sorted(new.items()) if n in old and old[n] != v)
    for package in uv_vulnerable(folder):
        ids = ", ".join(v["id"] for v in package["vulns"])
        left.append(f"- `{folder.name}` · {package['name']} {package['version']} ({ids}) : aucune version corrigée")


def digests() -> None:
    for dockerfile in sorted(ROOT.glob("*/Dockerfile")):
        text = dockerfile.read_text()
        for found in FROM.finditer(text):
            image, tag, pinned = found[2], found[3], found[4]
            today = json.loads(
                run(
                    "docker",
                    "buildx",
                    "imagetools",
                    "inspect",
                    f"{image}:{tag}",
                    "--format",
                    "{{json .Manifest.Digest}}",
                    cwd=ROOT,
                )
            )
            if today != pinned:
                text = text.replace(f"{image}:{tag}@{pinned}", f"{image}:{tag}@{today}")
                report.append(f"- `{dockerfile.parent.name}` · {image}:{tag} : digest {today[7:19]}")
        dockerfile.write_text(text)


def main() -> None:
    cutoff = sys.argv[1]
    for lock in sorted(ROOT.glob("*/package-lock.json")):
        npm(lock.parent, cutoff)
    for lock in sorted(ROOT.glob("*/uv.lock")):
        uv(lock.parent, cutoff)
    digests()
    lines = ["### Mises à jour", *(report or ["Aucune."])]
    if left:
        lines += ["", "### Failles restantes", *left]
    text = "\n".join(lines) + "\n"
    print(text)
    if len(sys.argv) > 2:
        Path(sys.argv[2]).write_text(text)
    sys.exit(3 if left else 0)


if __name__ == "__main__":
    main()
