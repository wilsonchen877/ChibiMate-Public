@echo off
setlocal

set "SDK_DIR=%LOCALAPPDATA%\Android\Sdk"
set "EMULATOR=%SDK_DIR%\emulator\emulator.exe"
set "ADB=%SDK_DIR%\platform-tools\adb.exe"
set "AVD_NAME=Medium_Phone_API_37.0"
set "APK_PATH="

for /f "delims=" %%F in ('dir /b /o-d "%~dp0release-builds\ChibiMate-*-release.apk" 2^>nul') do (
    if not defined APK_PATH set "APK_PATH=%~dp0release-builds\%%F"
)

if not exist "%EMULATOR%" (
    echo [ERROR] Android Emulator not found at: %EMULATOR%
    pause
    exit /b 1
)

if not exist "%ADB%" (
    echo [ERROR] ADB not found at: %ADB%
    pause
    exit /b 1
)

echo [1/4] Launching Android Emulator (%AVD_NAME%)...
start "Android Emulator - %AVD_NAME%" "%EMULATOR%" -avd %AVD_NAME% -gpu auto

echo [2/4] Waiting for emulator to boot...
"%ADB%" wait-for-device
:wait_boot
for /f "delims=" %%B in ('"%ADB%" shell getprop sys.boot_completed 2^>nul') do set "BOOT=%%B"
if not "%BOOT%"=="1" (
    timeout /t 2 /nobreak >nul
    goto wait_boot
)
timeout /t 2 /nobreak >nul

if defined APK_PATH (
    echo [3/4] Installing latest APK: %APK_PATH%
    "%ADB%" install -r "%APK_PATH%"
    if errorlevel 1 (
        echo Signature mismatch or install error - reinstalling cleanly...
        "%ADB%" uninstall com.wilson.chibimate
        "%ADB%" install "%APK_PATH%"
    )
) else (
    echo [3/4] No APK found in release-builds; launching already installed app...
)

echo [4/4] Launching ChibiMate...
"%ADB%" shell am start -n com.wilson.chibimate/.MainActivity

echo.
echo Done! You can now test ChibiMate in the Android Emulator window.
timeout /t 5 /nobreak >nul
endlocal
