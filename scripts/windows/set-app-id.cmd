@echo off
rem Gives the app its own ID. Do it once, before the first build for a real iPhone.
rem
rem Double-click this file and type the ID when asked, or run it in a command window:
rem     scripts\windows\set-app-id.cmd com.yourname.trustpath
rem It is a shortcut for:   node tools\app.mjs id com.yourname.trustpath
setlocal
set "APPID=%~1"
if not defined APPID set /p "APPID=Type your app ID (like com.yourname.trustpath): "
call "%~dp0_run.cmd" id "%APPID%"
