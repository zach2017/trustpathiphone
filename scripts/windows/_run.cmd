@echo off
rem Shared by the other files in this folder. Do not double-click this one.
rem It moves to the project folder, checks that Node.js is installed, and runs
rem the helper (tools\app.mjs) with the command it was given.
rem The window stays open at the end so you can read what happened.
setlocal
pushd "%~dp0..\.."
where node >nul 2>nul
if errorlevel 1 goto nonode
node tools\app.mjs %*
set "CODE=%ERRORLEVEL%"
goto finish
:nonode
echo.
echo   STOPPED  Node.js was not found on this computer.
echo            Install the LTS version from https://nodejs.org
echo            Then close this window and open the file again.
set "CODE=1"
:finish
popd
echo.
if not defined TRUST_PATH_NO_PAUSE pause
exit /b %CODE%
