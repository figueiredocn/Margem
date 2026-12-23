#!/bin/bash
# Publica a versão atual no GitHub. Precisa do gh autenticado.
# Uso: ferramentas/publicar.sh instalador.exe instalador.exe.sig app.apk novidades.md
set -euo pipefail
cd "$(dirname "$0")/.."; [ $# -eq 4 ] || { sed -n 2,3p "$0"; exit 2; }
REPO=figueiredocn/Margem; node ferramentas/versao.mjs; V=$(sed -n "s/.*VERSAO = '\([^']*\)'.*/\1/p" Margem/js/versao.js)
T=$(mktemp -d); cp "$1" "$T/Instalar.Margem.exe"; cp "$3" "$T/Margem.apk"
SIG=$(cat "$2") NOTAS=$(cat "$4") V=$V REPO=$REPO node -e '
const { V, SIG, NOTAS, REPO } = process.env;
console.log(JSON.stringify({ version: V, notes: NOTAS, pub_date: new Date().toISOString(), platforms: { "windows-x86_64": { signature: SIG.trim(), url: `https://github.com/${REPO}/releases/download/v${V}/Instalar.Margem.exe` } } }, null, 2))' > "$T/latest.json"
# nasce como rascunho e só aparece quando todos os arquivos já subiram
gh release create "v$V" --repo $REPO --target "$(git rev-parse HEAD)" --title "Margem $V" --notes-file "$4" --draft "$T/Instalar.Margem.exe" "$T/Margem.apk" "$T/latest.json"
gh release edit "v$V" --repo $REPO --draft=false --latest
