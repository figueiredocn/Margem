; Oferece a Margem em "Abrir com" para PDF e livros, sem trocar o programa padrão do Windows.
!macro MARGEM_TIPO EXT NOME
  WriteRegStr SHCTX "Software\Classes\Margem.${EXT}" "" "${NOME} na Margem"
  WriteRegStr SHCTX "Software\Classes\Margem.${EXT}\DefaultIcon" "" "$INSTDIR\margem.exe,0"
  WriteRegStr SHCTX "Software\Classes\Margem.${EXT}\shell\open\command" "" '"$INSTDIR\margem.exe" "%1"'
  WriteRegStr SHCTX "Software\Classes\.${EXT}\OpenWithProgids" "Margem.${EXT}" ""
!macroend
!macro MARGEM_SEM EXT
  DeleteRegKey SHCTX "Software\Classes\Margem.${EXT}"
  DeleteRegValue SHCTX "Software\Classes\.${EXT}\OpenWithProgids" "Margem.${EXT}"
!macroend
!macro NSIS_HOOK_POSTINSTALL
  !insertmacro MARGEM_TIPO "pdf" "PDF"
  !insertmacro MARGEM_TIPO "epub" "Livro EPUB"
  !insertmacro MARGEM_TIPO "fb2" "Livro FB2"
  !insertmacro MARGEM_TIPO "mobi" "Livro MOBI"
  !insertmacro MARGEM_TIPO "azw3" "Livro AZW3"
  !insertmacro MARGEM_TIPO "cbz" "Quadrinho"
!macroend
!macro NSIS_HOOK_POSTUNINSTALL
  !insertmacro MARGEM_SEM "pdf"
  !insertmacro MARGEM_SEM "epub"
  !insertmacro MARGEM_SEM "fb2"
  !insertmacro MARGEM_SEM "mobi"
  !insertmacro MARGEM_SEM "azw3"
  !insertmacro MARGEM_SEM "cbz"
!macroend
