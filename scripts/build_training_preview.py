"""Package the pinned Grok tutorial assembly without changing the main game.

Assemble the chosen tutorial commit in a separate checkout with assemble.py,
then pass that checkout's *Pages loader*, not the standalone game, here.
"""
import argparse
import re
from pathlib import Path

PREVIEW_KEYS = {
    "ebm-blackwater-03-": "ebm-orientation-preview-01-",
    "ebm-camera": "ebm-orientation-preview-camera",
    "ebm-mission-tracker-simple": "ebm-orientation-preview-mission-tracker",
}


def one(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected exactly one preview anchor: {old}")
    return text.replace(old, new, 1)


def build(path, sha):
    if not re.fullmatch("[a-f0-9]{40}", sha):
        raise ValueError("Pass the pinned, full tutorial commit SHA")
    loader = path.read_text()
    if "@@ENDSCRIPT@@" not in loader or "bwGuidanceInit" not in loader:
        raise ValueError("Input must be the assembled Pages tutorial loader")
    for key, replacement in PREVIEW_KEYS.items():
        if key not in loader:
            raise ValueError(f"Missing known storage namespace: {key}")
        loader = loader.replace(key, replacement)
    loader = one(loader,"b.textContent='▶ PLAY TUTORIAL'","b.textContent='PLAY TUTORIAL'")
    loader = one(loader,'<h2 id="sub">BLACKWATER · 0.15.18</h2>',
        '<h2 id="sub">BLACKWATER · TUTORIAL PLAYTEST</h2>')
    # Make the preview purpose and escape route clear without changing the canonical game or its URLs.
    anchor = "startBtn.after(b);b.addEventListener"
    loader = one(loader, anchor, """startBtn.after(b);
 const note=document.createElement('p');note.className='bwPreviewNote';
 note.textContent='Early playtest: learn to look, walk, sprint, heal with bands, use the map and jump. Your main game save stays separate.';
 L.append(note);
 const back=document.createElement('a');back.className='bwPreviewBack';
 back.href='./Blackwater.html';back.textContent='Back to the main game';L.append(back);
 b.addEventListener""")
    css="""<style>
    #overlay .fg-launchers{display:flex;flex-direction:column;align-items:center;gap:7px;max-width:min(100%,520px)}
    #trainingLaunch{min-height:48px;font-weight:800;padding:12px 20px;background:#f1cb73;color:#15211c}
    .bwPreviewNote{max-width:440px;margin:6px auto;color:#d4e1d8;font:14px/1.4 system-ui;text-align:center}
    .bwPreviewBack{display:inline-block;padding:9px;color:#e7d5a5;font:14px system-ui}
    #overlay #start,#overlay label:has(> #sandbox),#overlay #newWorld,#overlay #tutorialLaunch,#overlay #intro,#overlay #controls{display:none!important}
    </style>"""
    loader = one(loader, '<div id="overlay">', css+'<div id="overlay">')
    loader=one(loader, '<title>Blackwater 0.15.18 · Training Awakening</title>',
        '<title>Blackwater · Interactive Tutorial Preview</title>')
    loader=one(loader,"bwTutLeave(done?{resume:true}:{})","bwTutLeave({resume:false})")
    loader=one(loader,"bwGuidanceSheet(null);bwTutLeave({resume:true})","bwGuidanceSheet(null);bwTutLeave({resume:false})")
    loader=loader.replace("Leave Training & Enter Blackwater","Leave Training & Return to Preview Menu")
    loader=one(loader,"bwFac.engine.skipTutorial();return bwTutLeave({resume:true})",
        "bwFac.engine.skipTutorial();return bwTutLeave({resume:false})")
    loader=loader.replace("🏁 Enter Blackwater","🏁 Return to preview menu")
    loader=loader.replace("Skip training · go to Blackwater","Skip training · return to menu")
    loader=loader.replace("Yes, go to Blackwater","Yes, return to menu")
    return loader.replace("</head>",'<meta name="robots" content="noindex">\n<!-- Tutorial preview source: '+sha+' -->\n</head>',1)


if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("loader",type=Path)
    p.add_argument("sha")
    p.add_argument("output",type=Path)
    args=p.parse_args()
    args.output.write_text(build(args.loader,args.sha))
