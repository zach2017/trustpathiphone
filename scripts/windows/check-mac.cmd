@echo off
rem Sends the project to the Mac and checks that the Mac has everything for building.
rem
rem Double-click this file, or run it in a command window:   scripts\windows\check-mac.cmd
rem It is a shortcut for:                                    node tools\app.mjs mac:check
call "%~dp0_run.cmd" mac:check %*
