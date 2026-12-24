Dellivery NDR Rescue

AI-Powered Failed Delivery Recovery Platform

Dellivery NDR Rescue is a delivery recovery platform designed to help logistics teams reduce Return to Origin (RTO) shipments by intelligently handling Non-Delivery Reports (NDRs).

The system analyzes failed delivery events, identifies customer intent, recommends suitable recovery actions, and supports delivery retry booking and address correction through a TMS sandbox API.

Problem Statement

Failed delivery attempts create additional logistics costs, increase manual workload, and reduce customer satisfaction.

Traditional NDR management often depends on manual calls and delayed follow-ups.

Dellivery NDR Rescue aims to streamline this process through automated customer intent detection, intelligent recovery recommendations, and delivery retry management.

Key Features

NDR Dashboard: Displays delivery failure metrics and reason summaries.

Shipment Management: Search and filter shipments by AWB and NDR reason.

Rescue Center: Generates recovery recommendations based on delivery failure reasons.

Customer Intent Detection: Identifies rescheduling, prepaid, address correction, refusal, and STOP requests.

Customer Conversation Interface: Provides a WhatsApp-style simulated customer conversation.

Automatic Booking Preparation: Detects requested delivery dates and time slots from customer messages.

TMS Retry Booking: Sends delivery retry booking requests to the TMS sandbox.

Booking History: Displays successfully recorded retry bookings.

Reminder and Escalation: Supports one reminder followed by escalation to the operations team.

STOP Opt-Out Protection: Prevents further retry bookings for customers who have opted out.

Address Correction: Validates courier pincode serviceability with TMS before submitting corrected delivery address details.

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

JSON files and JSONL dataset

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
├── ndr_events.jsonl
├── retry_bookings.json
├── reminder_status.json
├── opt_outs.json
├── .gitignore
└── README.md

Important: The .env file must be created locally. It is excluded from Git and must never be committed or uploaded.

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

Install the required dependencies:

py -m pip install fastapi uvicorn python-dotenv httpx

3. Configure Environment Variables

Create a .env file in the project root directory:

TMS_BASE_URL=YOUR_TMS_SANDBOX_URL
TMS_API_KEY=YOUR_TMS_API_KEY

Replace the placeholders with your authorized sandbox credentials.

Security: Never commit .env or expose API keys in source code, screenshots, logs, or public repositories.

4. Start the Backend

py -m uvicorn backend.main:app --reload

Backend URL:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs

5. Start the Frontend

Open a separate terminal:

cd frontend
npm install
npm run dev

Frontend URL:

http://localhost:5173

Important API Endpoints

Endpoint

Purpose

/

Backend health check

/tms-status

Check TMS connection status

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

Business Rules and Safety

Retry delivery dates are limited to today through three days ahead.

Sunday delivery is not allowed.

Available delivery slots are morning, afternoon, and evening.

Duplicate retry bookings are prevented using local checks and idempotency keys sent to TMS.

Customers who send STOP are excluded from future retry bookings and reminders.

Customers who do not respond receive one reminder before escalation to operations.

Address correction requires house number, landmark, city, and pincode.

Pincode serviceability must be checked with TMS before an address update is submitted.

TMS rate limits and temporary server failures must be handled safely.

Customer-facing responses must not promise unauthorized refunds, discounts, or free delivery.

Customer phone numbers and addresses must not be sent to third-party AI logging services.

Testing

The project has been tested for:

Backend health and NDR summary retrieval.

Shipment filtering and search.

Rescue recommendations for supported NDR reason codes.

Customer intent detection for supported message types.

Delivery date and time-slot validation.

TMS retry booking integration.

Booking history retrieval.

Duplicate retry booking protection.

Reminder and operations escalation.

STOP opt-out protection.

Pincode serviceability validation.

TMS delivery address update.

Frontend dashboard navigation and error handling.

Current Limitations

The customer conversation interface is a WhatsApp-style simulation; it is not connected to the live WhatsApp Business API.

TMS integration uses a sandbox environment.

JSON files are used for local persistence rather than a production database.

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

Built as part of the India AI Open Round 2 challenge.
