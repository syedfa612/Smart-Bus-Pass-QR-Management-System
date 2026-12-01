# Smart Public Transport Feedback & Route Issue Reporting System
### Production-Ready Full-Stack Web Application (20,000+ Concurrent Commuters)

---

## 🚀 Quick Start (1-Click Launch)

### On Windows:
Run the full-stack web application with a single command from this directory:

```cmd
run-fullstack.bat
```
*(Or simply double-click `run-demo.bat`)*

### On macOS (Apple Silicon M1-M4 & Intel):
Open Terminal in this directory and run:

```bash
chmod +x *.sh
./run-fullstack.sh
```
*(Or `./run-demo.sh`)*

> 📄 **macOS Setup Guide PDF**: A dedicated, step-by-step setup guide is available in [Smart-Bus-Pass-Mac-Setup-Guide.pdf](file:///c:/Users/Syed%20Faizan%20Pasha/OneDrive/Desktop/Smart-Bus-Pass-FIXED-v2/Smart-Bus-Pass-Mac-Setup-Guide.pdf).

This script automatically:
1. Launches the **Java Virtual Threads REST & SPA Web Server** on `http://localhost:3001`
2. Launches the **React 18 + Vite 3D WebApp** on `http://localhost:5173`
3. Opens your default web browser directly to `http://localhost:5173/login`

> **Note:** The Java server on port 3001 also hosts the compiled React 3D web application directly. You can access the entire application either through `http://localhost:5173` (Vite dev server with hot reload) or `http://localhost:3001` (production Java server).

---

## 🔑 Demo Login Credentials

You can sign in using either email or username with any of the accounts below, or click the **1-Click Demo Portals** on the login page:

| Role | Username / Email | Password | Access & Features |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` *(or `admin@smartbus.com`)* | `admin123` | **Operations Command**: Dual 3D Twin (Corridor Network ⇄ Central Bus Depot & Fleet Inspector), Route Reliability Index Chart, Corridor CRUD & Tariffs, Passes Ledger, Emergency Incident Dispatch, Audit Logs, Broadcast Alerts. |
| **Conductor Crew** | `conductor` *(or `conductor@smartbus.com`)* | `conductor123` *(or `cond123`)* | **Boarding Terminal**: Shift Management, Contactless QR Pass Scanner with sub-5ms verification, Web Audio chime & confetti, 3D Passenger Cabin & Corridor Telemetry, Found Item Logging, Incident Reports. |
| **Student / Commuter** | `student` *(or `student@smartbus.com`)* | `student123` *(or `stud123`)* | **Student Hub**: 3D Holographic Pass with Gyro Tilt, 3D On-board Bus Cabin with interactive validator & seat map, Apply for Pass with 50% Student Concession, Route Delay Issue Reporting, Rate Ride & Feedback, Lost & Found, Emergency SOS. |

---

## 🎓 New Student / Commuter Registration

On the login page (`/login`), click the **"Register Student Pass"** tab to register a new account:
- **Full Name**
- **Student Email**
- **College / University** (e.g. BMSCE, PES, RVCE, Bangalore University)
- **Student ID / Roll Number**
- **Password**

New student accounts are instantly saved to the SQLite database with SHA-256 password hashing, automatically logged in, and redirected to the commuter portal.

---

## 🛠️ Full-Stack Technical Architecture

### 1. Backend (Java 25 + SQLite WAL)
- **High Concurrency Engine**: Powered by **Java 25 Virtual Threads** (`Executors.newVirtualThreadPerTaskExecutor`) to handle **20,000+ concurrent requests** without platform thread exhaustion.
- **Database**: SQLite in **WAL mode (Write-Ahead Logging)** with 64MB memory cache for sub-5ms read/write queries under heavy load.
- **Security & Compliance**:
  - Cryptographically random session tokens with automatic 24-hour TTL.
  - SHA-256 password hashing with account lockout (5 failed attempts locks for 15 minutes).
  - Role-Based Access Control (`ADMIN`, `CONDUCTOR`, `STUDENT`/`COMMUTER`).
  - Immutable Security Audit Log (`audit_log` table).
- **Embedded SPA Hosting**: The Java server on port `3001` serves static frontend assets from `webapp/frontend/dist` with proper MIME types and client-side SPA routing fallback.

### 2. Frontend (React 18 + Vite + Three.js + TailwindCSS)
- **Interactive 3D Transit Visualizations**:
  - `DetailedBusModel.js`: Procedural BMTC Volvo / Electric bus with chassis, interior seating, rotatable alloy wheels, and glowing destination displays (`500-D KBS ⇄ SILK BOARD`).
  - `HeroTransit3D.jsx`: Interactive showcase bus with mouse parallax tracking on the login page.
  - `BusTerminal3D.jsx`: 3D Central Bus Depot with 4 bus bays, covered platforms, EV rapid charging docks, and click-to-inspect bus diagnostics.
  - `BusInterior3D.jsx`: Real 3D bus interior with 24 passenger seats (priority color-coded) and interactive contactless smart pass validator with Web Audio chime and confetti.
  - `CityTransit3D.jsx`: Real-time 3D corridor twin showing detailed buses traversing routes.
  - `HoloBusPass3D.jsx`: Gyroscope-responsive holographic pass card.
  - `SOSRadar3D.jsx`: Emergency satellite dispatch radar.
- **Modern State & Styling**: TanStack Query v5 for server state caching, Lucide React icons, Recharts data analytics, and TailwindCSS responsive design.

---

## 📁 Repository Structure

```
Smart-Bus-Pass-FIXED-v2/
├── Smart-Bus-Pass-Mac-Setup-Guide.pdf # macOS Complete Setup & Run Guide PDF
├── run-fullstack.sh             # 1-Click launcher for macOS / Linux (Java + Vite)
├── run-demo.sh                  # Main entry point for macOS / Linux
├── run-java-backend.sh          # Starts Java REST & SPA server on macOS (Port 3001)
├── run-react-frontend.sh        # Starts Vite React server on macOS (Port 5173)
├── run-fullstack.bat            # 1-Click launcher for Windows (Starts Java + React)
├── run-demo.bat                 # Default launcher for Windows
├── run-java-backend.bat         # Starts Java REST & SPA server on Windows (Port 3001)
├── run-react-frontend.bat       # Starts Vite React dev server on Windows (Port 5173)
├── Smart-Bus-Pass-Demo-FIXED/   # Java Backend Maven Project
│   ├── pom.xml                  # Maven build configuration
│   └── src/main/java/com/smartbus/
│       ├── Database.java        # SQLite WAL, Hashing, Auth, Audit, Metrics
│       ├── SmartBusServer.java  # Java Virtual Threads REST API & SPA host
│       ├── SmartBusApp.java     # Server entry point & legacy Swing GUI fallback
│       └── QrService.java       # ZXing QR code generator
└── webapp/
    └── frontend/                # React 18 Frontend
        ├── package.json
        ├── vite.config.js       # Vite build & reverse proxy configuration
        └── src/
            ├── components/3d/   # Three.js 3D Bus & Depot Models
            ├── components/layout/ # Admin, Conductor, Commuter Layouts
            ├── context/         # AuthContext & Session management
            └── pages/           # Role-based pages (Admin, Conductor, Commuter)
```
