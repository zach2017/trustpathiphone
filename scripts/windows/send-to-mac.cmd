@echo off
rem Sends your newest project files to the Mac. Nothing is built.
rem
rem Double-click this file, or run it in a command window:   scripts\windows\send-to-mac.cmd
rem It is a shortcut for:                                    node tools\app.mjs mac:send
call "%~dp0_run.cmd" mac:send %*
