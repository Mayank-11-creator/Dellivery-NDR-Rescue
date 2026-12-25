# Dellivery NDR Rescue

An intelligent delivery exception management dashboard designed to help operations teams reduce failed deliveries, manage NDR events, and coordinate shipment rescue actions.

## Live Application

| Component          | Live URL                                                   |
| ------------------ | ---------------------------------------------------------- |
| Frontend Dashboard | https://dellivery-ndr-rescue-nu.vercel.app/                |
| Backend API        | https://dellivery-ndr-rescue-2a8y.onrender.com/            |
| API Documentation  | https://dellivery-ndr-rescue-2a8y.onrender.com/docs        |
| NDR Summary API    | https://dellivery-ndr-rescue-2a8y.onrender.com/ndr-summary |

**Deployment:**

- Frontend is deployed on Vercel.
- Python FastAPI backend is running on Render.
- Frontend communicates with the backend through HTTPS API requests.

## Problem Statement

Non-Delivery Reports (NDRs) occur when a delivery attempt fails. These failures create additional operational work, increase delivery costs, and can result in Return to Origin (RTO).

Dellivery NDR Rescue provides a centralized dashboard to understand failed deliveries and recommend appropriate recovery actions.

## Key Features

- NDR shipment dashboard with summary metrics.
- Shipment search and filtering by reason code.
- Intelligent rescue recommendations based on NDR reasons.
- Customer reply intent detection.
- Suggested customer responses and operational actions.
- Delivery date and time-slot validation.
- Retry delivery booking through the TMS API.
- Customer STOP opt-out handling.
- No-reply reminder and operations escalation workflow.
- Delivery address correction with pincode validation.
- Retry booking history.

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- CSS

### Backend

- Python
- FastAPI
- HTTPX
- Uvicorn
- python-dotenv

### Deployment

- Vercel – Frontend hosting
- Render – Backend hosting

## System Architecture

```text
              Operations User
                    |
                    v
           React + Vite Dashboard
                 (Vercel)
                    |
                    | HTTPS API Requests
                    v
              FastAPI Backend
                 (Render)
                    |
          +---------+----------+
          |                    |
          v                    v
    JSON / JSONL Data       TMS Sandbox API
                               |
                    +----------+----------+
                    |          |          |
                    v          v          v
                 NDR Feed   Retry Booking  Address Update
```

## Main Workflows

### 1. NDR Management

- Retrieve shipment events.
- View NDR summary metrics.
- Search and filter shipments.
- Inspect shipment information.

### 2. Rescue Recommendations

The system provides recommended actions based on NDR reason codes.

Supported reason codes:

- CUSTOMER_NOT_REACHABLE
- COD_NOT_READY
- CUSTOMER_REFUSED
- FUTURE_DELIVERY_REQUESTED
- ADDRESS_ISSUE

### 3. Customer Reply Handling

Supported customer intents:

- OPT_OUT
- RESCHEDULE_REQUEST
- PREPAID_REQUEST
- ADDRESS_UPDATE
- DELIVERY_REFUSED
- UNKNOWN

### 4. Retry Booking

- Validate delivery date.
- Exclude Sundays.
- Allow morning, afternoon, and evening slots.
- Check customer opt-out status.
- Prevent duplicate local bookings.
- Use an idempotency key for TMS requests.

### 5. Address Correction

- Collect corrected address details.
- Validate pincode with TMS.
- Check serviceability.
- Submit address update with an idempotency key.

### 6. Customer Opt-Out

When a customer sends STOP:

- Record the opt-out.
- Prevent further reminder actions.
- Block retry booking for that AWB.

## API Endpoints

| Endpoint                   | Method | Purpose                  |
| -------------------------- | ------ | ------------------------ |
| `/`                        | GET    | Backend health check     |
| `/tms-status`              | GET    | TMS configuration status |
| `/ndr-events`              | GET    | Retrieve NDR events      |
| `/ndr-summary`             | GET    | NDR summary              |
| `/shipments/{awb}`         | GET    | Shipment details         |
| `/ndr-events/filter`       | GET    | Filter NDR events        |
| `/ndr-events/paginated`    | GET    | Paginated NDR events     |
| `/tms/ndr`                 | GET    | Fetch TMS NDR feed       |
| `/ndr-recommendation`      | GET    | Rescue recommendation    |
| `/customer-reply`          | GET    | Detect customer intent   |
| `/customer-reply/response` | GET    | Suggested response       |
| `/validate-delivery-slot`  | GET    | Validate delivery slot   |
| `/create-retry-booking`    | GET    | Create retry booking     |
| `/handle-no-reply`         | GET    | Reminder and escalation  |
| `/record-opt-out`          | GET    | Record STOP opt-out      |
| `/retry-bookings`          | GET    | Booking history          |
| `/update-shipment-address` | POST   | Update shipment address  |

For request parameters and schemas, visit the live API documentation.

## Local Setup

### Backend

```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
py -m uvicorn backend.main:app --reload
```

Backend runs at:

http://localhost:8000

### Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at:

http://localhost:5173

## Environment Variables

Create a `.env` file in the project root:

```env
TMS_BASE_URL=your_tms_base_url
TMS_API_KEY=your_tms_api_key
```

Frontend production environment variable:

```env
VITE_API_BASE_URL=https://dellivery-ndr-rescue-2a8y.onrender.com
```

Never expose TMS credentials in frontend code or commit `.env` to GitHub.

## Important Notes

- The customer chat interface is a simulator and does not send messages through the WhatsApp Business API.
- The backend uses JSON and JSONL files for local data and workflow state.
- The privacy-safe NDR dataset is not included in the cleaned Git history. Dataset-backed routes require an authorized dataset to be available in the backend runtime.
- Hosted file storage may not persist across restarts unless persistent storage is configured.
- TMS actions require valid backend-side credentials.

## Project Links

- Live Dashboard: https://dellivery-ndr-rescue-nu.vercel.app/
- Backend: https://dellivery-ndr-rescue-2a8y.onrender.com/
- API Docs: https://dellivery-ndr-rescue-2a8y.onrender.com/docs
- GitHub: https://github.com/Mayank-11-creator/Dellivery-NDR-Rescue

---

**Dellivery NDR Rescue – Intelligent Delivery Exception Management**
