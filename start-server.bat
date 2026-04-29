@echo off
echo ================================
echo   Focus Island · 专注岛
echo   Starting Local Server...
echo ================================
echo.

REM Try Python 3
where python >nul 2>nul
if %errorlevel%==0 (
  echo Starting server with Python...
  echo Open http://localhost:8080 in your browser
  echo Press Ctrl+C to stop the server
  echo.
  python -m http.server 8080
  goto :end
)

REM Try Python (python3)
where python3 >nul 2>nul
if %errorlevel%==0 (
  echo Starting server with Python3...
  echo Open http://localhost:8080 in your browser
  echo Press Ctrl+C to stop the server
  echo.
  python3 -m http.server 8080
  goto :end
)

REM Try Node.js npx
where npx >nul 2>nul
if %errorlevel%==0 (
  echo Starting server with npx serve...
  echo Open http://localhost:3000 in your browser
  echo Press Ctrl+C to stop the server
  echo.
  npx serve -p 3000
  goto :end
)

echo ERROR: No Python or Node.js found.
echo.
echo Please install one of the following:
echo   - Python: https://www.python.org/downloads/
echo   - Node.js: https://nodejs.org/
echo.
echo Or manually open index.html in your browser
echo (Note: Camera will not work without a server)
pause

:end
