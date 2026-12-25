#!/bin/bash
# correr_datos.sh DIRECCION ICONO : la misma página publicada, servida aquí con una nube y unos datos inventados.
# En un iPhone simulado: ícono, entra con red, se corta, cambia de empresa, ve las horas, guarda un día, se reinicia y vuelve la red.
set -u
URL=$1; ICONO=$2; S=/tmp/salida; W=/tmp/pagina; rm -rf $S $W; mkdir -p $S $W/lib $W/icons $W/loc
for f in index.html:/ sw.js manifest.webmanifest version.json loc/CO.json icons/icon-192.png icons/icon-512.png icons/apple-touch-icon.png $(for l in firebase-app-compat-10.14.1 firebase-auth-compat-10.14.1 firebase-firestore-compat-10.14.1 firebase-app-check-compat-10.14.1 html2canvas-1.4.1.min jspdf-2.5.1.umd.min; do echo lib/$l.js; done); do
  a=${f%%:*}; u=${f#*:}; curl -sfL --retry 3 -o "$W/$a" "${URL%/}/${u#/}" || echo "no bajó $a"; done
cat $W/version.json
node datos/servidor.cjs $W > $S/nube.txt 2>&1 & sleep 2; nube(){ echo "== nube $1: $(curl -s localhost:7000/$1)"; }
LOCAL=http://localhost:5101/
xcodegen generate -q; swiftc -O ocr.swift -o /tmp/ocr || exit 1
# primero crea un iPhone nuevo; si el equipo no trae la lista de modelos, usa uno de los que ya trae
sale(){ xcrun simctl list -j 2>/dev/null | python3 -c '
import json,sys,re
d=json.load(sys.stdin);v=lambda x:[int(n) for n in x["version"].split(".")];n=lambda t:int((re.search(r"iPhone-(\d+)",t) or [0,0])[1])
r=[x for x in d["runtimes"] if x.get("isAvailable") and "iOS" in x["identifier"]];r.sort(key=v);r=r[-1]
t=[x["identifier"] for x in r.get("supportedDeviceTypes",[]) if "iPhone" in x["identifier"]] or [x["identifier"] for x in d["devicetypes"] if "iPhone" in x["identifier"]]
t.sort(key=lambda x:(x.endswith("Pro-Max"),n(x)));e=[x["udid"] for x in d["devices"].get(r["identifier"],[]) if "iPhone" in x["name"]]
print(r["identifier"],r["version"],t[-1] if t else "-",e[-1] if e else "-")'; }
for i in 1 2 3 4 5 6; do read RT VER TIPO YA < <(sale); [ -n "${VER:-}" ] && break; sleep 20; done
echo "iOS $VER · $TIPO"
C=$(xcrun simctl create prueba "$TIPO" "$RT" 2>&1); ID=$(echo "$C" | grep -oE '[0-9A-Fa-f]{8}(-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}' | tail -1)
[ -n "$ID" ] || { echo "== no se creó, uso el que ya trae: $C"; ID=$YA; }
[ "$ID" != - ] || { xcrun simctl list | head -60; exit 1; }
xcrun simctl boot $ID; xcrun simctl bootstatus $ID >/dev/null
xcodebuild build-for-testing -project IconoSinRed.xcodeproj -scheme Prueba -destination "id=$ID" -derivedDataPath dd -quiet || exit 1
mira(){ f=$1; t=$(/tmp/ocr "$S/$f.png" "$S/$f.jpg"); echo "RESULTADO $f: :: $(echo "$t" | cut -c1-900)"; echo "FOTO $f"; base64 -i "$S/$f.jpg" | fold -w 3000 | sed 's/^/B64 /'; echo "FIN $f"; }
paso(){ echo "== $1"; TEST_RUNNER_PASO=$1 TEST_RUNNER_ICONO="$ICONO" TEST_RUNNER_SALIDA=$S xcodebuild test-without-building -project IconoSinRed.xcodeproj -scheme Prueba -destination "id=$ID" -derivedDataPath dd -only-testing:Prueba/Prueba/$2 > $S/$1.log 2>&1; r=$?; grep -E "error:|^ICONOS" $S/$1.log | cut -c1-600
  if [ $r != 0 ] || [ $2 != test1Agregar ]; then for g in $(ls $S/$1-*.png | xargs -n1 basename | sed 's/.png//'); do mira $g foto; done; fi; return $r; }
reinicia(){ xcrun simctl shutdown $ID; xcrun simctl boot $ID; xcrun simctl bootstatus $ID >/dev/null; sleep 8; }
xcrun simctl openurl $ID "$LOCAL"; sleep 15
paso 1-agregar test1Agregar || exit 2
paso 2-con-red test2ConRed; nube estado
nube corta
paso 3-sin-red test2ConRed; nube estado
reinicia; paso 4-sin-red-reiniciado test2ConRed; nube estado
nube vuelve
paso 5-vuelve-la-red test2ConRed; nube estado
grep PILOTO $S/nube.txt | tail -1
