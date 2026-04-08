@echo off
echo ================================================
echo   AI Study Workspace - Windows Setup
echo ================================================
echo.

REM Check if pnpm is installed
where pnpm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] pnpm is not installed.
    echo.
    echo Install it by running:
    echo   npm install -g pnpm
    echo.
    echo Then run this script again.
    pause
    exit /b 1
)

echo [1/3] Removing Linux-generated lockfile...
if exist pnpm-lock.yaml (
    del pnpm-lock.yaml
    echo Done.
) else (
    echo No lockfile found, skipping.
)
echo.

echo [2/3] Installing dependencies for Windows...
echo This may take a few minutes on first run.
echo.
call pnpm install
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] pnpm install failed. Check the error above.
    pause
    exit /b 1
)
echo.

echo [3/3] Setup complete!
echo.
echo ================================================
echo   To start the app, run ONE of these:
echo.
echo     pnpm run dev
echo     npm run dev
echo.
echo   Then open:
echo     http://localhost:5173
echo ================================================
echo.
echo Optional: To enable AI-enhanced notes,
echo set your Groq API key before starting:
echo   set GROQ_API_KEY=your_key_here
echo   pnpm run dev
echo.
pause
