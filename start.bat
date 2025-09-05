@echo off
echo Starting Excel Data Processor...
echo.

echo [1/2] Starting Backend Server (Go)...
cd backend
start "Backend Server" cmd /k "go run main.go"
cd ..

echo [2/2] Starting Frontend Server (React)...
timeout /t 3 /nobreak > nul
cd frontend
start "Frontend Server" cmd /k "npm start"
cd ..

echo.
echo ✅ Both servers are starting...
echo 🌐 Frontend: http://localhost:3000
echo 🔧 Backend:  http://localhost:8080
echo.
echo Press any key to exit this window...
pause > nul
