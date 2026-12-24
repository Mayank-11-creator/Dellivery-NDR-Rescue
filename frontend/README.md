Dellivery NDR Rescue

AI-Powered Failed Delivery Recovery Platform

Dellivery NDR Rescue is a delivery recovery platform designed to help logistics teams reduce Return to Origin (RTO) shipments by intelligently handling Non-Delivery Reports (NDRs).

The system analyzes failed delivery events, identifies customer intent, recommends suitable recovery actions, and supports retry booking through a TMS sandbox API.

Problem Statement

Failed delivery attempts create additional logistics costs, increase manual workload, and reduce customer satisfaction.

Traditional NDR management often depends on manual calls and delayed follow-ups.

Dellivery NDR Rescue aims to streamline this process through automated intent detection, intelligent recommendations, and delivery retry management.

Key Features

NDR Dashboard: Displays delivery failure metrics and reason summaries.

Shipment Management: Search and filter shipments by AWB and NDR reason.

Rescue Center: Generates recovery recommendations based on failure reasons.

Customer Intent Detection: Identifies rescheduling, prepaid, address correction, refusal, and STOP requests.

Customer Conversation Interface: Provides a WhatsApp-style simulated customer conversation.

Automatic Booking Preparation: Detects requested delivery dates and time slots from customer messages.

TMS Retry Booking: Sends retry booking requests to the TMS sandbox.

Booking History: Displays successfully recorded retry bookings.

Reminder and Escalation: Supports one reminder followed by operations escalation.

STOP Opt-Out Protection: Prevents retry bookings for customers who have opted out.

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

Data Storage

JSON files and JSONL dataset

API Integration

TMS Sandbox REST API

Version Control

Git and GitHub

Project Architecture

Dellivery NDR Rescue
│
├── backend/
│ └── main.py
│
├── frontend/
│ ├── src/
│ │ ├── App.jsx
│ │ └── App.css
│ └── package.json
│
├── ndr_events.jsonl
├── retry_bookings.json
├── reminder_status.json
├── opt_outs.json
├── .env
└── README.md

Installation and Setup

Prerequisites

Python 3.10 or later

Node.js and npm

Git

VS Code

1. Clone the repository

git clone YOUR_GITHUB_REPOSITORY_URL
cd Dellivery-NDR-Rescue

2. Backend Setup

Create and activate a virtual environment:

py -m venv venv
.\venv\Scripts\Activate.ps1

Install dependencies:

py -m pip install fastapi uvicorn python-dotenv httpx

Configure your local .env file:

TMS_BASE_URL=YOUR_TMS_SANDBOX_URL
TMS_API_KEY=YOUR_TMS_API_KEY

Never commit your .env file or expose API keys.

Start the backend:

py -m uvicorn backend.main:app --reload

Backend URL: http://localhost:8000

API documentation: http://localhost:8000/docs

3. Frontend Setup

Open a separate terminal:

cd frontend
npm install
npm run dev

Frontend URL: http://localhost:5173

Important API Endpoints

Endpoint

Purpose

/

Backend health check

/ndr-summary

NDR summary metrics

/ndr-events

Retrieve NDR events

/ndr-events/filter

Filter NDR events

/ndr-events/paginated

Paginated NDR data

/tms/ndr

Retrieve NDR data from TMS

/ndr-recommendation

Generate rescue recommendations

/customer-reply/response

Detect customer intent and recommend a response

/create-retry-booking

Create a delivery retry booking

/retry-bookings

Retrieve retry booking history

/handle-no-reply

Handle reminders and escalation

/record-opt-out

Record customer STOP requests

Business Rules and Safety

Retry delivery dates are limited to today through three days ahead.

Sunday delivery is not allowed.

Available delivery slots are morning, afternoon, and evening.

Duplicate retry bookings are prevented locally, with idempotency keys sent to TMS.

Customers who send STOP are excluded from future retry bookings.

Customers who do not respond receive one reminder before escalation.

Customer-facing responses must not promise unauthorized refunds, discounts, or free delivery.

Testing

The project has been tested for:

Backend health and NDR summary retrieval.

Shipment filtering and rescue recommendations.

Customer intent detection for supported message types.

Delivery date and slot validation.

TMS retry booking integration.

Booking history retrieval.

Reminder and operations escalation.

STOP opt-out protection.

Frontend error handling and dashboard navigation.

Current Limitations

The customer conversation interface is a WhatsApp-style simulation; it is not connected to the live WhatsApp Business API.

TMS integration uses a sandbox environment.

JSON files are used for local persistence rather than a production database.

Customer intent detection currently uses rule-based logic.

Future Improvements

Integrate the official WhatsApp Business API.

Introduce multilingual AI-powered intent classification.

Add a production database.

Improve authentication and role-based access.

Add real-time operations analytics.

Deploy the application to a cloud environment.

Project Goal

The goal of Dellivery NDR Rescue is to reduce failed deliveries and RTO through faster customer communication, intelligent recovery recommendations, and reliable retry booking workflows.

Built as part of the India AI Open Round 2 challenge.
