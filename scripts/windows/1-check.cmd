@echo off
rem Looks at this PC and says what is ready and what is missing.
rem
rem Double-click this file, or run it in a command window:   scripts\windows\1-check.cmd
rem It is a shortcut for:                                    node tools\app.mjs check
call "%~dp0_run.cmd" check %*
