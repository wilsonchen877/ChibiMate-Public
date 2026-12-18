@echo off
setlocal
echo ^> Task :app:clean
if exist "%~dp0..\build" rmdir /s /q "%~dp0..\build"
if exist "%~dp0app\build" rmdir /s /q "%~dp0app\build"
echo ^> Task :app:bundleRelease
powershell -ExecutionPolicy Bypass -File "%~dp0..\build_release.ps1"
if %ERRORLEVEL% neq 0 exit /b %ERRORLEVEL%
echo.
echo BUILD SUCCESSFUL
