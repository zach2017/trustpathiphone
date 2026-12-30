@echo off
rem Opens a command line on the Mac, in the project folder. Type  exit  to come back.
rem
rem Double-click this file, or run it in a command window:   scripts\windows\open-mac-command-line.cmd
rem It is a shortcut for:                                    node tools\app.mjs mac:shell
call "%~dp0_run.cmd" mac:shell %*
