#!/usr/bin/env python3
"""Inspect actual objective wrapping and button hit areas across all 53 steps."""
import json
import os
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    failures = {}
    for w, h in [tuple(map(int, v.split('x'))) for v in sys.argv[1:]]:
        ctx = browser.new_context(viewport={'width':w,'height':h}, is_mobile=True, has_touch=True)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("""const raf=requestAnimationFrame.bind(window);
            window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);""")
        page.goto(os.environ['GAME_URL']+'?test', wait_until='domcontentloaded', timeout=90000)
        page.tap('#trainingLaunch')
        results = page.evaluate("""() => {
          __ebm.step(.05); __bwTut.frame();
          const issues=[], ids=[];
          for(let n=0;n<=53;n++){
            const id=__bwTut.engine.current()?.id||'complete';
            ids.push(id);
            if(id==='complete')bwGuidanceSheet(null);
            const card=$('bwTutCard'), copy=$('bwTutText');
            if(copy.scrollHeight>copy.clientHeight+1)issues.push(id+': clipped instruction');
            const area=card.getBoundingClientRect();
            if(card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1)issues.push(id+': card overflow');
            for(const button of [$('bwTutHead'),...$('bwTutBtns').children]){
               const r=button.getBoundingClientRect();
               const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
               if(r.height<44||r.width<44||r.right>area.right+1||!button.contains(top))
                 issues.push(id+': hit target '+button.id);
            }
            if(id!=='complete'){ __bwTut.skipStep(); __bwTut.frame(); }
          }
          return {count:new Set(ids).size, last:ids.at(-1), issues};
        }""")
        if results['count'] != 54 or results['last'] != 'complete':
            results['issues'].append('not all 53 steps and completion reached')
        results['issues'].extend(errors)
        if results['issues']:
            failures[f'{w}x{h}'] = results['issues']
        print(f"{w}x{h}: {results['count']} screens, {len(results['issues'])} layout failures")
        ctx.close()
    browser.close()
if failures:
    print(json.dumps(failures, indent=2))
    sys.exit(1)
