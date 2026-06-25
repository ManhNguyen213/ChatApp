@echo off
cd /d "C:\Users\Admin\Desktop\First demo"
npm install
if %ERRORLEVEL% NEQ 0 goto :error
echo.
echo === npm install completed successfully ===
goto :end
:error
echo === npm install FAILED with error %ERRORLEVEL% ===
:end
pause
