@echo off
rem Tempa - buka panel di browser; server lokal berjalan di latar tanpa jendela terminal.
rem Panel berhenti sendiri sekitar 2 menit setelah ditutup. Butuh Python 3.9+ (python.org).
cd /d "%~dp0"
where pyw >nul 2>nul && (start "" pyw -3 tempa.py %* & exit /b 0)
where pythonw >nul 2>nul && (start "" pythonw tempa.py %* & exit /b 0)
where py >nul 2>nul && (start "Tempa" /min py -3 tempa.py %* & exit /b 0)
where python >nul 2>nul && (start "Tempa" /min python tempa.py %* & exit /b 0)
echo Python belum terpasang. Pasang dari https://www.python.org/downloads/ (centang "Add python.exe to PATH"), lalu klik Tempa.bat lagi.
pause
