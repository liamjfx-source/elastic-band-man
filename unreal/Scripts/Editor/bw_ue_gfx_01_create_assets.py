"""
BW-UE-GFX-01 — Editor Utility (Unreal Python)

Creates text-driven graphics assets under /Game/Blackwater/Graphics:
  - M_BW_PBR_Master (+ instances from PBRMaterialCatalog.json)
  - M_BW_ChemicalPool (translucent emissive surface; custom HLSL wired manually if needed)
  - NS_BW_ChemicalMist (minimal Niagara system from NiagaraChemicalMist.json)
  - M_BW_EnvironmentPP (post-process material shell)

Run inside Unreal Editor (Output Log → Python):
  import unreal
  unreal.ExecPythonCommand(r"exec(open(r'<repo>/unreal/Scripts/Editor/bw_ue_gfx_01_create_assets.py').read())")

Or: File → Execute Python Script → select this file.

Does NOT edit ChatGPT gameplay or Dot world-port assets.
Requires local UE 5.9; cannot run on the Linux CI host without the editor.
"""

from __future__ import annotations

import json
import os
from pathlib import Path

import unreal

TASK = "BW-UE-GFX-01"
CONTENT_ROOT = "/Game/Blackwater/Graphics"
MAT_DIR = f"{CONTENT_ROOT}/Materials"
FX_DIR = f"{CONTENT_ROOT}/FX"
PP_DIR = f"{CONTENT_ROOT}/PostProcess"


def _project_unreal_dir() -> Path:
    # <project>/unreal when uproject is unreal/Blackwater.uproject
    proj = Path(unreal.Paths.project_dir()).resolve()
    return proj


def _load_json(rel: str) -> dict:
    path = _project_unreal_dir() / rel
    if not path.exists():
        # sibling layout fallback
        path = _project_unreal_dir().parent / "unreal" / rel
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _ensure_dir(package_path: str) -> None:
    if not unreal.EditorAssetLibrary.does_directory_exist(package_path):
        unreal.EditorAssetLibrary.make_directory(package_path)


def _create_material(name: str, directory: str) -> unreal.Material:
    asset_path = f"{directory}/{name}"
    if unreal.EditorAssetLibrary.does_asset_exist(asset_path):
        return unreal.EditorAssetLibrary.load_asset(asset_path)
    asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
    factory = unreal.MaterialFactoryNew()
    mat = asset_tools.create_asset(name, directory, unreal.Material, factory)
    unreal.log(f"{TASK}: created material {asset_path}")
    return mat


def _set_scalar_default(mat: unreal.Material, name: str, value: float) -> None:
    # Parameter defaults are authored in the material graph in-editor;
    # this script creates shells and logs expected parameter names.
    unreal.log(f"{TASK}: expect scalar '{name}' default {value} on {mat.get_name()}")


def create_pbr_master(catalog: dict) -> None:
    _ensure_dir(MAT_DIR)
    master = _create_material("M_BW_PBR_Master", MAT_DIR)
    for key, default in (
        ("Metallic", 0.0),
        ("Roughness", 0.72),
        ("Specular", 0.5),
        ("EmissiveIntensity", 0.0),
        ("Opacity", 1.0),
    ):
        _set_scalar_default(master, key, default)
    unreal.log(f"{TASK}: wire BaseColor/Metallic/Roughness/Specular/EmissiveColor to params; enable TwoSided where needed")

    asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
    for entry in catalog.get("materials", []):
        mid_name = f"MI_BW_{entry['id']}"
        mid_path = f"{MAT_DIR}/{mid_name}"
        if unreal.EditorAssetLibrary.does_asset_exist(mid_path):
            continue
        factory = unreal.MaterialInstanceConstantFactoryNew()
        mic = asset_tools.create_asset(mid_name, MAT_DIR, unreal.MaterialInstanceConstant, factory)
        if mic:
            mic.set_editor_property("parent", master)
            # Color/scalars applied after graph params exist
            unreal.EditorAssetLibrary.save_asset(mid_path)
            unreal.log(f"{TASK}: created instance shell {mid_path}")


def create_chemical_pool_material() -> None:
    _ensure_dir(MAT_DIR)
    mat = _create_material("M_BW_ChemicalPool", MAT_DIR)
    unreal.log(
        f"{TASK}: set {mat.get_name()} Blend=Translucent, ShadingModel=DefaultLit, "
        "Custom node include /Plugin/BlackwaterGraphics/BWChemicalPool.usf, "
        "params ToxicColor, EmissiveIntensity, RippleTime, FlowStrength, PoolWidth, PoolDepth, Opacity"
    )


def create_post_process_material() -> None:
    _ensure_dir(PP_DIR)
    mat = _create_material("M_BW_EnvironmentPP", PP_DIR)
    try:
        mat.set_editor_property("material_domain", unreal.MaterialDomain.MD_POST_PROCESS)
    except Exception as exc:  # noqa: BLE001 — editor API variance
        unreal.log_warning(f"{TASK}: set Material Domain to Post Process manually ({exc})")
    unreal.log(f"{TASK}: include /Plugin/BlackwaterGraphics/BWAtmospherePost.usf in PP custom node")


def create_niagara_from_recipe(recipe: dict) -> None:
    _ensure_dir(FX_DIR)
    name = recipe.get("system", {}).get("name", "NS_BW_ChemicalMist")
    asset_path = f"{FX_DIR}/{name}"
    if unreal.EditorAssetLibrary.does_asset_exist(asset_path):
        unreal.log(f"{TASK}: Niagara asset exists {asset_path}")
        return

    # Niagara asset factories differ by engine version; create empty system if available.
    asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
    factory = None
    for factory_name in ("NiagaraSystemFactoryNew",):
        try:
            factory = getattr(unreal, factory_name)()
            break
        except AttributeError:
            continue
    if factory is None:
        unreal.log_warning(
            f"{TASK}: NiagaraSystemFactoryNew unavailable — create {asset_path} manually from recipe "
            f"{recipe.get('assetPath')}"
        )
        # Persist recipe copy beside content for artists
        return

    system = asset_tools.create_asset(name, FX_DIR, unreal.NiagaraSystem, factory)
    if system:
        unreal.EditorAssetLibrary.save_asset(asset_path)
        unreal.log(f"{TASK}: created Niagara shell {asset_path}; author emitters per NiagaraChemicalMist.json")


def main() -> None:
    unreal.log(f"{TASK}: starting asset creation")
    catalog = _load_json("Data/Graphics/PBRMaterialCatalog.json")
    niagara = _load_json("Data/Graphics/NiagaraChemicalMist.json")
    create_pbr_master(catalog)
    create_chemical_pool_material()
    create_post_process_material()
    create_niagara_from_recipe(niagara)
    unreal.EditorAssetLibrary.save_directory(CONTENT_ROOT)
    unreal.log(f"{TASK}: done — verify materials in PIE; GPU/mobile still require device tests")


if __name__ == "__main__":
    main()
