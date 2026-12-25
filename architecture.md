# Dellivery NDR Rescue – System Architecture

## 1. Overview

Dellivery NDR Rescue is a web-based delivery exception management system.

It follows a frontend-backend architecture:

- React + Vite frontend hosted on Vercel.
- Python FastAPI backend hosted on Render.
- TMS sandbox integration for shipment operations.
- JSON and JSONL files for event data and workflow state.

## 2. Live Architecture Links

| Component         | URL                                                 |
| ----------------- | --------------------------------------------------- |
| Frontend          | https://dellivery-ndr-rescue-nu.vercel.app/         |
| Backend           | https://dellivery-ndr-rescue-2a8y.onrender.com/     |
| API Documentation | https://dellivery-ndr-rescue-2a8y.onrender.com/docs |

## 3. High-Level Architecture

```mermaid
flowchart TD
    A[Operations User]
    B[React + Vite Frontend]
    C[FastAPI Backend]
    D[JSON / JSONL Data]
    E[TMS Sandbox API]

    A --> B
    B -->|HTTPS Requests| C
    C --> D
    C -->|Authenticated API Requests| E

    E --> F[NDR Feed]
    E --> G[Retry Booking]
    E --> H[Pincode Validation]
    E --> I[Address Update]
```

## 4. Frontend Architecture

**Technology:** React, Vite, JavaScript, CSS

**Hosting:** Vercel

Frontend responsibilities:

- Display NDR dashboard metrics.
- Show shipment information.
- Provide search and filtering.
- Display rescue recommendations.
- Capture customer reply messages.
- Collect retry booking details.
- Collect corrected delivery address details.
- Display backend responses.

The frontend communicates with the backend using HTTPS API requests.

## 5. Backend Architecture

**Technology:** Python, FastAPI, HTTPX

**Hosting:** Render

Backend responsibilities:

- Handle API requests from the frontend.
- Read NDR event data.
- Calculate reason-code summaries.
- Generate rescue recommendations.
- Detect customer reply intents.
- Validate delivery dates and slots.
- Handle retry booking requests.
- Record customer opt-outs.
- Manage reminder and escalation state.
- Validate and update shipment addresses.
- Communicate with the TMS sandbox.

## 6. TMS Integration

The backend communicates with the TMS sandbox using HTTP requests.

The integration supports:

1. Fetching NDR events.
2. Checking pincode validity.
3. Checking pincode serviceability.
4. Creating retry delivery bookings.
5. Updating shipment addresses.

Authentication is handled through backend environment variables:

```env
TMS_BASE_URL=your_tms_base_url
TMS_API_KEY=your_tms_api_key
```

The TMS API key must never be exposed in the frontend.

## 7. Data Storage

The backend references the following files:

| File                      | Purpose                         |
| ------------------------- | ------------------------------- |
| `ndr_events_public.jsonl` | Privacy-safe NDR event data     |
| `reminder_status.json`    | Reminder and escalation records |
| `opt_outs.json`           | Customer opt-out records        |
| `retry_bookings.json`     | Retry booking records           |

The challenge dataset is excluded from the cleaned Git history.

The deployed backend must have an authorized dataset available for dataset-backed routes.

For production use, persistent database storage is recommended.

## 8. Main System Workflows

### NDR Event Workflow

```mermaid
flowchart TD
    A[Open Dashboard]
    B[Request NDR Data]
    C[FastAPI Backend]
    D[Read NDR Dataset]
    E[Calculate Summary]
    F[Display Shipment Metrics]

    A --> B --> C --> D --> E --> F
```

### Rescue Recommendation Workflow

```mermaid
flowchart TD
    A[Select Shipment]
    B[Read NDR Reason Code]
    C[Generate Recommendation]
    D[Display Suggested Action]

    A --> B --> C --> D
```

### Retry Booking Workflow

```mermaid
flowchart TD
    A[Select Shipment]
    B[Enter Delivery Date and Slot]
    C[Check Opt-Out Status]
    D[Check Existing Booking]
    E[Validate Date and Slot]
    F[Generate Idempotency Key]
    G[Send Request to TMS]
    H[Record Successful Booking]

    A --> B --> C --> D --> E --> F --> G --> H
```

### Address Correction Workflow

```mermaid
flowchart TD
    A[Enter Corrected Address]
    B[Validate Required Fields]
    C[Check Pincode with TMS]
    D{Pincode Serviceable?}
    E[Submit Address Update]
    F[Return Error]

    A --> B --> C --> D
    D -->|Yes| E
    D -->|No| F
```

## 9. Customer Reply Processing

The backend identifies supported customer intents:

| Intent             | Action                     |
| ------------------ | -------------------------- |
| OPT_OUT            | Record opt-out             |
| RESCHEDULE_REQUEST | Prepare retry booking      |
| PREPAID_REQUEST    | Provide prepaid guidance   |
| ADDRESS_UPDATE     | Request address correction |
| DELIVERY_REFUSED   | Escalate to operations     |
| UNKNOWN            | Escalate to operations     |

The chat interface is a simulator, not a live WhatsApp integration.

## 10. Deployment Architecture

```text
                 GitHub Repository
                         |
              +----------+----------+
              |                     |
              v                     v
        Vercel Hosting         Render Hosting
              |                     |
              v                     v
        React Frontend          FastAPI Backend
              |                     |
              +------ HTTPS --------+
                                    |
                                    v
                              TMS Sandbox API
```

### Vercel

- Hosts the React frontend.
- Uses the `frontend` directory.
- Builds using `npm run build`.
- Publishes the `dist` directory.

### Render

- Hosts the Python FastAPI backend.
- Runs using Uvicorn.
- Stores TMS credentials as backend environment variables.
- Handles requests from the Vercel frontend.

## 11. CORS Configuration

The backend allows these origins:

```python
allow_origins=[
    "http://localhost:5173",
    "https://dellivery-ndr-rescue-nu.vercel.app",
]
```

If the Vercel domain changes, update the backend CORS allow-list and redeploy Render.

## 12. Security and Reliability

- TMS credentials remain on the backend.
- `.env` is excluded from Git.
- Customer information must be sanitized before sharing data.
- STOP opt-outs prevent further reminder and retry actions.
- Retry requests use idempotency keys.
- Selected TMS requests include retry/error handling.
- File-based workflow state requires persistent storage for reliable hosted operation.

## 13. Future Improvements

- Database integration for persistent state.
- Live WhatsApp Business API integration.
- Authentication and role-based access.
- Real-time shipment updates.
- Advanced analytics and reporting.
- Automated reminder scheduling.
- Improved concurrent booking protection.

---

**Dellivery NDR Rescue – System Architecture**
