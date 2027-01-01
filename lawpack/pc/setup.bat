@echo off
if not exist "%~dp0app\install.ps1" (
  powershell -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show([regex]::Unescape('\uc555\ucd95\uc744 \uba3c\uc800 \ud480\uc5b4 \uc8fc\uc138\uc694. \uc555\ucd95 \ud30c\uc77c\uc744 \ub9c8\uc6b0\uc2a4 \uc624\ub978\ucabd \ub2e8\ucd94\ub85c \ub20c\ub7ec \uc555\ucd95\uc744 \ud47c \ub4a4, \ud480\ub9b0 \ud3f4\ub354\uc5d0\uc11c \ub2e4\uc2dc \uc2e4\ud589\ud558\uc138\uc694.'))"
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0app\install.ps1"
