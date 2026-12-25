#!/bin/bash
# correr.sh DIRECCION ICONO : en un iPhone simulado agrega el ícono, lo abre con red, corta la red y lo abre en frío.
set -u
URL=$1; ICONO=$2; SITIO=$(echo "$URL" | cut -d/ -f3); S=/tmp/salida; rm -rf $S; mkdir -p $S
xcodegen generate -q; swiftc -O ocr.swift -o /tmp/ocr || exit 1
RT=$(xcrun simctl list runtimes -j | python3 -c 'import json,sys;r=[x for x in json.load(sys.stdin)["runtimes"] if x["isAvailable"] and x["platform"]=="iOS"];r.sort(key=lambda x:[int(n) for n in x["version"].split(".")]);print(r[-1]["identifier"],r[-1]["version"])')
TIPO=$(xcrun simctl list devicetypes -j | python3 -c 'import json,sys;import re;t=[(int(m.group(1)),x["identifier"]) for x in json.load(sys.stdin)["devicetypes"] for m in [re.search(r"iPhone-(\d+)-Pro-Max$",x["identifier"])] if m];print(max(t)[1])')
ID=$(xcrun simctl create prueba "$TIPO" "${RT% *}" 2>&1 | grep -oE '[0-9A-F]{8}(-[0-9A-F]{4}){3}-[0-9A-F]{12}' | tail -1); echo "iOS ${RT#* } · $TIPO" | tee $S/equipo.txt
xcrun simctl boot $ID; xcrun simctl bootstatus $ID >/dev/null
xcodebuild build-for-testing -project IconoSinRed.xcodeproj -scheme Prueba -destination "id=$ID" -derivedDataPath dd -quiet || exit 1
mira(){ f=$1; t=$(/tmp/ocr "$S/$f.png" "$S/$f.jpg"); v="NO SE SABE"
  case "$t" in *"no internet"*|*"not connected"*|*"open the page"*|*"Open Page"*) v="ERROR DE RED";; *"Listo para trabajar"*) v="ABRE Y LISTO";; *"Inicia sesi"*|*"CONTROL MAQUINARIA"*) v="ABRE";; esac
  echo "RESULTADO $f: $v :: $(echo "$t" | cut -c1-700)"; [ "${2:-}" = foto ] && { echo "FOTO $f"; base64 -i "$S/$f.jpg" | fold -w 3000 | sed 's/^/B64 /'; echo "FIN $f"; }; return 0; }
paso(){ echo "== $1"; TEST_RUNNER_PASO=$1 TEST_RUNNER_ICONO="$ICONO" TEST_RUNNER_SALIDA=$S xcodebuild test-without-building -project IconoSinRed.xcodeproj -scheme Prueba -destination "id=$ID" -derivedDataPath dd -only-testing:Prueba/Prueba/$2 > $S/$1.log 2>&1; r=$?; grep -E "error:" $S/$1.log | cut -c1-300
  if [ $r != 0 ] || [ $2 != test1Agregar ]; then for g in $(ls $S/$1-*.png | xargs -n1 basename | sed 's/.png//'); do mira $g foto; done; fi; return $r; }
reinicia(){ xcrun simctl shutdown $ID; xcrun simctl boot $ID; xcrun simctl bootstatus $ID >/dev/null; sleep 8; }
dns(){ sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder; sleep 2; }
xcrun simctl openurl $ID "$URL"; sleep 15
paso 1-agregar test1Agregar || exit 2
paso 2-con-red test2ConRed || exit 3
paso 3-con-red-otra-vez test2ConRed || exit 3
printf '127.0.0.1 %s\n::1 %s\n' $SITIO $SITIO | sudo tee -a /etc/hosts >/dev/null; dns
paso 4-sin-sitio test3SinRed
reinicia; paso 5-sin-sitio-reiniciado test3SinRed
sudo sed -i '' "/ $SITIO\$/d" /etc/hosts; dns
# como el modo avión: el equipo entero sin red, por poco tiempo y con vuelta asegurada
REDES=$(ifconfig -lu | tr ' ' '\n' | grep '^en'); (sleep 240; for r in $REDES; do sudo ifconfig $r up; done) & V=$!
for r in $REDES; do sudo ifconfig $r down; done; sleep 3
paso 6-sin-red test3SinRed
for r in $REDES; do sudo ifconfig $r up; done; kill $V 2>/dev/null; sleep 10
