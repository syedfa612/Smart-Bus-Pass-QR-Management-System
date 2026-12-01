# Smart Public Transport - Feedback & Route Issue Reporting System

A comprehensive, presentation-ready Java Swing/AWT desktop application with an SQLite SQL backend and ZXing QR verification. The system brings together commuters, transit crew, and city authorities for real-time incident reporting, service ratings, lost property tracking, and digital pass management.

## Demo Login Accounts

| Role | Email | Password | Primary Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin / Authority** | `admin@smartbus.com` | `admin123` | Incident dispatch/resolution, feedback analytics, route health index, user management |
| **Commuter / Student** | `student@smartbus.com` | `student123` | Digital pass generation, route issue reporting, ride ratings, lost & found, emergency SOS |
| **Bus Conductor** | `conductor@smartbus.com` | `conductor123` | QR boarding verification, live crew route alerts, bus incident reporting, found property log |

## Quick Start

1. Double-click `run-demo.bat` to launch the application.
2. Sign in as **Student** (`student@smartbus.com` / `student123`):
   - Click **🚨 Report Route Issue / Delay** or **⭐ Submit Ride Feedback**.
   - Check the **Live Transit Advisory** banner and view the network map.
3. Sign in as **Conductor** (`conductor@smartbus.com` / `conductor123`):
   - Select an operating route to view live route disruption alerts.
   - Scan or verify a commuter pass.
4. Sign in as **Admin** (`admin@smartbus.com` / `admin123`):
   - Review live incident reports, update resolution notes, and inspect route reliability health scores.

To run headless smoke tests or rebuild:
```powershell
.\build-and-check.bat
```

## System Modules & Key Features

### 1. Route Incident & Issue Reporting
- Commuters and crew log road breakdowns, severe traffic bottlenecks, bus overcrowding, road diversions, and skipped stops.
- Incident parameters: corridor selection, nearest bus stop, severity level (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), and detailed description.
- Status lifecycle: `REPORTED` ➔ `INVESTIGATING` ➔ `RESOLVED` with authority response notes.

### 2. Commuter Ride Feedback & Multi-Metric Ratings
- 1 to 5 Star ratings across key service pillars:
  - Punctuality & Timeliness
  - Bus Cleanliness & Hygiene
  - Staff / Conductor Courtesy
  - Driving Safety & Road Discipline
  - General Ride Comfort
- Aggregated rating dashboard for transit authorities.

### 3. Smart Route Health & Reliability Index
- Dynamic Health Score (0–100%) calculated automatically for every bus corridor based on active incident count and commuter satisfaction ratings.
- Color-coded index: Green (Healthy $\ge 80\%$), Orange (Moderate $50-79\%$), Red (Disrupted $< 50\%$).

### 4. Live Route Advisory & Crew Alert Banner
- Real-time warnings broadcast on commuter and conductor screens for incidents active on their corridor.

### 5. Emergency SOS Broadcast
- High-priority safety alert mechanism for medical emergencies, harassment, or vehicle hazards that notifies authorities instantly.

### 6. Public Transit Lost & Found Registry
- Commuters report lost belongings; conductors log items found onboard; depot staff manage claim status.

### 7. Digital QR Pass Management
- Role-based pass issuance (Monthly, Quarterly, Semester) with ZXing QR code generation and instant conductor boarding validation.

## Technology Stack

- **Desktop UI**: Java Swing & AWT (Custom modern layouts, vector graphics map, animated canvas)
- **Database**: SQLite SQL via Java JDBC (`database/smartbus.db`)
- **QR Subsystem**: Google ZXing 3.5.3 (Matrix encoding and image luminance decoding)
- **Web Showcase**: HTML5 and CSS3 (`web/presentation.html`)
- **Build System**: Apache Maven shaded uber-JAR
