#!/usr/bin/env python3
"""Check exact Lean theorem dependency reports; run after the modular lake build."""
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
FORMAL = ROOT / 'formal'
STANDARD = {'propext', 'Quot.sound', 'Classical.choice'}
REQUIRED_MODULAR = {
    'Verity.decides_total', 'Verity.decides_unique', 'Verity.rejected_is_not_negative',
    'Verity.satisfied_has_accepted_observation', 'Verity.established_all_obligations',
    'Verity.no_contradiction_not_refuted', 'Verity.inconclusive_alone_is_open',
    'Verity.count_single_class', 'Verity.view_preserves_standing',
    'Verity.view_shows_every_obligation', 'Verity.view_preserves_observation',
    'Verity.projection_is_structural',
}
DECL = re.compile(r'^theorem\s+([A-Za-z_][\w\']*)\b', re.M)
PRINT = re.compile(r'^#print axioms (\S+)$', re.M)
REPORT = re.compile(r"'([^']+)' (does not depend on any axioms|depends on axioms: \[([^]]*)\])")

def require(condition, message):
    if not condition:
        raise SystemExit(message)

def run(command, cwd):
    process = subprocess.run(command, cwd=cwd, stdout=subprocess.PIPE,
                             stderr=subprocess.STDOUT, text=True, check=False)
    print(process.stdout, end='')
    require(process.returncode == 0, f'Lean failed: {command!r}')
    require(not re.search(r"sorryAx|declaration uses .sorry.", process.stdout),
            'Unreviewed proof escape detected')
    return process.stdout

def verify(output, expected):
    found = {}
    for line in output.splitlines():
        match = REPORT.fullmatch(line.strip())
        if not match:
            continue
        name = match[1]
        require(name not in found, f'duplicate proof report: {name}')
        axioms = {a.strip() for a in (match[3] or '').split(',') if a.strip()}
        require(axioms <= STANDARD, f'unexpected axiom: {name} {axioms}')
        found[name] = axioms
    require(set(found) == expected,
            f'missing/surplus reports: missing={expected - set(found)}, surplus={set(found) - expected}')
    print(f'{len(found)} exact theorem axiom reports checked; standard kernel axioms only')

guard = (FORMAL / 'Guard.lean').read_text()
guard_decls = ['RhoVerity.' + name for name in DECL.findall(guard)]
guard_prints = PRINT.findall(guard)
require(len(guard_decls) == len(guard_prints) == 20 and
        len(set(guard_decls)) == 20 and set(guard_decls) == set(guard_prints),
        'Guard: expected 20 declarations and corresponding 20 distinct print commands')
verify(run(['lean', 'formal/Guard.lean'], ROOT), set(guard_prints))

# Each public theorem is in the namespace of the corresponding module (Verity,
# except Export). Import the precise module(s), so a theorem never goes unbuilt.
modules = sorted((FORMAL / 'Verity').glob('*.lean'))
names = []
imports = []
for module in modules:
    source = module.read_text()
    declared = DECL.findall(source)
    if not declared:
        continue
    namespaces = re.findall(r'^namespace ([\w.]+)$', source, re.M)
    require(len(namespaces) == 1, f'Cannot unambiguously qualify declarations in {module.name}')
    names.extend(namespaces[0] + '.' + name for name in declared)
    imports.append('import Verity.' + module.stem)
expected = set(names)
require(len(names) == len(expected) and REQUIRED_MODULAR <= expected,
        'Missing or duplicate modular theorem declarations')
with tempfile.TemporaryDirectory(prefix='verity-axiom-') as tmp:
    audit = Path(tmp) / 'Audit.lean'
    audit.write_text('\n'.join(imports + ['#print axioms ' + name for name in names]) + '\n')
    verify(run(['lake', 'env', 'lean', str(audit)], FORMAL), expected)
