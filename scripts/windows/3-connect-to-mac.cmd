@echo off
rem Asks where your Mac is, saves the answer in remote-mac.json, and tests the connection.
rem
rem Double-click this file, or run it in a command window:   scripts\windows\3-connect-to-mac.cmd
rem It is a shortcut for:                                    node tools\app.mjs mac:connect
call "%~dp0_run.cmd" mac:connect %*
