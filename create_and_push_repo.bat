@echo off
setlocal enabledelayedexpansion

REM Batch file to initialize a git repo and push to GitHub.
REM Usage: double-click or run from the project directory.

cd /d "%~dp0"

echo Checking for Git...
ngit --version >nul 2>&1
if %errorlevel% neq 0 (
  echo ERROR: Git is not installed or not on the PATH.
  echo Install Git and rerun this script.
  pause
  exit /b 1
)

echo Checking for existing Git repository...
if not exist .git (
  echo Initializing git repository...
  git init
) else (
  echo Existing git repository detected.
)

echo Adding files...
git add .

echo Creating initial commit...
git commit -m "Initial commit" 2>nul || echo Commit already exists.

echo Setting main branch...
git branch -M main

set REMOTE_URL=https://github.com/hassaan-janjua/NotepadonDrive.git

echo Checking for existing origin remote...
ngit remote get-url origin >nul 2>&1
if %errorlevel% neq 0 (
  echo No origin remote found.
  echo Checking for GitHub CLI...
gh --version >nul 2>&1
  if %errorlevel% equ 0 (
    echo Creating GitHub repository hassaan-janjua/NotepadonDrive...
    gh repo create hassaan-janjua/NotepadonDrive --public --source=. --remote=origin --push --confirm
  ) else (
    echo Adding origin remote manually.
    git remote add origin %REMOTE_URL%
  )
) else (
  echo Origin remote already configured.
)

echo Pushing to origin main...
git push -u origin main

echo Done.
pause
