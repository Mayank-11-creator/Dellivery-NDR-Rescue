
from fastapi import FastAPI
import json
from pathlib import Path
from dotenv import load_dotenv
import os
import httpx
import asyncio
import hashlib
import time
from fastapi.middleware.cors import CORSMiddleware
from datetime import date, timedelta

load_dotenv()

TMS_BASE_URL = os.getenv("TMS_BASE_URL")
TMS_API_KEY = os.getenv("TMS_API_KEY")

app = FastAPI(title="Dellivery NDR Rescue")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://dellivery-ndr-rescue-nu.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/tms-status")
def tms_status():
    return {
        "base_url_configured": bool(TMS_BASE_URL),
        "api_key_configured": bool(TMS_API_KEY)
    }


BASE_DIR = Path(__file__).resolve().parent.parent
NDR_FILE = BASE_DIR / "ndr_events_public.jsonl"
REMINDER_FILE = BASE_DIR / "reminder_status.json"
OPT_OUT_FILE = BASE_DIR / "opt_outs.json"
RETRY_FILE = BASE_DIR / "retry_bookings.json"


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

    all_events = []
    page = 1
    failed_page = None

    async with httpx.AsyncClient(timeout=60) as client:
        while True:
            params = {
                "status": "open",
                "page": page,
                "per_page": 50
            }

            success = False

            for attempt in range(3):
                try:
                    response = await client.get(
                        f"{TMS_BASE_URL}/v1/ndr",
                        headers=headers,
                        params=params
                    )

                    response.raise_for_status()
                    data = response.json()
                    success = True
                    break

                except (httpx.HTTPError, ValueError) as error:
                    if attempt < 2:
                        await asyncio.sleep(2)
                    else:
                        failed_page = page

            if not success:
                break

            events = data.get("data", [])
            all_events.extend(events)

            next_page = data.get("next_page")

            if not next_page:
                break

            page = next_page

    return {
        "total_events": len(all_events),
        "events": all_events,
        "complete": failed_page is None,
        "failed_page": failed_page,
        "warning": (
            f"TMS failed on page {failed_page} after 3 attempts."
            if failed_page is not None
            else None
        )
    }


def get_rescue_recommendation(reason_code):
    recommendations = {
        "CUSTOMER_NOT_REACHABLE": {
            "action": "SEND_WHATSAPP_MESSAGE",
            "message": "Ask the customer to confirm a convenient delivery time."
        },
        "COD_NOT_READY": {
            "action": "OFFER_PREPAID_OPTION",
            "message": "Offer the customer a secure prepaid payment option."
        },
        "CUSTOMER_REFUSED": {
            "action": "ASK_REFUSAL_REASON",
            "message": "Ask the customer why they refused the delivery."
        },
        "FUTURE_DELIVERY_REQUESTED": {
            "action": "SCHEDULE_NEW_DELIVERY",
            "message": "Ask the customer to select a new delivery date."
        },
        "ADDRESS_ISSUE": {
            "action": "REQUEST_CORRECTED_ADDRESS",
            "message": "Ask the customer to confirm their correct delivery address."
        }
    }

    return recommendations.get(
        reason_code,
        {
            "action": "SEND_TO_OPERATIONS",
            "message": "This issue requires manual operations support."
        }
    )


@app.get("/ndr-recommendation")
def ndr_recommendation(reason_code: str):
    recommendation = get_rescue_recommendation(reason_code)

    return {
        "reason_code": reason_code,
        "recommendation": recommendation
    }


@app.get("/shipments/{awb}/recommendation")
def shipment_recommendation(awb: str):
    shipment = get_shipment(awb)

    if shipment.get("message") == "Shipment not found":
        return {
            "message": "Shipment not found"
        }

    reason_code = shipment.get("reason_code")

    recommendation = get_rescue_recommendation(reason_code)

    return {
        "awb": awb,
        "ndr_id": shipment.get("ndr_id"),
        "reason_code": reason_code,
        "recommendation": recommendation
    }


def understand_customer_reply(message: str):
    message = message.lower().strip()
    message = message.strip(" .,!?:;")

    # Customer wants to stop messages
    if message in ["stop", "unsubscribe", "opt out"]:
        return "OPT_OUT"

    # Customer provides a corrected address
    if any(word in message for word in [
        "address",
        "location",
        "wrong address",
        "change address",
        "correct address",
        "pincode",
        "pin code",
        "landmark",
        "my address",
        "pata",
    ]):
        return "ADDRESS_UPDATE"

    # Customer wants to pay online
    if any(word in message for word in [
        "online",
        "upi",
        "pay",
        "prepaid",
        "payment",
        "pay online",
    ]):
        return "PREPAID_REQUEST"

    # Customer refuses or cancels delivery
    if any(word in message for word in [
        "refused",
        "cancel",
        "don't want",
        "do not want",
        "not needed",
        "not interested",
        "mat bhejo",
    ]):
        return "DELIVERY_REFUSED"

    # Customer requests another delivery time
    if any(word in message for word in [
        "tomorrow",
        "today",
        "day after tomorrow",
        "morning",
        "afternoon",
        "evening",
        "later",
        "reschedule",
        "another day",
        "next day",
        "kal",
        "subah",
        "shaam",
        "dopahar",
    ]):
        return "RESCHEDULE_REQUEST"

    return "UNKNOWN"


@app.get("/customer-reply")
def customer_reply(message: str):
    intent = understand_customer_reply(message)

    return {
        "customer_message": message,
        "detected_intent": intent
    }


def get_customer_response(intent: str):
    responses = {
        "OPT_OUT": "You have been opted out of delivery messages.",
        "RESCHEDULE_REQUEST": "Please choose a delivery date and a morning, afternoon, or evening slot.",
        "PREPAID_REQUEST": "We can help you with a secure online payment option.",
        "ADDRESS_UPDATE": "Please share your corrected delivery address.",
        "DELIVERY_REFUSED": "Could you please tell us why you refused the delivery?"
    }

    return responses.get(
        intent,
        "Our operations team will assist you shortly."
    )


@app.get("/customer-reply/response")
def customer_reply_response(message: str):
    intent = understand_customer_reply(message)
    response = get_customer_response(intent)

    actions = {
        "OPT_OUT": "RECORD_CUSTOMER_OPTOUT",
        "RESCHEDULE_REQUEST": "PREPARE_RETRY_BOOKING",
        "PREPAID_REQUEST": "INITIATE_PREPAID_GUIDANCE",
        "ADDRESS_UPDATE": "REQUEST_ADDRESS_CORRECTION",
        "DELIVERY_REFUSED": "ESCALATE_TO_OPERATIONS",
        "UNKNOWN": "ESCALATE_TO_OPERATIONS"
    }

    return {
        "detected_intent": intent,
        "recommended_response": response,
        "recommended_action": actions.get(
            intent,
            "ESCALATE_TO_OPERATIONS"
        )
    }


def validate_delivery_slot(delivery_date: str, slot: str):
    try:
        selected_date = date.fromisoformat(delivery_date)
    except ValueError:
        return {"valid": False, "message": "Invalid date format. Use YYYY-MM-DD."}

    today = date.today()
    latest_date = today + timedelta(days=3)

    if selected_date.weekday() == 6:
        return {"valid": False, "message": "Sunday delivery is not available."}

    if selected_date < today or selected_date > latest_date:
        return {"valid": False, "message": "Choose a date from today to the next 3 days."}

    if slot.lower() not in ["morning", "afternoon", "evening"]:
        return {"valid": False, "message": "Choose morning, afternoon, or evening."}

    return {"valid": True, "message": "Delivery slot is valid."}


@app.get("/validate-delivery-slot")
def validate_delivery_slot_api(delivery_date: str, slot: str):
    return validate_delivery_slot(delivery_date, slot)


def create_retry_booking(awb: str, delivery_date: str, slot: str):
    # Prevent retry booking if the customer has opted out.
    if OPT_OUT_FILE.exists():
        with open(OPT_OUT_FILE, "r", encoding="utf-8") as file:
            opted_out_awbs = json.load(file)
    else:
        opted_out_awbs = []

    if awb.strip() in opted_out_awbs:
        return {
            "success": False,
            "message": "Booking blocked. Customer has opted out using STOP."
        }

    if not TMS_BASE_URL or not TMS_API_KEY:
        return {
            "success": False,
            "message": "TMS configuration is missing."
        }

    if RETRY_FILE.exists():
        with open(RETRY_FILE, "r", encoding="utf-8") as file:
            bookings = json.load(file)
    else:
        bookings = []

    for booking in bookings:
        if booking["awb"] == awb:
            return {
                "success": False,
                "message": "A retry booking already exists for this shipment."
            }

    validation = validate_delivery_slot(delivery_date, slot)

    if not validation["valid"]:
        return {
            "success": False,
            "message": validation["message"]
        }

    slot = slot.lower()

    # Create a stable key so retries use the same booking identity.
    key_data = f"{awb}-{delivery_date}-{slot}"
    idempotency_key = hashlib.sha256(
        key_data.encode("utf-8")
    ).hexdigest()

    url = f"{TMS_BASE_URL.rstrip('/')}/v1/shipments/{awb}/reattempt"

    headers = {
        "Authorization": f"Bearer {TMS_API_KEY.strip()}",
        "Idempotency-Key": idempotency_key
    }

    payload = {
        "date": delivery_date,
        "slot": slot,
        "note": "Customer requested a new delivery attempt."
    }

    response = None

    # Retry temporary server errors using the same idempotency key.
    for attempt in range(3):
        try:
            response = httpx.post(
                url,
                headers=headers,
                json=payload,
                timeout=30
            )

            if response.status_code < 500:
                break

            if attempt < 2:
                time.sleep(2)

        except httpx.RequestError:
            if attempt == 2:
                return {
                    "success": False,
                    "message": "TMS connection failed after 3 attempts."
                }

            time.sleep(2)

    if response is None:
        return {
            "success": False,
            "message": "No response received from TMS."
        }

    if response.status_code == 429:
        return {
            "success": False,
            "message": "TMS rate limit reached. Please retry later.",
            "retry_after": response.headers.get("Retry-After")
        }

    if not response.is_success:
        return {
            "success": False,
            "message": "TMS booking failed.",
            "tms_status": response.status_code,
            "tms_response": response.text[:500]
        }

    new_booking = {
        "awb": awb,
        "delivery_date": delivery_date,
        "slot": slot,
        "idempotency_key": idempotency_key,
        "tms_confirmed": True
    }

    bookings.append(new_booking)

    with open(RETRY_FILE, "w", encoding="utf-8") as file:
        json.dump(bookings, file, indent=4)

    return {
        "success": True,
        "message": "Delivery retry successfully booked in TMS.",
        "awb": awb,
        "delivery_date": delivery_date,
        "slot": slot,
        "tms_status": response.status_code
    }


@app.get("/create-retry-booking")
def create_retry_booking_api(awb: str, delivery_date: str, slot: str):
    return create_retry_booking(awb, delivery_date, slot)


@app.get("/handle-no-reply")
def handle_no_reply(awb: str):
    if OPT_OUT_FILE.exists():
        with open(OPT_OUT_FILE, "r", encoding="utf-8") as file:
            opt_outs = json.load(file)

        if awb in opt_outs:
            return {
                "awb": awb,
                "action": "OPTED_OUT",
                "message": "Customer opted out. Do not send further messages."
            }

    if REMINDER_FILE.exists():
        with open(REMINDER_FILE, "r", encoding="utf-8") as file:
            records = json.load(file)
    else:
        records = []

    for record in records:
        if record["awb"] == awb:

            if record["escalated"]:
                return {
                    "awb": awb,
                    "action": "ALREADY_ESCALATED",
                    "message": "This shipment is already escalated to operations."
                }

            record["escalated"] = True
            record["status"] = "ESCALATED_TO_OPERATIONS"

            with open(REMINDER_FILE, "w", encoding="utf-8") as file:
                json.dump(records, file, indent=4)

            return {
                "awb": awb,
                "action": "ESCALATE_TO_OPERATIONS",
                "message": "Customer did not reply after the reminder. Operations team should take over."
            }

    new_record = {
        "awb": awb,
        "reminder_sent": True,
        "escalated": False,
        "status": "REMINDER_SENT"
    }

    records.append(new_record)

    with open(REMINDER_FILE, "w", encoding="utf-8") as file:
        json.dump(records, file, indent=4)

    return {
        "awb": awb,
        "action": "SEND_ONE_REMINDER",
        "message": "Send one reminder to the customer."
    }


@app.get("/record-opt-out")
def record_opt_out(awb: str, message: str):
    if message.strip().upper() != "STOP":
        return {
            "success": False,
            "message": "Only STOP can trigger opt-out."
        }

    if OPT_OUT_FILE.exists():
        with open(OPT_OUT_FILE, "r", encoding="utf-8") as file:
            opt_outs = json.load(file)
    else:
        opt_outs = []

    if awb in opt_outs:
        return {
            "success": True,
            "message": "This shipment is already opted out."
        }

    opt_outs.append(awb)

    with open(OPT_OUT_FILE, "w", encoding="utf-8") as file:
        json.dump(opt_outs, file, indent=4)

    return {
        "success": True,
        "awb": awb,
        "message": "Customer has been opted out of delivery messages."
    }


@app.get("/retry-bookings")
def get_retry_bookings():
    if RETRY_FILE.exists():
        with open(RETRY_FILE, "r", encoding="utf-8") as file:
            bookings = json.load(file)
    else:
        bookings = []

    return {
        "total_bookings": len(bookings),
        "bookings": bookings
    }


@app.post("/update-shipment-address")
def update_shipment_address(awb: str, payload: dict):
    # Check required address fields.
    required_fields = ["line1", "landmark", "city", "pincode"]

    if not all(str(payload.get(field, "")).strip() for field in required_fields):
        return {
            "success": False,
            "message": "House number, landmark, city, and pincode are required."
        }

    if not TMS_BASE_URL or not TMS_API_KEY:
        return {
            "success": False,
            "message": "TMS configuration is missing."
        }

    pincode = str(payload["pincode"]).strip()

    headers = {
        "Authorization": f"Bearer {TMS_API_KEY.strip()}"
    }

    # Step 1: Check pincode serviceability.
    try:
        response = httpx.get(
            f"{TMS_BASE_URL.rstrip('/')}/v1/pincodes/{pincode}",
            headers=headers,
            timeout=20
        )

        if response.status_code == 429:
            return {
                "success": False,
                "message": "TMS rate limit reached. Please retry later.",
                "retry_after": response.headers.get("Retry-After")
            }

        if not response.is_success:
            return {
                "success": False,
                "message": "Could not validate the pincode with TMS."
            }

        pincode_data = response.json()

    except (httpx.RequestError, ValueError):
        return {
            "success": False,
            "message": "Pincode validation service is temporarily unavailable."
        }

    if not pincode_data.get("valid"):
        return {
            "success": False,
            "message": "Please provide a valid pincode."
        }

    if not pincode_data.get("serviceable"):
        return {
            "success": False,
            "message": "This pincode is not serviceable by the courier."
        }

    # Step 2: Prepare the address update.
    address_payload = {
        "line1": str(payload["line1"]).strip(),
        "landmark": str(payload["landmark"]).strip(),
        "city": str(payload["city"]).strip(),
        "pincode": pincode
    }

    # Step 3: Create a stable idempotency key.
    key_data = (
        f"{awb}-{address_payload['line1']}-"
        f"{address_payload['landmark']}-"
        f"{address_payload['city']}-{pincode}"
    )

    idempotency_key = hashlib.sha256(
        key_data.encode("utf-8")
    ).hexdigest()

    update_headers = {
        **headers,
        "Idempotency-Key": idempotency_key
    }

    # Step 4: Update the address in TMS with safe retries.
    max_attempts = 3

    for attempt in range(max_attempts):
        try:
            response = httpx.post(
                f"{TMS_BASE_URL.rstrip('/')}/v1/shipments/{awb}/address",
                headers=update_headers,
                json=address_payload,
                timeout=30
            )

            if response.status_code == 429:
                return {
                    "success": False,
                    "message": "TMS rate limit reached. Please retry later.",
                    "retry_after": response.headers.get("Retry-After")
                }

            if response.status_code >= 500:
                if attempt < max_attempts - 1:
                    time.sleep(2 ** attempt)
                    continue

                return {
                    "success": False,
                    "message": "TMS server is temporarily unavailable after retries."
                }

            if not response.is_success:
                return {
                    "success": False,
                    "message": "TMS could not update the delivery address.",
                    "tms_status": response.status_code
                }

            return {
                "success": True,
                "awb": awb,
                "message": "Delivery address updated successfully."
            }

        except httpx.RequestError:
            if attempt < max_attempts - 1:
                time.sleep(2 ** attempt)
                continue

            return {
                "success": False,
                "message": "TMS address update could not be confirmed after retries. Check shipment status before retrying."
            }
