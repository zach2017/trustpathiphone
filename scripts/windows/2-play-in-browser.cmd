@echo off
rem Starts the game server and opens the game in your web browser.
rem Close this window (or press Ctrl and C) to stop it.
rem
rem Double-click this file, or run it in a command window:   scripts\windows\2-play-in-browser.cmd
rem It is a shortcut for:                                    node tools\app.mjs play
call "%~dp0_run.cmd" play --open %*
