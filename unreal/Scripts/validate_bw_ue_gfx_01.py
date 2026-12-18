#!/usr/bin/env python3
"""Offline validation for BW-UE-GFX-01 text catalogs (no Unreal Editor required)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PBR = ROOT / "Data/Graphics/PBRMaterialCatalog.json"
ATMO = ROOT / "Data/Graphics/AtmosphereScalability.json"
NIAGARA = ROOT / "Data/Graphics/NiagaraChemicalMist.json"
SHADER_DIR = ROOT / "Plugins/BlackwaterGraphics/Shaders"


def fail(msg: str) -> None:
    print(f"FAIL: {msg}")
    sys.exit(1)


def main() -> None:
    checks = 0
    for path in (PBR, ATMO, NIAGARA):
        if not path.is_file():
            fail(f"missing {path}")
        checks += 1

    pbr = json.loads(PBR.read_text(encoding="utf-8"))
    mats = {m["id"]: m for m in pbr["materials"]}
    for required in ("rubber_band", "oz13_pool", "stone", "metal", "asphalt", "mouth_void"):
        if required not in mats:
            fail(f"missing material {required}")
        checks += 1
    oz = mats["oz13_pool"]
    if not (oz["baseColor"][1] > oz["baseColor"][0] and oz["baseColor"][1] > oz["baseColor"][2]):
        fail("oz13_pool should be green-dominant")
    checks += 1
    if oz.get("emissiveIntensity", 0) < 0.5:
        fail("oz13_pool needs emissive")
    checks += 1

    atmo = json.loads(ATMO.read_text(encoding="utf-8"))
    profiles = {a["id"]: a for a in atmo["atmospheres"]}
    for required in ("surface_day", "surface_night", "lab_interior", "chemical_cave"):
        if required not in profiles:
            fail(f"missing atmosphere {required}")
        checks += 1
    if profiles["chemical_cave"]["chemicalVeil"] <= 0.2:
        fail("chemical_cave veil too low")
    checks += 1

    tiers = {s["tier"]: s for s in atmo["scalability"]}
    for required in ("mobile_low", "mobile_medium", "desktop_high", "desktop_epic"):
        if required not in tiers:
            fail(f"missing tier {required}")
        checks += 1
    if tiers["mobile_medium"]["allowLumen"] or tiers["mobile_medium"]["allowNanite"]:
        fail("mobile_medium must disable Lumen/Nanite")
    checks += 1
    if not tiers["desktop_epic"]["allowLumen"]:
        fail("desktop_epic should allow Lumen flag")
    checks += 1

    niagara = json.loads(NIAGARA.read_text(encoding="utf-8"))
    if not niagara.get("system", {}).get("emitters"):
        fail("Niagara recipe missing emitters")
    checks += 1

    for shader in ("BWChemicalPool.usf", "BWAtmospherePost.usf"):
        path = SHADER_DIR / shader
        if not path.is_file() or path.stat().st_size < 100:
            fail(f"shader missing/short: {path}")
        checks += 1

    print(f"PASS: {checks} BW-UE-GFX-01 catalog checks")


if __name__ == "__main__":
    main()
