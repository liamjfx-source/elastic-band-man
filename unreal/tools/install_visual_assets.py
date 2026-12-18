"""Install the existing R2 source world and HD character in one editor session.
Usage: py ".../install_visual_assets.py" "D:/R2_unpacked" "D:/Meshy_AI_Tanglewraith_20261218_animate.zip"
Stop PIE first; existing imported folders are not overwritten.
"""
from pathlib import Path
import argparse
import importlib.util
import tempfile
import os
from zipfile import ZipFile
from pathlib import PurePosixPath
import unreal

def module(name, path):
    spec=importlib.util.spec_from_file_location(name,path)
    result=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('world_directory',type=Path,nargs='?',default=os.environ.get('BW_WORLD_ASSETS'))
    parser.add_argument('character_zip',type=Path,nargs='?',default=os.environ.get('BW_CHARACTER_ZIP'))
    args=parser.parse_args()
    editor=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    assets=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    if editor.is_in_play_in_editor():raise RuntimeError('Stop Play in Editor first')
    if unreal.EditorLoadingAndSavingUtils.get_dirty_map_packages():raise RuntimeError('Save or discard current map changes before importing')
    here=Path(__file__).resolve().parent
    hd=module('bw_hd_import',here.parent/'character-hd'/'import_tanglewraith.py')
    world=module('bw_world_import',here/'import_browser_world.py')
    canonical=hd.DEST+'/Mesh/SK_Tanglewraith'
    if not assets.does_asset_exist(canonical):
        if assets.does_directory_exist(hd.DEST):
            raise RuntimeError('Existing HD import requires migration to canonical asset names; do not overwrite')
        with tempfile.TemporaryDirectory(prefix='blackwater-hd-') as tmp:
            stage_dir=Path(tmp)/'stage'
            report=hd.stage(args.character_zip.resolve(),stage_dir)
            hd.editor_import(stage_dir,report['members'])
    else:
        unreal.log('Existing canonical HD character retained.')
    world.ROOT=world.ROOT+'/RecoveryR4'
    level=world.ROOT+'/Source_'+world.PIN[:8]+'/Maps/NativeLooks_world'
    dressed=level+'_Dressed'
    if assets.does_asset_exist(dressed):
        if not editor.load_level(dressed):raise RuntimeError('Unable to open dressed recovery world')
    else:
        source=args.world_directory.resolve()
        repair=module('bw_geometry_repair',here/'repair_world_geometry.py')
        decorate=module('bw_decorate',here/'dress_recovery_world.py')
        def install(source_folder):
            if not assets.does_asset_exist(level):
                # Repair a copy: retain original source manifest for prop validation.
                import shutil
                with tempfile.TemporaryDirectory(prefix='blackwater-repair-r4-') as tmp:
                    stage=Path(tmp)/'source'
                    shutil.copytree(source_folder,stage)
                    unreal.log(f'Recovery R4 duplicate faces removed: {repair.clean(stage)}')
                    world.run(stage,'world',walk=True,native_review=True,repair_atlases=True)
            decorate.run(world,source_folder)
        if source.is_dir():
            install(source)
        else:
            with tempfile.TemporaryDirectory(prefix='blackwater-world-') as tmp:
                root=Path(tmp)
                with ZipFile(source) as archive:
                    total=0
                    for item in archive.infolist():
                        name=PurePosixPath(item.filename)
                        total+=item.file_size
                        if name.is_absolute() or '..' in name.parts or '\\' in item.filename or ':' in item.filename or total>500_000_000:
                            raise ValueError('Unsafe or oversized world archive')
                    archive.extractall(root)
                manifests=list(root.rglob('world-export.json'))
                if len(manifests)!=1:raise RuntimeError('Expected exactly one world-export.json')
                install(manifests[0].parent)
    unreal.log('Blackwater visual assets installed. Press Play at Default Player Start.')

if __name__=='__main__':main()
