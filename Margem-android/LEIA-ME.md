# Margem para Android

App em Java, sem bibliotecas externas: um WebView com a interface da pasta `Margem` e uma ponte para arquivos, voz, impressão, microfone e botão voltar. Android 8 ou mais novo, com o Android System WebView atualizado.

## Instalar
Copie `Margem 1.2.0.apk` para o aparelho, toque nele e permita a instalação desta fonte quando o Android pedir.

## Canetas
Feito para o Galaxy Tab S10 FE+ com S Pen e para qualquer tablet com caneta ativa: usa o que o Android informa (pressão, inclinação, botão lateral, ponta borracha), sem depender de recurso da Samsung. O que o aparelho não tiver é ignorado. A S Pen da linha FE não tem Bluetooth, então os gestos no ar não existem nela; o botão funciona com a caneta tocando a tela. Se o WebView do tablet for antigo demais, o app avisa e leva à Play Store.

## Atualização
O app avisa quando há versão nova no GitHub e baixa com um toque. Na primeira vez, o Android pede para permitir que a Margem instale aplicativos.

## Levar os dados do computador
No computador, **Ajustes e cópia > Salvar cópia de segurança**. No tablet, **Restaurar** esse arquivo. Restaurar junta: o que estiver mais novo no aparelho é mantido. Para voltar, faça o caminho inverso. A sincronização automática por pasta existe só no Windows.

Desinstalar o app apaga a biblioteca do aparelho.

## Gerar de novo
Em Ubuntu ou Debian (serve o WSL):

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
./gerar-apk.sh ../Margem margem.jks "$(cat senha-da-chave.txt)" "Margem 1.3.0.apk"
```

Para mudar a versão, rode `node ferramentas/versao.mjs 1.3.0` na raiz do repositório.

`margem.jks` e `senha-da-chave.txt` não estão no repositório: ficam só com o autor. **Nunca publique os dois.** Sem eles, uma versão nova não instala por cima da antiga.
