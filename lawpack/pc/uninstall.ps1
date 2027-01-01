# 프로그램과 프로그램 안에 적은 글을 지운다. 저장 폴더의 파일은 건드리지 않는다
$name = '또 하나의 나'
$dest = Join-Path $env:LOCALAPPDATA 'AnotherMe'
Add-Type -AssemblyName System.Windows.Forms
$a = [System.Windows.Forms.MessageBox]::Show("`"$name`"를 지울까요?`n`n프로그램 안에 적은 스타일, 노하우, 사건 계획도 지워집니다. 저장 폴더에 저장한 파일은 그대로 남습니다.`n열려 있다면 먼저 닫아 주세요.", $name, 'OKCancel', 'Warning')
if ($a -ne 'OK') { exit }
foreach ($d in [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')) {
  foreach ($l in $name, '폴더에 바로 넣기') { Remove-Item -LiteralPath (Join-Path $d "$l.lnk") -Force -ErrorAction SilentlyContinue }
}
# 이 프로그램이 만든 것만 지운다
foreach ($f in 'index.html', 'icon.ico', 'uninstall.ps1') { Remove-Item -LiteralPath (Join-Path $dest $f) -Force -ErrorAction SilentlyContinue }
Remove-Item -LiteralPath (Join-Path $dest 'data') -Recurse -Force -ErrorAction SilentlyContinue
if (Test-Path -LiteralPath (Join-Path $dest 'data')) {
  [void][System.Windows.Forms.MessageBox]::Show('프로그램이 열려 있어 일부를 지우지 못했습니다. 닫고 다시 지워 주세요.', $name); Copy-Item -LiteralPath $PSCommandPath -Destination $dest -ErrorAction SilentlyContinue; exit 1
}
Remove-Item -LiteralPath $dest -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\AnotherMe' -Recurse -Force -ErrorAction SilentlyContinue
[void][System.Windows.Forms.MessageBox]::Show('지웠습니다.', $name)
