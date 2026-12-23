// Uma versão só para o projeto inteiro.
//   node ferramentas/versao.mjs            mostra e confere (sai com erro se algum arquivo divergir)
//   node ferramentas/versao.mjs 1.3.0      muda em todos os arquivos
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url)), W = 'Margem-programa/', A = 'Margem-android/AndroidManifest.xml';
const codigo = v => { const [a, b, c] = v.split('.').map(Number); return String(a * 10000 + b * 100 + c); };
const LUGARES = [
  ['Margem/js/versao.js', /(VERSAO = ')([^']+)(')/],
  [W + 'package.json', /("version": ")([^"]+)(")/],
  [W + 'package-lock.json', /^(\{\s*"name": "margem",\s*"version": ")([^"]+)(")/],
  [W + 'package-lock.json', /("": \{\s*"name": "margem",\s*"version": ")([^"]+)(")/],
  [W + 'src-tauri/Cargo.toml', /^(\[package\]\s*name = "margem"\s*version = ")([^"]+)(")/],
  [W + 'src-tauri/Cargo.lock', /(name = "margem"\r?\nversion = ")([^"]+)(")/],
  [W + 'src-tauri/tauri.conf.json', /("version": ")([^"]+)(")/],
  [A, /(android:versionName=")([^"]+)(")/],
  [A, /(android:versionCode=")([^"]+)(")/, codigo],
];
const nova = process.argv[2];
if (nova && !/^\d+\.\d{1,2}\.\d{1,2}$/.test(nova)) { console.error('Use três números, como 1.3.0.'); process.exit(2); }
let certo = nova, falhas = 0;
for (const [arq, re, conv = v => v] of LUGARES) {
  const t = readFileSync(raiz + arq, 'utf8'), m = re.exec(t);
  if (!m) { console.error(`${arq}: versão não encontrada`); falhas++; continue; }
  certo ??= m[2];
  if (nova) writeFileSync(raiz + arq, t.replace(re, (_, a, _v, z) => a + conv(nova) + z));
  else if (m[2] !== conv(certo)) { console.error(`${arq}: ${m[2]}, esperado ${conv(certo)}`); falhas++; }
}
console.log(falhas ? 'As versões não batem.' : `Versão ${certo} em todos os arquivos.`); process.exit(falhas ? 1 : 0);
