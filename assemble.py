"""Build offline and GitHub Pages versions from the same game and original assets."""
from hashlib import sha256
from pathlib import Path
import argparse

ROOT=Path(__file__).resolve().parent
DOCS=ROOT/'docs'
SRC=ROOT/'construction'
ASSET_FILE='Blackwater-v0.12.7.html'
DIGEST='9e12d9a71078d78a3244f501f8e437534f972deaf40136e9753b5a3848dd929e'

def read(path):
    return path.read_text(encoding='utf-8')

def build(standalone):
    raw=(DOCS/ASSET_FILE).read_bytes()
    if sha256(raw).hexdigest()!=DIGEST:
        raise ValueError('Expected unchanged original v0.12.7 model data')
    # Preserve the original packed model and cover data without a second Pages copy.
    assets=[line for line in raw.decode().split('\n') if len(line)>20000]
    assert len(assets)==4
    js='\n'.join(read(SRC/file) for file in ['pieces.js','placement.js','stock.js','controls.js','plant.js','render.js'])
    story='\n'.join(read(ROOT/'progression'/file) for file in ['story.js','power.js','grid.js','interface.js','map.js'])
    game=read(ROOT/'source.html').replace('@@BUILD@@',js).replace('@@PROGRESSION@@',story)
    # Isolate CommonJS world modules so their constants cannot collide with
    # each other or the existing browser script. Both builds use this source.
    def world_module(file):
        content=read(ROOT/'world'/file)
        assert '</script>' not in content and '@@' not in content
        return '(function(){const module={exports:{}};\n'+content+'\nreturn module.exports;})()'
    world='const BWWorldRuntime=(function(){const spatial='+world_module('spatial-index.js')+';const regions='+world_module('regions.js')+';const host='+world_module('runtime-static.js')+';return host.createStaticCollisionHost(spatial,regions);})();'
    assert game.count('@@WORLD_RUNTIME@@')==1
    game=game.replace('@@WORLD_RUNTIME@@',world)
    game=game.replace('@@CSS@@',read(SRC/'build.css')).replace('@@UI@@',read(SRC/'interface.html'))
    for key,file in [('@@GUIDE_HTML@@','guide.html'),('@@GUIDE_CSS@@','guide.css'),('@@GUIDE_JS@@','guide.js'),('@@TRAINING_JS@@','training.js')]:
        assert game.count(key)==1
        game=game.replace(key,read(ROOT/'tutorial'/file))
    facility='\n'.join(read(ROOT/'tutorial'/file) for file in ['objectives.js','facility.js','guidance.js'])
    assert game.count('@@TRAINING_FACILITY_JS@@')==1 and '@@' not in facility and '</script>' not in facility
    game=game.replace('@@TRAINING_FACILITY_JS@@',facility)
    # WORLD-03B2: isolated map module namespaces with one explicit dependency.
    def map_module(file,dependency=''):
        content=read(ROOT/'world'/file)
        assert '</script>' not in content and '@@' not in content
        return '(function(){const module={exports:{}};'+dependency+'\n'+content+'\nreturn module.exports;})()'
    map_js="const BWWorldMap=(function(){const regions="+map_module('regions.js')+";const projection="+map_module('map-projection.js',"const require=name=>{if(name==='./regions')return regions;throw Error('Unknown map dependency '+name);};")+";const runtime="+map_module('runtime-map.js')+";return runtime.createRuntimeMap(projection);})();"
    assert game.count('@@WORLD_MAP@@')==1
    game=game.replace('@@WORLD_MAP@@',map_js)
    offline=game
    for i,data in enumerate(assets):
        key=f'@@ASSET_{i}@@'
        assert game.count(key)==1
        offline=offline.replace(key,data)
    standalone.parent.mkdir(parents=True,exist_ok=True)
    standalone.write_text(offline,encoding='utf-8')
    assert game.count('</script>')==1
    loader=read(SRC/'loader.html').replace('@@BASE@@',ASSET_FILE).replace('@@SHA@@',DIGEST)
    loader=loader.replace('@@GAME@@',game.replace('</script>','@@ENDSCRIPT@@'))
    assert '@@BASE@@' not in loader and '@@SHA@@' not in loader and '@@GAME@@' not in loader
    assert f"fetch('./{ASSET_FILE}')" in loader
    (DOCS/'Blackwater.html').write_text(loader,encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--standalone',type=Path,default=ROOT/'dist'/'Blackwater.html')
    build(parser.parse_args().standalone)
