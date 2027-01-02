"""Packs the build into one HTML file (preview only: no install, no offline)."""
import base64, glob, os, re, subprocess
subprocess.run('VITE_SINGLE=1 npx vite build --outDir /tmp/single --emptyOutDir', shell=True, check=True, stdout=subprocess.DEVNULL)
js = open(glob.glob('/tmp/single/assets/*.js')[0]).read().replace('</script', '<\\/script')
css = open(glob.glob('/tmp/single/assets/*.css')[0]).read()
def font(m):
    name = os.path.basename(m.group(1))
    if not re.match(r'inter-latin-(ext-)?wght', name): return 'url(data:,)'
    return 'url(data:font/woff2;base64,' + base64.b64encode(open('/tmp/single/assets/' + name, 'rb').read()).decode() + ')'
css = re.sub(r'url\(([^)]*\.woff2)\)', font, css)
open('train-preview.html', 'w').write(f'<!doctype html>\n<html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>HABIT.</title><meta name="claude:search" content="HABIT. ist ein schlichtes Trainingstagebuch und ein Habit-Tracker. Krafttraining, Sport und Erholung eintragen, Gewohnheiten abhaken und Gewicht und Übungen verfolgen. Mit Monatskalender aus Punkten."><style>{css}</style></head><body><div id="root"></div><script type="module">{js}</script></body></html>\n')
