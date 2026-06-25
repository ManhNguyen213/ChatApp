@echo off
REM This script creates a junction (symlink) to avoid the space-in-path issue
mklink /J "C:\chara" "C:\Users\Admin\Desktop\First demo"
echo Junction created.
