#!/usr/bin/env python3
"""Run existing Blackwater native automation and verify all requested tests ran.

Use a compiled Editor checkout with --editor pointing to UnrealEditor-Cmd.exe
on Windows or UnrealEditor on Linux. Uses offscreen rendering for the combined GPU-enabled test suite. No PIE or packaging claims.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path
import subprocess

GAMEPLAY = {'Blackwater.Gameplay.StorageAndPayment', 'Blackwater.Gameplay.IndustryBalance', 'Blackwater.Gameplay.CatalogAndRecipes', 'Blackwater.Gameplay.CharacterAndVisual', 'Blackwater.Gameplay.WorldAndSurvivalLoop', 'Blackwater.Gameplay.ConstructionStorageReclaimAndSave', 'Blackwater.Visuals.PBRAndAtmosphereRig', 'Blackwater.Visuals.CaptureGPU'}
GRAPHICS = {'Blackwater.Graphics.PBRCatalog', 'Blackwater.Graphics.AtmosphereScalability'}
COMPLETE = re.compile(
    r'Test Completed\.\s+Result=\{(?P<result>[^}]+)\}.*?Path=\{(?P<path>Blackwater\.[^}]+)\}')


def check_log(log, expected):
    seen = {}
    for match in COMPLETE.finditer(log):
        seen.setdefault(match['path'], []).append(match['result'].casefold())
    missing = expected - seen.keys()
    failures = {path: results for path, results in seen.items() if results != ['success']}
    if missing or failures:
        raise ValueError(f'Missing test completions: {sorted(missing)}; failed/duplicate: {failures}')
    return sorted(seen)


def run(editor, project, evidence, expected):
    editor, project, evidence = (path.resolve() for path in (editor, project, evidence))
    if not editor.is_file() or not project.is_file():
        raise SystemExit('Pass an installed UnrealEditor executable and a compiled project .uproject.')
    evidence.mkdir(parents=True, exist_ok=False)
    logfile = evidence / 'UnrealAutomation.log'
    args = [str(editor), str(project), '-Unattended', '-NoSplash', '-NoSound',
            '-RenderOffscreen', '-NoLiveCoding', '-NoCrashDialog', '-stdout', '-FullStdOutLogOutput',
            f'-abslog={logfile}', f'-ReportExportPath={evidence / "Report"}',
            '-ExecCmds=Automation RunTests Blackwater.',
            '-TestExit=Automation Test Queue Empty']
    with (evidence / 'stdout.log').open('w', encoding='utf8') as out:
        try:
            process = subprocess.run(args, stdout=out, stderr=subprocess.STDOUT, timeout=900)
        except subprocess.TimeoutExpired:
            raise SystemExit(f'Automation timed out. Review {evidence}.') from None
    if process.returncode or not logfile.is_file():
        raise SystemExit(f'Editor exit {process.returncode} or no test log. Review {evidence}.')
    try:
        passed = check_log(logfile.read_text(encoding='utf8', errors='replace'), expected)
    except ValueError as err:
        raise SystemExit(f'{err}\nReview {evidence}.') from None
    print('Native headless checks passed: '+', '.join(passed))
    print('Not tested by this command: interactive PIE, cooked content, packaging or device performance.')


def self_test():
    def result(path, state='Success'):
        return f'[2026]LogAutomationController: Display: Test Completed. Result={{{state}}} Name={{Sample}} Path={{{path}}}\n'
    expected = GAMEPLAY | GRAPHICS
    log = ''.join(result(path) for path in sorted(expected))
    assert check_log(log, expected) == sorted(expected)
    assert check_log(log, GAMEPLAY) == sorted(expected)
    for bad in ('', log.replace('{Success}', '{Fail}', 1), log+result(next(iter(expected)))):
        try:
            check_log(bad, expected)
        except ValueError:
            continue
        raise AssertionError('Log parser accepted missing, failed or duplicate results')
    print('PASS: log parser accepts full success; rejects missing, failed and duplicate tests.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--editor', type=Path)
    parser.add_argument('--project', type=Path, default=Path(__file__).resolve().parents[1] / 'Blackwater.uproject')
    parser.add_argument('--evidence', type=Path)
    parser.add_argument('--expect-graphics', action='store_true')
    parser.add_argument('--self-test', action='store_true')
    ns = parser.parse_args()
    if ns.self_test:
        self_test()
    elif not (ns.editor and ns.evidence):
        parser.error('Specify --editor and a new --evidence directory.')
    else:
        run(ns.editor, ns.project, ns.evidence, GAMEPLAY | (GRAPHICS if ns.expect_graphics else set()))
