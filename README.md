# RailSentry

**AI-Powered Railway Track Fitting Inspection and Predictive Maintenance
System**

RailSentry is a web-based prototype that supports railway track-fitting
inspection through QR-based asset identification, computer vision,
health assessment, maintenance recommendations, and inspection reports.

> **Project type:** B.Tech CSE Mini Project (2026--27)\
> **Institution:** DKTE Society's Textile and Engineering Institute,
> Ichalkaranji\
> **Guide:** Prof. S. S. Tambire

## Overview

Manual railway track-fitting inspections can be time-consuming,
difficult to track consistently, and dependent on paper-based records.
RailSentry brings asset identification, image-based inspection, and
maintenance information into one workflow.

Each railway fitting is assigned a unique QR code. An inspector scans
the code, retrieves the asset record, captures or uploads an image, and
sends it for AI-assisted analysis. The system stores the inspection
results, calculates a health score, displays the asset status, and can
generate recommendations, alerts, and a PDF report.

## Key Features

-   **Authentication:** Email/password login with bcrypt password
    hashing and JWT-protected APIs.
-   **QR-based asset identification:** Register assets, generate unique
    QR codes, and retrieve asset details by scanning or entering the
    asset code.
-   **Inspection and image upload:** Create inspections and attach
    JPEG/PNG images to the relevant asset.
-   **AI-based detection:** Use a Python YOLO service to identify
    railway track-fitting classes in inspection images.
-   **Health assessment:** Calculate a score and classify the inspection
    as Good, Warning, or Critical.
-   **Maintenance recommendations:** Use the Google Gemini API, with a
    rule-based fallback.
-   **Dashboard and history:** View statistics, recent inspections,
    health information, and alerts.
-   **PDF reports:** Download an inspection report for an analysed
    inspection.
-   **Traceable records:** Store inspection images, detections,
    assessments, recommendations, and alerts in the database.

## Technology Stack

  -----------------------------------------------------------------------
  Layer                               Technologies
  ----------------------------------- -----------------------------------
  Frontend                            React.js, Vite, JavaScript, React
                                      Router, QR scanner library

  Backend                             Node.js, Express.js, JWT, bcrypt,
                                      multer

  AI / Computer Vision                Python 3.9+, Ultralytics YOLO,
                                      OpenCV

  Database                            MySQL 8+

  External service                    Google Gemini API, with rule-based
                                      fallback

  Development tools                   VS Code, npm, Chrome, Windows
  -----------------------------------------------------------------------

## System Workflow

1.  Inspector logs in.
2.  Inspector scans the railway fitting's QR code.
3.  RailSentry retrieves the asset information from the database.
4.  Inspector captures or uploads an image of the fitting.
5.  The backend sends the image to the Python YOLO detection module.
6.  Detected classes and confidence values are stored.
7.  The system calculates a health score and status.
8.  A maintenance recommendation is generated using Gemini or the
    rule-based fallback.
9.  The dashboard displays the inspection result and any relevant alert.
10. The inspector can view inspection history and download a PDF report.

## YOLO Detection Classes

The presentation defines the following five detection classes:

  YOLO class         Meaning                        Assessment
  ------------------ ------------------------------ ------------
  Defective Joint    Joint with visible damage      Defect
  Good Joint         Joint in sound condition       Healthy
  Good Fasteners     Fasteners present and seated   Healthy
  Missing Dogscrew   Expected dogscrew is absent    Defect
  Missing Fastener   Expected fastener is absent    Defect

The minimum detection confidence is **0.25** by default and is
configurable. Only defect classes create defect records and reduce the
health score.

## Health Score Calculation

RailSentry uses a penalty-based score:

``` text
Health Score = max(0, 100 - Σ(weight × confidence))
```

Penalty weights:

  Detection class      Weight
  ------------------ --------
  Defective Joint          25
  Missing Fastener         20
  Missing Dogscrew         15
  Good Joint                0
  Good Fasteners            0

### Health Status

  Score       Status     Alert
  ----------- ---------- --------------
  80--100     Good       No alert
  50--79.99   Warning    Medium alert
  Below 50    Critical   High alert

**Example**

For the detections `Missing Fastener (0.91)` and
`Missing Dogscrew (0.74)`:

``` text
Penalty = (20 × 0.91) + (15 × 0.74)
        = 18.2 + 11.1
        = 29.3

Health Score = 100 - 29.3
             = 70.7

Status = Warning
```

These weights and thresholds are the project's defined prototype scoring
rules; they should be validated against field data before operational
use.

## Major Modules

1.  Authentication
2.  QR Asset Identification
3.  Inspection and Image Upload
4.  AI Defect Detection
5.  Health Assessment
6.  Recommendations and Alerts
7.  Dashboard and Inspection History
8.  PDF Inspection Report

## Requirements

The project presentation specifies the following software requirements:

-   Node.js 18 or later
-   npm
-   Python 3.9 or later
-   MySQL 8 or later
-   Python packages / model dependencies for Ultralytics YOLO and OpenCV
-   A Google Gemini API key for AI-generated recommendations
-   A modern browser such as Chrome, Edge, or Firefox

Hardware guidance:

-   Dual-core CPU or better
-   8 GB RAM recommended (4 GB minimum)
-   Webcam or phone camera for image capture and QR scanning
-   GPU is optional

Supported operating systems: Windows, Linux, and macOS.

## Setup

The exact folder names, scripts, environment variable names, and API
routes depend on the repository implementation. The following is a
general setup outline; check the project folders and configuration files
for the exact commands.

### 1. Clone the repository

``` bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <REPOSITORY_FOLDER>
```

### 2. Configure the MySQL database

1.  Start MySQL Server.
2.  Create the database configured by the backend.
3.  Import the project's SQL schema / database script if one is
    included.
4.  Configure the database connection values in the backend environment
    file.

### 3. Configure the backend

``` bash
cd backend
npm install
```

Create the backend `.env` file using the variable names expected by the
application. Typical configuration values may include:

``` env
PORT=5000
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=railway_inspection_db
JWT_SECRET=replace_with_a_secure_secret
GEMINI_API_KEY=your_gemini_api_key
```

Do not commit real passwords, API keys, or JWT secrets to GitHub. The
variable names above are illustrative; use the names read by the actual
backend code.

Start the backend using the start script defined in
`backend/package.json`, for example:

``` bash
npm start
```

### 4. Configure the frontend

Open a separate terminal:

``` bash
cd frontend
npm install
npm run dev
```

Use the local URL printed by Vite in the terminal.

### 5. Configure the Python AI service

Open a terminal in the AI service directory. Create and activate a
virtual environment, then install the Python dependencies specified by
the project:

``` bash
python -m venv .venv
```

Windows PowerShell:

``` powershell
.\.venv\Scripts\Activate.ps1
```

Linux / macOS:

``` bash
source .venv/bin/activate
```

Install the project's Python requirements file if provided:

``` bash
pip install -r requirements.txt
```

Ensure the YOLO model weights and any required dataset/configuration
files are present at the paths expected by the detection script.

> The commands above are a setup guide, not a guarantee of the
> repository's exact directory structure. Update them to match the
> scripts and folders in your GitHub repository.

## Security Notes

-   Keep `.env` files and model credentials out of version control.
-   Use strong, unique JWT secrets.
-   Do not store plaintext passwords; use password hashing.
-   Validate uploaded image types and sizes.
-   Restrict protected API routes to authenticated users.
-   Treat AI detections and recommendations as decision-support
    information that should be reviewed by a qualified inspector.

## Future Scope

-   Mobile live image capture with GPS support.
-   Inspection using trolley-, train-, or drone-mounted cameras.
-   Larger, field-validated datasets and model retraining.
-   Persistent AI inference service (for example, FastAPI) and optional
    GPU deployment.
-   Calibration of health-score weights and development of a
    deterioration prediction model.
-   Supervisor/admin roles, task tracking, and email/SMS notifications.
-   Docker-based and cloud deployment with monitoring.

## Project Team

  Name           PRN
  -------------- ----------
  Shivam Torvi   24UCS137
  Divya Yadav    24UCS146

**Project Guide:** Prof. S. S. Tambire\
**Department:** Computer Science and Engineering\
**Institute:** DKTE Society's Textile and Engineering Institute,
Ichalkaranji\
**University:** Shivaji University, Kolhapur

## References

1.  Y. LeCun, Y. Bengio and G. Hinton, "Deep learning," *Nature*,
    vol. 521, pp. 436--444, 2015.
2.  S. Ren, K. He, R. Girshick and J. Sun, "Faster R-CNN," *IEEE TPAMI*,
    vol. 39, no. 6, pp. 1137--1149, 2017.
3.  J. Redmon, S. Divvala, R. Girshick and A. Farhadi, "You Only Look
    Once: Unified, Real-Time Object Detection," CVPR, 2016.
4.  Ultralytics YOLO: https://github.com/ultralytics/ultralytics
5.  ISO/IEC 18004:2015, QR Code bar code symbology specification.
6.  R. K. Mobley, *An Introduction to Predictive Maintenance*, 2nd ed.,
    Butterworth-Heinemann, 2002.
7.  Google Gemini API documentation: https://ai.google.dev/
8.  React documentation: https://react.dev/
9.  Vite documentation: https://vite.dev/
10. Express documentation: https://expressjs.com/
11. MySQL documentation: https://dev.mysql.com/doc/

------------------------------------------------------------------------

**Note:** RailSentry is an academic prototype for AI-assisted inspection
and maintenance decision support. It is not a certified railway safety
system and should not replace qualified human inspection or established
railway maintenance procedures.
