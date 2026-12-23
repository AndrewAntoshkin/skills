#!/usr/bin/env python3
"""Repository checks that the spec validator does not cover. Run from anywhere."""
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKILLS = sorted(p for p in (ROOT / "skills").iterdir() if p.is_dir())
errors = []

for skill in SKILLS:
    text = (skill / "SKILL.md").read_text()
    front = re.match(r"---\n(.*?)\n---\n", text, re.S)
    fields = dict(re.findall(r"^([\w-]+): (.*)$", front.group(1), re.M)) if front else {}
    if fields.get("name") != skill.name:
        errors.append(f"{skill.name}: name does not match the folder")
    if not 1 <= len(fields.get("description", "")) <= 1024:
        errors.append(f"{skill.name}: description missing or over 1024 characters")
    if ": " in fields.get("description", ""):
        errors.append(f"{skill.name}: ': ' inside an unquoted description breaks YAML")
    if fields.get("license") != "MIT" or not (skill / "LICENSE.txt").exists():
        errors.append(f"{skill.name}: license field or LICENSE.txt missing")
    for link in re.findall(r"\]\((?!https?:)([^)]+)\)", text):
        if not (skill / link).exists():
            errors.append(f"{skill.name}: broken link {link}")
    for script in re.findall(r"<skill>/(scripts/[\w.-]+)", text):
        if not (skill / script).exists():
            errors.append(f"{skill.name}: missing {script}")

for path in ROOT.rglob("*"):
    if not path.is_file() or ".git" in path.parts:
        continue
    text = path.read_text(errors="ignore")
    rel = path.relative_to(ROOT)
    if re.search(r"[\u0400-\u04FF]", text) and path.name != "validate.py":
        errors.append(f"{rel}: contains Cyrillic text")
    if re.search(r"figd_[\w-]{20,}|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,}", text):
        errors.append(f"{rel}: looks like a secret")
    if re.search(r"(?<![\w-])--token[ =]+<", text):
        errors.append(f"{rel}: passes a token on the command line")
    if path.suffix == ".mjs" and subprocess.run(["node", "--check", str(path)], capture_output=True).returncode:
        errors.append(f"{rel}: syntax error")

# Skills install one at a time, so shared scripts are copied. The copies must not drift.
for name in {p.name for p in ROOT.glob("skills/*/scripts/*")}:
    if len({p.read_bytes() for p in ROOT.glob(f"skills/*/scripts/{name}")}) > 1:
        errors.append(f"copies of {name} differ")

market = json.loads((ROOT / ".claude-plugin/marketplace.json").read_text())
listed = sorted(s for plugin in market["plugins"] for s in plugin["skills"])
if listed != [f"./skills/{s.name}" for s in SKILLS]:
    errors.append("marketplace.json does not list exactly the folders in skills/")

print("\n".join(errors) or f"OK: {len(SKILLS)} skills")
sys.exit(1 if errors else 0)
