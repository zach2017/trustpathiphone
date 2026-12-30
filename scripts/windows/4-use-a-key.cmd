@echo off
rem Sets up a key, so the Mac stops asking for its password every time.
rem
rem Double-click this file, or run it in a command window:   scripts\windows\4-use-a-key.cmd
rem It is a shortcut for:                                    node tools\app.mjs mac:key
call "%~dp0_run.cmd" mac:key %*
