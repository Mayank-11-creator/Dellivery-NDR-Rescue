from fastapi import FastAPI
import json
from pathlib import Path
from dotenv import load_dotenv
import os
import httpx

load_dotenv()

TMS_BASE_URL = os.getenv("TMS_BASE_URL")
TMS_API_KEY = os.getenv("TMS_API_KEY")

app = FastAPI(title="Dellivery NDR Rescue")


@app.get("/tms-status")
def tms_status():
    return {
        "base_url_configured": bool(TMS_BASE_URL),
        "api_key_configured": bool(TMS_API_KEY)
    }


BASE_DIR = Path(__file__).resolve().parent.parent
NDR_FILE = BASE_DIR / "ndr_events.jsonl"


@app.get("/")
def home():
    return {
        "message": "Dellivery NDR Rescue Backend is Running!"
    }


@app.get("/ndr-events")
def get_ndr_events():
    events = []

    with open(NDR_FILE, "r", encoding="utf-8") as file:
        for line in file:
            if line.strip():
                events.append(json.loads(line))

    return {
        "total_events": len(events),
        "events": events[:10]
    }


@app.get("/ndr-summary")
def get_ndr_summary():
    summary = {}

    with open(NDR_FILE, "r", encoding="utf-8") as file:
        for line in file:
            if line.strip():
                event = json.loads(line)
                reason = event.get("reason_code", "UNKNOWN")

                if reason in summary:
                    summary[reason] += 1
                else:
                    summary[reason] = 1

    return {
        "total_events": sum(summary.values()),
        "reason_summary": summary
    }


@app.get("/shipments/{awb}")
def get_shipment(awb: str):
    with open(NDR_FILE, "r", encoding="utf-8") as file:
        for line in file:
            if line.strip():
                event = json.loads(line)

                if event.get("awb") == awb:
                    return event

    return {
        "message": "Shipment not found"
    }


@app.get("/ndr-events/filter")
def filter_ndr_events(reason_code: str):
    filtered_events = []

    with open(NDR_FILE, "r", encoding="utf-8") as file:
        for line in file:
            if line.strip():
                event = json.loads(line)

                if event.get("reason_code") == reason_code:
                    filtered_events.append(event)

    return {
        "reason_code": reason_code,
        "total_events": len(filtered_events),
        "events": filtered_events[:10]
    }


@app.get("/ndr-events/paginated")
def get_paginated_events(page: int = 1, per_page: int = 10):
    events = []

    with open(NDR_FILE, "r", encoding="utf-8") as file:
        for line in file:
            if line.strip():
                events.append(json.loads(line))

    total_events = len(events)

    start = (page - 1) * per_page
    end = start + per_page

    return {
        "total_events": total_events,
        "page": page,
        "per_page": per_page,
        "events": events[start:end]
    }


@app.get("/tms/ndr")
async def get_tms_ndr():
    headers = {
        "Authorization": f"Bearer {TMS_API_KEY.strip()}"
    }

    params = {
        "status": "open",
        "page": 1,
        "per_page": 50
    }

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{TMS_BASE_URL}/v1/ndr",
            headers=headers,
            params=params,
            timeout=30
        )

    return response.json()


@app.get("/tms/ndr-summary")
async def tms_ndr_summary():
    headers = {
        "Authorization": f"Bearer {TMS_API_KEY.strip()}"
    }

    params = {
        "status": "open",
        "page": 1,
        "per_page": 50
    }

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{TMS_BASE_URL}/v1/ndr",
            headers=headers,
            params=params,
            timeout=30
        )

    data = response.json()

    return {
        "total_events": len(data.get("data", [])),
        "events": data.get("data", [])
    }