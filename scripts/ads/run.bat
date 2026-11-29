@echo off
chcp 65001 >nul
title NOYS - Ad Image Preparation
cd /d "%~dp0"

echo ==========================================
echo       NOYS - Ad Image Preparation
echo ==========================================
echo.

py -3 --version >nul 2>&1
if errorlevel 1 (
    echo Python 3 is not installed or the Windows launcher was not found.
    echo Install Python 3 from https://www.python.org/downloads/
    echo During installation, enable "Add Python to PATH".
    echo.
    pause
    exit /b 1
)

py -3 -c "import PIL" >nul 2>&1
if errorlevel 1 (
    echo Installing the required Pillow library...
    py -3 -m pip install --user --upgrade Pillow
    if errorlevel 1 (
        echo.
        echo Could not install Pillow. Check your internet connection and try again.
        pause
        exit /b 1
    )
)

echo.
echo Starting image preparation...
echo.
py -3 "%~dp0prepare_ads.py"
echo.
pause
