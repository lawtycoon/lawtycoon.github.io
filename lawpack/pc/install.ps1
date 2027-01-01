# 또 하나의 나 설치: 이 사용자 계정에만 설치하며 관리자 권한이 필요 없다
param([string]$Dest = (Join-Path $env:LOCALAPPDATA 'AnotherMe'), [switch]$Quiet)
$ErrorActionPreference = 'Stop'
$name = '또 하나의 나'
function Say($t, $icon) {
  if ($Quiet) { Write-Output $t; return }
  Add-Type -AssemblyName System.Windows.Forms
  [void][System.Windows.Forms.MessageBox]::Show($t, $name, 'OK', $icon)
}
function Find-Browser {
  foreach ($exe in 'msedge.exe', 'chrome.exe') {
    foreach ($hive in 'HKLM:', 'HKCU:') {
      $k = "$hive\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$exe"
      if (Test-Path $k) { $p = (Get-Item $k).GetValue(''); if ($p) { $p = $p.Trim('"'); if (Test-Path -LiteralPath $p) { return $p } } }
    }
  }
  return $null
}
try {
  $browser = Find-Browser
  if (-not $browser) { Say '엣지나 크롬을 찾지 못했습니다. 둘 중 하나를 설치한 뒤 다시 실행해 주세요.' 'Error'; exit 1 }
  New-Item -ItemType Directory -Force -Path $Dest | Out-Null
  foreach ($f in 'index.html', 'icon.ico', 'uninstall.ps1') {
    $to = Join-Path $Dest $f
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $f) -Destination $to -Force
    Unblock-File -LiteralPath $to
  }
  # 전용 사용자 데이터 폴더를 쓰므로 평소 쓰는 브라우저의 기록 삭제나 확장 프로그램에 영향을 받지 않는다
  $url = ([System.Uri](Join-Path $Dest 'index.html')).AbsoluteUri
  $tail = '" --user-data-dir="' + (Join-Path $Dest 'data') + '" --no-first-run --no-default-browser-check'
  $arg = '--app="' + $url + $tail
  # 아이콘 두 개: 프로그램 전체, 그리고 파일만 바로 넣는 작은 창
  $links = @(@($name, $arg), @('폴더에 바로 넣기', ('--app="' + $url + '#put' + $tail)))
  $shell = New-Object -ComObject WScript.Shell
  foreach ($d in [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')) {
    foreach ($l in $links) {
      $s = $shell.CreateShortcut((Join-Path $d 'AnotherMe.lnk'))
      $s.TargetPath = $browser; $s.Arguments = $l[1]; $s.WorkingDirectory = $Dest; $s.IconLocation = (Join-Path $Dest 'icon.ico'); $s.Description = $l[0]
      $s.Save()
      Move-Item -LiteralPath (Join-Path $d 'AnotherMe.lnk') -Destination (Join-Path $d "$($l[0]).lnk") -Force
    }
  }
  # 윈도우 설정의 "설치된 앱"에서 지울 수 있게 등록
  $k = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\AnotherMe'
  New-Item -Path $k -Force | Out-Null
  Set-ItemProperty $k DisplayName $name
  Set-ItemProperty $k DisplayIcon (Join-Path $Dest 'icon.ico')
  Set-ItemProperty $k UninstallString ('powershell.exe -NoProfile -ExecutionPolicy Bypass -File "' + (Join-Path $Dest 'uninstall.ps1') + '"')
  Set-ItemProperty $k NoModify 1 -Type DWord
  Set-ItemProperty $k NoRepair 1 -Type DWord
  Say "설치했습니다.`n바탕화면의 `"$name`" 아이콘으로 여세요." 'Information'
  if (-not $Quiet) { Start-Process -FilePath $browser -ArgumentList $arg }
} catch {
  Say ("설치하지 못했습니다.`n" + $_.Exception.Message) 'Error'; exit 1
}
