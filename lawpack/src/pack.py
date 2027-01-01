# 윈도우용 설치 묶음 만들기: python3 pack.py 나올파일.zip (먼저 npm run build)
import sys, zipfile, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
files = {'설치하기.bat': 'pc/setup.bat', '읽어주세요.txt': 'pc/readme.txt', 'app/index.html': 'index.html', 'app/icon.ico': 'pc/icon.ico', 'app/install.ps1': 'pc/install.ps1', 'app/uninstall.ps1': 'pc/uninstall.ps1'}
with zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED) as z:
    for name, src in files.items():
        z.write(root / src, '또하나의나/' + name)
