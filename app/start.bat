
@echo off
cd /d "%~dp0"

echo ==================================
echo       AI Teacher Starting
echo ==================================

set "LLAMA=..\llama\llama-server.exe"
set "MODEL=..\models\Qwen3.5-2B-Q4_K_M.gguf"

if not exist "%LLAMA%" (
    echo ERROR: llama-server.exe not found!
    pause
    exit /b 1
)

if not exist "%MODEL%" (
    echo ERROR: Qwen model not found!
    pause
    exit /b 1
)

"%LLAMA%" -m "%MODEL%" --device Vulkan1 -ngl 99 -c 4096 --reasoning off --host 127.0.0.1 --port 8080 --path .

pause
