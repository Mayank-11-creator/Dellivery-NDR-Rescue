Dellivery NDR Rescue

AI-Powered Failed Delivery Recovery Platform

Dellivery NDR Rescue is a delivery recovery platform designed to help logistics teams reduce Return to Origin (RTO) shipments by intelligently handling Non-Delivery Reports (NDRs).

The application analyzes failed delivery events, identifies customer intent, recommends recovery actions, and supports delivery retry booking and address correction through a TMS sandbox API.

Built as part of the India AI Open – Round 2 (FDE Build) challenge.

Problem Statement

Failed delivery attempts increase logistics costs, create additional manual work, and reduce customer satisfaction.

Traditional NDR management often relies on manual calls and delayed follow-ups.

Dellivery NDR Rescue aims to improve this process through customer intent detection, intelligent recovery recommendations, automated reminders, and delivery retry management.

Key Features

NDR Dashboard: Displays delivery failure metrics and reason summaries.

Shipment Management: Search and filter shipments by AWB and NDR reason.

Rescue Center: Generates recovery recommendations based on delivery failure reasons.

Customer Intent Detection: Identifies rescheduling, prepaid, address correction, delivery refusal, and STOP requests.

Customer Conversation Interface: Provides a WhatsApp-style simulated conversation.

Automatic Booking Preparation: Detects requested delivery dates and time slots.

TMS Retry Booking: Sends delivery retry booking requests to the TMS sandbox.

Booking History: Displays recorded retry bookings.

Reminder and Escalation: Sends one reminder before escalating non-responsive shipments to operations.

STOP Opt-Out Protection: Prevents further reminders and retry bookings for opted-out customers.

Address Correction: Validates pincode serviceability with TMS before submitting corrected address details.

Technology Stack

Component

Technology

Frontend

React.js

Build Tool

Vite

Styling

CSS

Backend

Python, FastAPI

HTTP Requests

HTTPX

Configuration

Python dotenv

Data Storage

JSON and JSONL files

API Integration

TMS Sandbox REST API

Version Control

Git and GitHub

Project Architecture

Dellivery-NDR-Rescue/
│
├── backend/
│ └── main.py
│
├── frontend/
│ ├── public/
│ ├── src/
│ │ ├── App.jsx
│ │ └── App.css
│ ├── package.json
│ └── README.md
│
├── ndr_events_public.jsonl
├── retry_bookings.json
├── reminder_status.json
├── opt_outs.json
├── .gitignore
├── .env (local only)
└── README.md

The application uses a sanitized NDR dataset for local dashboard functionality. Original challenge data and private customer information should not be published without authorization.

Installation and Setup

Prerequisites

Python 3.10 or later

Node.js and npm

Git

Visual Studio Code

1. Clone the Repository

git clone YOUR_GITHUB_REPOSITORY_URL
cd Dellivery-NDR-Rescue

Replace YOUR_GITHUB_REPOSITORY_URL with your repository URL.

2. Backend Setup

Create a virtual environment:

py -m venv venv

Activate it:

.\venv\Scripts\Activate.ps1

Install dependencies:

py -m pip install fastapi uvicorn python-dotenv httpx

3. Configure Environment Variables

Create a .env file in the project root:

TMS_BASE_URL=YOUR_TMS_SANDBOX_URL
TMS_API_KEY=YOUR_TMS_API_KEY

Replace the placeholders with your authorized TMS sandbox credentials.

Security: Never commit .env or expose API keys in source code, screenshots, logs, or public repositories.

4. Start the Backend

py -m uvicorn backend.main:app --reload

Backend:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs

5. Start the Frontend

Open a separate terminal:

cd frontend
npm install
npm run dev

Frontend:

http://localhost:5173

Important API Endpoints

Endpoint

Purpose

/

Backend health check

/tms-status

Check TMS configuration

/ndr-summary

Retrieve NDR summary metrics

/ndr-events

Retrieve NDR events

/ndr-events/filter

Filter NDR events

/ndr-events/paginated

Retrieve paginated NDR data

/tms/ndr

Retrieve NDR data from TMS

/shipments/{awb}

Retrieve shipment details

/ndr-recommendation

Generate rescue recommendations

/shipments/{awb}/recommendation

Generate shipment-specific recommendations

/customer-reply

Process customer messages

/customer-reply/response

Detect customer intent and suggest a response

/validate-delivery-slot

Validate delivery date and time slot

/create-retry-booking

Create a delivery retry booking

/retry-bookings

Retrieve retry booking history

/handle-no-reply

Handle reminders and escalation

/record-opt-out

Record customer STOP requests

/update-shipment-address

Validate pincode and update delivery address

Refer to the interactive Swagger documentation for request methods, parameters, and response formats.

Business Rules and Safety

Retry delivery dates are limited to today through three days ahead.

Sunday delivery is not allowed.

Available delivery slots are morning, afternoon, and evening.

Idempotency keys are used for supported TMS write operations to reduce duplicate requests.

Customers who send STOP are excluded from further reminders and retry bookings.

Non-responsive customers receive one reminder before escalation to operations.

Address correction requires house number, landmark, city, and pincode.

Pincode serviceability must be checked with TMS before submitting an address update.

TMS rate limits and temporary server failures are handled with appropriate error handling and retries.

Customer-facing responses must not promise unauthorized refunds, discounts, or free delivery.

Customer phone numbers and addresses must not be sent to third-party AI logging services.

Testing

The application has been tested for:

Backend health and NDR summary retrieval.

Shipment search and filtering.

Rescue recommendations for supported NDR reason codes.

Customer intent detection for supported message types.

Delivery date and time-slot validation.

TMS retry booking integration.

Booking history retrieval.

Duplicate retry booking protection.

Reminder and operations escalation.

STOP opt-out protection.

Pincode serviceability validation.

TMS delivery address updates.

Frontend dashboard navigation and error handling.

Production frontend build.

Current Limitations

The customer conversation interface is a WhatsApp-style simulation, not a live WhatsApp Business API integration.

TMS integration uses a sandbox environment.

JSON files are used for local persistence instead of a production database.

Customer intent detection currently uses rule-based logic.

The application is a challenge prototype and has not been deployed as a production logistics platform.

Future Improvements

Integrate the official WhatsApp Business API.

Introduce multilingual AI-powered intent classification.

Add a production database.

Implement authentication and role-based access control.

Add real-time operations analytics.

Deploy the application to a cloud environment.

Project Goal

The goal of Dellivery NDR Rescue is to reduce failed deliveries and RTO through faster customer communication, intelligent recovery recommendations, safe address correction, and reliable retry booking workflows.

Built for the India AI Open – Round 2 challenge.
