# Margem

Leitor de PDF, caderno, editor de documentos, mapas mentais e diagramas no mesmo lugar.

Esta pasta é a versão do navegador e o código da interface. Para o dia a dia, prefira o programa instalado (`Instalar Margem 1.2.0.exe`, na pasta acima). Esta aqui abre com dois cliques em `Margem.html`, no Edge ou no Chrome.

## Onde ficam os dados (versão do navegador)
Tudo fica no armazenamento do navegador, neste computador. Nada é enviado. A única conexão é uma consulta por dia ao GitHub para saber se há versão nova, que pode ser desligada em **Ajustes e cópia**. Limpar os dados do navegador apaga tudo, e cada navegador tem a sua biblioteca. Use **Ajustes e cópia > Salvar cópia de segurança** com frequência: o arquivo `.margem` leva tudo, inclusive PDFs e versões, e pode ser restaurado em outro aparelho.

## Caneta
O botão de ajustes, na barra da caneta, tem tipo (caneta, esferográfica, lápis, pincel), espessura, cores próprias, correção de formas, botão lateral e lugar da barra. Guarde as combinações que mais usa como favoritas. A borracha apaga o traço inteiro ou só o trecho, e pode atingir apenas a escrita ou apenas o marca-texto. O **laço** (L) seleciona o que foi escrito para mover, girar, mudar de tamanho, recolorir, copiar ou endireitar, inclusive do PDF para a nota.

## Símbolos
O **Ω** na barra da caneta (ou a tecla S) abre 159 símbolos: direito, abreviações, setas, lógica, gregas, estudo e moedas. Escolha um e toque na página, quantas vezes quiser; o × ao lado volta à escrita. Usam a cor da caneta e o tamanho da régua, e o laço move, gira e redimensiona como qualquer traço. Em **Ajustes > Botão lateral da caneta > Símbolos**, apertar o botão e tocar abre a lista ali mesmo.

## Livros
EPUB, FB2, MOBI, AZW3, CBZ, JPG, PNG e WebP entram pela mesma opção Importar. Livros viram páginas fixas, então marcação, referência, caneta e exportação funcionam neles como em um PDF. Em **⋯ > Tamanho da letra** o livro é refeito e as marcações presas ao texto vão junto; desenhos soltos ficam na página aproximada. Livro com DRM não abre.

## Leitura
O marcador (D) guarda uma página sem criar referência; a aba **Páginas** mostra miniaturas e filtra as marcadas. O alto-falante (O) lê em voz alta a partir da página ou da seleção. Em **⋯** ficam: uma página por vez, tirar as margens da tela e papel branco, creme ou escuro.

## Áudio, glossário, senha
O microfone, no alto da nota, grava. Ao ouvir, o que você escreveu à mão aparece no momento em que foi escrito; com o laço, dá para ouvir a partir de um traço. Selecione uma palavra no PDF e toque no livrinho para guardá-la no **Glossário** (tela Índice). **Revisar** mostra termos e referências em intervalos de 1, 3, 7, 16, 35 e 90 dias. **⋯ > Proteger com senha** cifra o texto e a escrita da nota (AES-256). Sem a senha não há como recuperar. Título, gravações e cópias feitas antes não são cifrados.

## Citações na nota
O **×** no canto apaga a citação. Um toque nela abre a barra com Ver no PDF, Editar, Virar menção e Apagar. Delete e Ctrl+Z também funcionam. Apagar da nota não apaga do índice; o aviso oferece essa opção.

## Modo profissional
O botão **Profissional**, no alto da nota, abre as abas Início, Inserir, Página, Referências, Revisão e Exibir. Na biblioteca, **Criar** traz documento em branco, trabalho ABNT, fichamento e resumo de julgado. **Importar** aceita PDF, Word (.docx), TXT, Markdown e HTML.

## Atalhos
| Tecla | Ação |
|---|---|
| V, M, P, B, L, T, X | Selecionar, marcar, caneta, borracha, laço, texto, recorte |
| S | Símbolos da caneta |
| D, O | Marcar a página, ouvir |
| Com trecho selecionado: 1 a 5, R, C | Marcar em uma cor, criar referência, citar |
| @ na nota | Inserir referência ou link para outra nota |
| Ctrl+K, Ctrl+F, Ctrl+H | Buscar em tudo, buscar no lado ativo, localizar e substituir |
| Alt+seta esquerda | Voltar ao ponto de leitura |
| `# `, `## `, `- `, `1. `, `[] ` no início da linha | Títulos, listas, tarefa |
| Ctrl+Enter | Quebra de página |
| Mapa: Tab, Enter, espaço, setas | Subtópico, tópico ao lado, recolher, andar |
| Diagrama: dois cliques, Ctrl+D, setas | Criar forma ou editar texto, duplicar, mover |
| Quadros: roda do mouse, Ctrl+roda, Ctrl+0 | Mover, zoom, enquadrar |

## Código
| Arquivo | Papel |
|---|---|
| `css/tokens.css`, `css/app.css` | Identidade e telas |
| `js/banco.js` | IndexedDB: docs, arquivos, textos, marcas, refs, notas, pastas, versoes, termos, audios, mortos |
| `js/caneta.js`, `js/livros.js`, `js/leitura.js` | Barra da caneta, livros, marcadores e voz |
| `js/audio.js`, `js/estudo.js`, `js/cofre.js`, `js/sinc.js` | Gravação, glossário e revisão, senha, sincronização |
| `js/leitor.js`, `js/referencias.js`, `js/tinta.js` | PDF, referências, caneta |
| `js/notas.js`, `js/faixa.js` | Editor e faixa de opções |
| `js/quadro.js` | Mapas mentais e diagramas |
| `js/word.js`, `js/exportar.js` | Word, modelos, PDF anotado, cópia de segurança |
| `js/biblioteca.js`, `js/app.js` | Biblioteca, busca, montagem |
| `js/versao.js`, `js/atualizar.js` | Número da versão e aviso de versão nova |
| `vendor/simbolos.js` | Contornos dos símbolos |
| `js/nativo.js`, `js/android.js` | Pontes com o programa Windows e o app Android |
| `js/gatos.js` | Café e Minerva: cinco toques no símbolo, ou `miau` em Ctrl+K |

`vendor/editor.min.js` e `vendor/docx.min.js` são TipTap 3.35 e docx 9.19 empacotados com esbuild.

Nenhum código, imagem ou marca do ReadEra, do Samsung Notes ou do WordCraft foi usado. O WordCraft (MIT/Apache 2.0, em Rust) serviu de mapa de recursos. Bibliotecas: pdf.js (Apache 2.0), pdf-lib, fflate, TipTap, ProseMirror e docx, fontkit (MIT), mammoth (BSD). Símbolos desenhados a partir da DejaVu Sans. Licenças em `vendor` e `fontes`.

## Limites conhecidos
- As linhas tracejadas de página são aproximadas. A divisão exata é a da impressão ou do Word.
- Ao imprimir, as notas de rodapé saem reunidas no fim. No Word, saem no pé de cada página.
- Escrita à mão não vai para o Word, só para o PDF. Ao editar texto acima de um desenho, o desenho fica onde estava.
- Ainda não faz: letra de mão em texto nem busca dentro dela, CBR, DjVu e KFX, controle de alterações, colunas, equações e mala direta.
- A senha vale para notas e documentos, não para quadros nem PDFs.
