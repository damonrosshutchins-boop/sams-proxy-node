@echo off
rem Runs Sams Proxy on this PC and prints a public https link.
rem Keep this window open. The link works only while it runs, and it changes
rem every time you start this script.
setlocal
cd /d "%~dp0"
set "PORT=8080"
set "CF_DIR=%LOCALAPPDATA%\sams-proxy"
set "CF=%CF_DIR%\cloudflared.exe"

if not exist "%CF%" (
  echo Downloading cloudflared...
  if not exist "%CF_DIR%" mkdir "%CF_DIR%"
  powershell -NoProfile -Command "Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile '%CF%'"
  if not exist "%CF%" (
    echo Could not download cloudflared. Check the internet connection.
    pause
    exit /b 1
  )
)

if not exist "node_modules" (
  echo Installing packages...
  call npm install --omit=dev
)

start "Sams Proxy server" /min cmd /c "node index.js"
ping -n 3 127.0.0.1 >nul

echo.
echo Starting the public tunnel. Your link appears below in a moment.
echo.
"%CF%" tunnel --url http://127.0.0.1:8080 --no-autoupdate

echo.
echo The tunnel stopped. The link is now dead.
pause
