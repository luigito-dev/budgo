#!/bin/sh
# Arma www/index.html para la app de Android: toma index.html (la misma app de la web),
# le quita lo que solo sirve en la web (manifest y service worker) y le añade las piezas de Capacitor y native.js.
set -e
cd "$(dirname "$0")/.."
VER="${APP_VERSION_NAME:-dev}"
mkdir -p www
NM=node_modules/@capacitor
python3 - "$VER" <<'PY'
import re,sys
ver=sys.argv[1]
s=open('index.html',encoding='utf-8').read()
s='\n'.join(l for l in s.split('\n') if not re.search(r'rel="manifest"|rel="apple-touch-icon"|fonts\.googleapis|fonts\.gstatic',l))
i=s.rfind('<script>');j=s.find('</script>',i)+9
assert 'serviceWorker' in s[i:j]
s=s[:i]+s[j:]
NM='node_modules/@capacitor/'
cap=open(NM+'core/dist/capacitor.js',encoding='utf-8').read()+'\n'+''.join(open(NM+p,encoding='utf-8').read()+'\n' for p in ['local-notifications/dist/plugin.js','preferences/dist/plugin.js','app/dist/plugin.js','browser/dist/plugin.js'])
nat=open('native/native.js',encoding='utf-8').read().replace('__APP_VERSION__',ver)
# Capacitor va antes del script de la app; native.js después
k=s.find('<script>')
s=s[:k]+'<script>window.BUDGO_NATIVE=true;\n'+cap+'</script>\n'+s[k:]
s=s.replace('</body>','<script>\n'+nat+'\n</script>\n</body>',1)
open('www/index.html','w',encoding='utf-8').write(s)
print('www/index.html listo (versión '+ver+')')
PY
cp icon-192.png icon-512.png www/ 2>/dev/null || true
