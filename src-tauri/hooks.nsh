; PME 安装器钩子：为 .md/.markdown 注册独立文件图标（浅色稿纸版）
!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr HKCU "Software\Classes\PME.Markdown" "" "Markdown Document (PME)"
  WriteRegStr HKCU "Software\Classes\PME.Markdown\DefaultIcon" "" "$INSTDIR\icons\mdfile.ico"
  WriteRegStr HKCU "Software\Classes\PME.Markdown\shell\open\command" "" '"$INSTDIR\PME.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\.md" "" "PME.Markdown"
  WriteRegStr HKCU "Software\Classes\.markdown" "" "PME.Markdown"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend
!macro NSIS_HOOK_PREUNINSTALL
  DeleteRegKey /ifempty HKCU "Software\Classes\PME.Markdown"
  DeleteRegKey /ifempty HKCU "Software\Classes\.md"
  DeleteRegKey /ifempty HKCU "Software\Classes\.markdown"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend
