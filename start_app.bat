@echo off
echo Starting DepShield Application...

echo.
echo Launching Backend...
start cmd /k "cd backend && npm run dev"

echo.
echo Launching Frontend...
start cmd /k "cd frontend && npm run dev"

echo.
echo Both services are starting in separate windows.
echo Keep the windows open while using the application.
pause
