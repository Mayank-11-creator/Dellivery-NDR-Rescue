# Dellivery NDR Rescue – Project Workthrough

## 1. Project Overview

Dellivery NDR Rescue helps operations teams manage failed delivery attempts and coordinate shipment recovery.

The application provides an NDR dashboard, rescue recommendations, customer reply processing, retry booking, address correction, and escalation workflows.

## 2. Live Application

| Component         | URL                                                        |
| ----------------- | ---------------------------------------------------------- |
| Live Dashboard    | https://dellivery-ndr-rescue-nu.vercel.app/                |
| Backend on Render | https://dellivery-ndr-rescue-2a8y.onrender.com/            |
| Swagger API Docs  | https://dellivery-ndr-rescue-2a8y.onrender.com/docs        |
| NDR Summary       | https://dellivery-ndr-rescue-2a8y.onrender.com/ndr-summary |

The frontend runs on Vercel.

The Python FastAPI backend is running on Render.

## 3. Project Requirements

Install the following:

- Python
- Node.js
- npm
- Git
- Visual Studio Code

## 4. Local Installation

### Step 1 – Open the Project

Open the Dellivery NDR Rescue project folder in VS Code.

### Step 2 – Create Python Virtual Environment

Open the VS Code terminal:

```powershell
py -m venv venv
```

Activate it:

```powershell
.\venv\Scripts\Activate.ps1
```

### Step 3 – Install Backend Dependencies

```powershell
pip install -r requirements.txt
```

### Step 4 – Configure Environment Variables

Create `.env` in the project root:

```env
TMS_BASE_URL=your_tms_base_url
TMS_API_KEY=your_tms_api_key
```

Use valid credentials from your authorized TMS sandbox.

Do not upload `.env` to GitHub.

### Step 5 – Provide NDR Dataset

The backend expects:

```text
ndr_events_public.jsonl
```

in the project root.

The dataset was excluded from the cleaned Git history. Use an authorized privacy-safe copy and ensure it is available to the backend.

### Step 6 – Start Backend

```powershell
py -m uvicorn backend.main:app --reload
```

Backend URL:

http://localhost:8000

Swagger documentation:

http://localhost:8000/docs

### Step 7 – Start Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173

## 5. Dashboard Workflow

1. Open the dashboard.
2. Review NDR summary metrics.
3. View shipment events.
4. Search by AWB.
5. Filter shipments by reason code.
6. Select a shipment to inspect its information.

Dataset-backed dashboard features require the NDR dataset to be available to the backend.

## 6. Rescue Recommendation Workflow

1. Select an NDR shipment.
2. Read its reason code.
3. Request a rescue recommendation.
4. Review the suggested action.
5. Follow the recommended operational workflow.

Supported reason codes:

- CUSTOMER_NOT_REACHABLE
- COD_NOT_READY
- CUSTOMER_REFUSED
- FUTURE_DELIVERY_REQUESTED
- ADDRESS_ISSUE

## 7. Customer Reply Workflow

The system supports basic customer intent detection.

Examples:

| Customer Message       | Detected Intent    |
| ---------------------- | ------------------ |
| Tomorrow morning       | RESCHEDULE_REQUEST |
| I will pay online      | PREPAID_REQUEST    |
| STOP                   | OPT_OUT            |
| Wrong address          | ADDRESS_UPDATE     |
| Please cancel my order | DELIVERY_REFUSED   |

The backend returns a suggested response and recommended action.

**Note:** The WhatsApp-style interface is a simulator. It does not send real WhatsApp messages.

## 8. Delivery Slot Validation

The backend checks:

- Delivery date must be today or within the next three days.
- Sunday delivery is not allowed.
- Available slots are morning, afternoon, and evening.

Example:

```text
GET /validate-delivery-slot?delivery_date=2026-12-26&slot=morning
```

Use an appropriate date when testing.

## 9. Retry Booking Workflow

1. Select a shipment.
2. Enter a delivery date.
3. Select a time slot.
4. Submit the booking.
5. Backend checks customer opt-out status.
6. Backend checks for an existing local booking.
7. Backend validates the date and slot.
8. Backend creates an idempotency key.
9. Backend sends the request to TMS.
10. Successful booking is recorded locally.

The backend uses idempotency keys to help prevent duplicate TMS operations.

If a request has an uncertain outcome, check the TMS shipment status before attempting another booking.

## 10. STOP Opt-Out Workflow

When the customer sends STOP:

1. The backend verifies the message.
2. The shipment AWB is added to the opt-out list.
3. Further reminder actions are blocked.
4. Retry booking is blocked for that AWB.

## 11. No-Reply Workflow

The backend follows this process:

**First check**

- Records a one-reminder action.

**Second check**

- Escalates the shipment to operations.

**Further checks**

- Returns an already-escalated status.

This workflow records actions; it does not independently send WhatsApp or SMS messages.

## 12. Address Correction Workflow

1. Select the shipment AWB.
2. Enter house number/address line.
3. Enter landmark.
4. Enter city.
5. Enter pincode.
6. Submit the correction.
7. Backend checks pincode validity and serviceability with TMS.
8. If valid and serviceable, backend submits the address update.
9. Backend returns the result.

The address update uses an idempotency key and handles selected temporary TMS failures.

## 13. API Testing

Open the live Swagger documentation:

https://dellivery-ndr-rescue-2a8y.onrender.com/docs

Useful endpoints:

| Endpoint              | Purpose                 |
| --------------------- | ----------------------- |
| `/`                   | Check backend health    |
| `/tms-status`         | Check TMS configuration |
| `/ndr-events`         | View NDR events         |
| `/ndr-summary`        | View NDR metrics        |
| `/tms/ndr`            | Fetch TMS NDR feed      |
| `/ndr-recommendation` | Get recommendation      |
| `/customer-reply`     | Detect customer intent  |
| `/retry-bookings`     | View booking history    |

Use Swagger UI to enter parameters and test the API.

## 14. Deployment

### Frontend Deployment – Vercel

Frontend live URL:

https://dellivery-ndr-rescue-nu.vercel.app/

Deployment configuration:

- Framework: Vite
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`

Environment variable:

```env
VITE_API_BASE_URL=https://dellivery-ndr-rescue-2a8y.onrender.com
```

### Backend Deployment – Render

Backend live URL:

https://dellivery-ndr-rescue-2a8y.onrender.com/

The FastAPI backend runs on Render using Uvicorn.

Configure these environment variables in Render:

```env
TMS_BASE_URL=your_tms_base_url
TMS_API_KEY=your_tms_api_key
```

The backend CORS configuration allows the deployed Vercel frontend.

## 15. Troubleshooting

### Frontend Cannot Connect to Backend

- Check whether Render service is live.
- Verify `VITE_API_BASE_URL` in Vercel.
- Verify CORS allows the Vercel domain.
- Redeploy after changing environment variables.
- Refresh the browser.

### NDR Metrics Are Not Loading

- Check whether `ndr_events_public.jsonl` exists in the Render runtime.
- Check the `/ndr-summary` endpoint.
- Check Render service logs.

A working health endpoint does not guarantee the dataset is available.

### TMS Requests Fail

- Check `/tms-status`.
- Verify TMS environment variables in Render.
- Check TMS sandbox availability.
- Review backend logs.

Never share the TMS API key publicly.

## 16. Current Limitations

- Customer chat is simulated, not connected to WhatsApp Business API.
- Workflow state currently uses JSON files.
- Hosted file storage may not persist across restarts without persistent storage.
- Dataset-backed routes require an authorized dataset in the backend runtime.
- TMS actions depend on the external sandbox service.

## 17. Future Enhancements

- Database integration.
- Live WhatsApp Business API.
- User authentication.
- Role-based access control.
- Real-time shipment tracking.
- Automated reminders.
- Advanced analytics.
- Persistent workflow history.

---

**Dellivery NDR Rescue – Project Workthrough**
