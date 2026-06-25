@echo off
echo ============================================
echo  CharaChat - TypeScript Build Check
echo ============================================
cd /d "C:\Users\Admin\Desktop\First demo"
echo Running: npm run build
echo.
npm run build
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo *** BUILD FAILED - see errors above ***
  pause
  exit /b %ERRORLEVEL%
)
echo.
echo ============================================
echo  BUILD SUCCESSFUL!
echo  Run start-dev.bat to launch the app
echo ============================================
pause
