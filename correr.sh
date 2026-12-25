#!/bin/bash
# correr.sh DIRECCION ICONO : en un iPhone simulado agrega el ícono, lo abre con red, corta la red y lo abre en frío.
set -u
URL=$1; ICONO=$2; SITIO=$(echo "$URL" | cut -d/ -f3); S=/tmp/salida; rm -rf $S; mkdir -p $S
xcodegen generate -q
RT=$(xcrun simctl list runtimes -j | python3 -c 'import json,sys;r=[x for x in json.load(sys.stdin)["runtimes"] if x["isAvailable"] and x["platform"]=="iOS"];r.sort(key=lambda x:[int(n) for n in x["version"].split(".")]);print(r[-1]["identifier"],r[-1]["version"])')
TIPO=$(xcrun simctl list devicetypes -j | python3 -c 'import json,sys;t=[x["identifier"] for x in json.load(sys.stdin)["devicetypes"] if "iPhone" in x["name"] and "Pro-Max" in x["identifier"]];print(t[-1])')
ID=$(xcrun simctl create prueba "$TIPO" "${RT% *}"); echo "iOS ${RT#* } · $TIPO" | tee $S/equipo.txt
xcrun simctl boot $ID; xcrun simctl bootstatus $ID >/dev/null
xcodebuild build-for-testing -project IconoSinRed.xcodeproj -scheme Prueba -destination "id=$ID" -derivedDataPath dd -quiet || exit 1
paso(){ echo "== $1"; TEST_RUNNER_PASO=$1 TEST_RUNNER_ICONO="$ICONO" TEST_RUNNER_SALIDA=$S xcodebuild test-without-building -project IconoSinRed.xcodeproj -scheme Prueba -destination "id=$ID" -derivedDataPath dd -only-testing:Prueba/Prueba/$2 > $S/$1.log 2>&1; r=$?; grep -E "RESULTADO|error:" $S/$1.log | cut -c1-400; return $r; }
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
echo "== RESUMEN $(cat $S/equipo.txt)"; for f in $S/*-resultado.txt; do echo "$(basename $f): $(cut -c1-160 $f)"; done
