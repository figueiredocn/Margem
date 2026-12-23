# Margem para Windows

Código do programa instalado, feito em Tauri 2 (Rust + WebView2). A interface é a pasta `Margem`, ao lado desta.

## Onde ficam os dados
| O quê | Onde |
|---|---|
| Notas, marcações, referências | `%APPDATA%\br.figueiredocn.margem\margem.db` (SQLite) |
| PDFs importados | `Documentos\Margem\PDFs` |
| EPUB e outros livros, como vieram | `Documentos\Margem\Livros originais` |
| Gravações das notas | `Documentos\Margem\Gravações` |
| Cópias automáticas, uma por dia, últimas 14 | `Documentos\Margem\Cópias automáticas` |

Não apague nem renomeie arquivos nessas pastas: o programa procura cada um pelo nome. As cópias automáticas guardam o banco, não os PDFs nem as gravações. Para levar tudo a outro computador, use Ajustes e cópia > Salvar cópia de segurança.

## Sincronizar computadores
Em Ajustes e cópia > Sincronizar entre computadores, escolha a mesma pasta do OneDrive ou do Google Drive em cada um. A Margem cria nela `Margem sincronizada`. Cada computador grava só o próprio arquivo e lê os dos outros. Vale a alteração mais recente; a versão vencida de uma nota fica em Versões.

## Gerar o instalador
Precisa de Node, Rust e das ferramentas de C++ do Visual Studio.

```powershell
Remove-Item web -Recurse -ErrorAction Ignore
Copy-Item ..\Margem web -Recurse
npm install
npm run tauri build
```

O instalador sai em `src-tauri\target\release\bundle\nsis`. Para uma versão nova, rode `node ferramentas/versao.mjs 1.3.0` na raiz do repositório.

O `tauri build` também assina o pacote de atualização. Para isso, defina antes `TAURI_SIGNING_PRIVATE_KEY` (conteúdo de `margem-atualizacao.key`) e `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.

## Atualização
O programa consulta a última versão publicada em `figueiredocn/Margem`, avisa e, com a sua ordem, baixa e instala. Só aceita instalador assinado com a chave da Margem.

`npm run tauri dev` abre em modo de teste. `cargo test`, em `src-tauri`, confere o banco, as cópias e a restauração.
