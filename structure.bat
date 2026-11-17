@echo off
chcp 65001 >nul
cls
title Folder Structure Studio

set "TARGET=%~1"

if "%TARGET%"=="" (
    echo ============================================================
    echo   FOLDER STRUCTURE STUDIO (Default Depth: 5)
    echo ============================================================
    echo.
    echo Drag and drop a project folder here, or paste the path:
    echo (Or press ENTER to inspect the current directory)
    echo.
    set /p "TARGET=Target Path: "
)

if defined TARGET (
    set TARGET=%TARGET:"=%
)

echo.
python "%~dp0structure.py" "%TARGET%" 5
echo.
echo ============================================================
pause
