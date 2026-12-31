@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24 or later from https://nodejs.org/
  pause
  exit /b 1
)
if not exist "node_modules\express\package.json" (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 goto failed
)
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 goto failed
)
set PORT=3210
node -e "fetch('http://127.0.0.1:3210/').then(r=>r.text()).then(t=>process.exit(t.includes('/neu.png')?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:3210/"
  exit /b 0
)
echo Starting Dongqin Impression. Leave this window open. Press Ctrl+C to stop.
node backend/index.js --open
if not errorlevel 1 exit /b 0
:failed
echo Startup failed. Check the message above.
pause
exit /b 1
