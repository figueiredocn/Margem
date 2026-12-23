<p align="center"><img src="Margem/identidade/icone-gatinhos-256.png" width="128" alt="Ícone da Margem: um caderno com dois gatos espiando"></p>
<h1 align="center">Margem</h1>
<p align="center">Leitor de PDF e livros, caderno e editor no mesmo lugar, feito para estudar.<br>
<a href="https://github.com/figueiredocn/Margem/releases/latest"><b>Baixar para Windows e Android</b></a></p>

- **Ler e marcar:** PDF, EPUB, FB2, MOBI, AZW3, CBZ e imagens. Voz alta, marcadores, miniaturas e papel creme ou escuro.
- **Escrever à mão:** quatro tipos de caneta, laço, formas, borracha por trecho e 159 símbolos prontos. No PDF, na nota e nos quadros.
- **Referenciar:** um trecho do PDF vira referência, entra no índice e pode ser citado na nota. Um toque volta à página.
- **Escrever documentos:** editor completo, com Word, ABNT, versões, mapas mentais e diagramas.
- **Estudar:** glossário, revisão espaçada, gravação que acompanha a escrita e notas com senha.

Os dados ficam no seu aparelho. Não há conta nem servidor.

## Instalar
| Sistema | Arquivo |
|---|---|
| Windows 10 ou 11 | `Instalar.Margem.exe` |
| Android 8 ou mais novo | `Margem.apk` |

O Windows pode mostrar um aviso do SmartScreen, porque o instalador não tem certificado comercial: **Mais informações > Executar assim mesmo**. Depois disso, a Margem avisa quando houver versão nova.

## O código
| Pasta | O que é |
|---|---|
| [`Margem`](Margem/LEIA-ME.md) | A interface, igual em todos os aparelhos. Abre sozinha no navegador por `Margem.html` |
| [`Margem-programa`](Margem-programa/LEIA-ME.md) | Programa Windows (Tauri 2, Rust, SQLite) |
| [`Margem-android`](Margem-android/LEIA-ME.md) | App Android (Java, WebView) |
| `ferramentas` | Versão única e publicação |

### Lançar uma versão
```bash
node ferramentas/versao.mjs 1.3.0   # muda o número em todos os arquivos
node ferramentas/versao.mjs         # confere se todos batem
```
Gere o instalador e o APK, e publique com `ferramentas/publicar.sh`. Os aparelhos que já têm a Margem recebem o aviso em até um dia.
