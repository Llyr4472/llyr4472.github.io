@echo off
title Kathmandu - live preview
cd /d "%~dp0"
echo Keep this window open. The page refreshes by itself when a file is saved.
echo Laptop: http://localhost:4472
echo Phone on the same Wi-Fi: use the 192.168 address listed below.
node node_modules\vite\bin\vite.js --host --port 4472 --strictPort --open
pause
