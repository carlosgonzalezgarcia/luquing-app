@echo off
set EXE="%~dp0dist\win-unpacked\Luquing.exe"
if exist %EXE% (
  start "" %EXE%
) else (
  echo No encuentro la app. Ejecuta primero: npm run dist
  pause
)
