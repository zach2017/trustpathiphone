@echo off
rem Sends your newest files to the Mac, builds the iPhone app there, starts it on a
rem pretend iPhone, and brings back a picture of its screen (build\from-mac\simulator.png).
rem
rem Double-click this file, or run it in a command window:   scripts\windows\5-build-on-mac.cmd
rem It is a shortcut for:                                    node tools\app.mjs mac:build
call "%~dp0_run.cmd" mac:build %*
