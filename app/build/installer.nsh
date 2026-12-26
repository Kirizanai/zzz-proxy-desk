; ZZZ - Proxy Desk installer additions.
; On a real uninstall (not when a newer version replaces this one), remove the "Start with Windows" entry the
; app writes (named after its app id), so Windows does not try to start a program that is gone.
; Your data in %APPDATA%\ZZZ - Proxy Desk is kept.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.nano.zzzscore"
  ${endIf}
!macroend
