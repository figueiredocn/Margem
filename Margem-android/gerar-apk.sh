#!/bin/bash
# Gera o APK com ferramentas do Debian/Ubuntu: aapt, apksigner, zipalign, dalvik-exchange, libandroid-23-java e um JDK.
# Uso: ./gerar-apk.sh pasta-da-interface chave.jks senha saida.apk
set -e
export JAVA_TOOL_OPTIONS=
J=/usr/lib/android-sdk/platforms/android-23/android.jar; AQUI=$(cd "$(dirname "$0")" && pwd); T=$(mktemp -d)
mkdir -p "$T/assets" "$T/gen" "$T/cls"; cp -r "$1" "$T/assets/web"
aapt package -f -m -J "$T/gen" -M "$AQUI/AndroidManifest.xml" -S "$AQUI/res" -I $J -A "$T/assets" -F "$T/a.apk"
javac -Xlint:-options -nowarn --release 8 -cp $J -d "$T/cls" $(find "$AQUI/src" "$T/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$T/classes.dex" "$T/cls"
(cd "$T" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$T/a.apk" "$T/b.apk"
apksigner sign --ks "$2" --ks-pass "pass:$3" --out "$4" "$T/b.apk"
apksigner verify --print-certs "$4" | head -2
echo "$T"
