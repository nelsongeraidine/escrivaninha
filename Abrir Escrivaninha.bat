@echo off
title Escrivaninha
cd /d "%~dp0"

REM Segundo duplo-clique com o app ja rodando: --strictPort abortaria com erro
REM vermelho. Se a porta 5173 ja escuta, so reabre o navegador e sai limpo.
netstat -ano | findstr ":5173 " | findstr LISTENING >nul
if not errorlevel 1 (
  start "" "http://localhost:5173"
  echo A Escrivaninha ja esta aberta.
  exit /b 0
)

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale em https://nodejs.org e tente de novo.
  pause
  exit /b 1
)

REM Instala e gera o build so quando algo mudou desde a ultima vez.
node scripts\preparar.mjs
if errorlevel 1 (
  echo Falha ao preparar. Verifique a conexao e tente de novo.
  pause
  exit /b 1
)

REM Serve o build, nao o servidor de desenvolvimento. A porta continua 5173: o
REM navegador guarda o livro e a pagina por endereco, e trocar a porta os perderia.
echo Abrindo a Escrivaninha... Feche esta janela para encerrar.
call npm run preview -- --port 5173 --strictPort --open
pause
