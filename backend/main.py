"""
FastAPI backend for Customer Re-engagement AI Agent.
Endpoints: CSV upload, AI message generation, Twilio SMS sending.
"""
import os
from typing import List, Dict, Any, Optional

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

from csv_processor import process_csv
from message_generator import generate_marketing_messages
from twilio_service import send_sms_messages

app = FastAPI(
    title="Customer Re-engagement AI Agent",
    description="Upload customer CSVs, sanitize data with AI, generate win-back messages, send via Twilio.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "1.0.0"}


# ── CSV Upload ────────────────────────────────────────────────────────────────

@app.post("/api/upload-csv")
async def upload_csv(file: UploadFile = File(...)):
    """
    Accept a CSV upload and return three categorized customer arrays:
    - clean: valid name + valid phone
    - notClean: missing name or invalid phone
    - duplicates: records sharing phone or email with another record
    """
    if not file.filename.lower().endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only .csv files are accepted.")

    raw = await file.read()

    # Try UTF-8 first, fall back to Latin-1
    for encoding in ('utf-8', 'latin-1', 'cp1252'):
        try:
            csv_text = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        raise HTTPException(status_code=400, detail="Unable to decode the CSV file.")

    try:
        result = process_csv(csv_text)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Processing error: {exc}")


# ── Message Generation ────────────────────────────────────────────────────────

class GenerateMessagesRequest(BaseModel):
    customers: List[Dict[str, Any]]
    businessName: Optional[str] = "Our Business"


@app.post("/api/generate-messages")
async def generate_messages(body: GenerateMessagesRequest):
    """
    Use LangChain + Claude claude-opus-4-6 to generate 3 SMS re-engagement message flavors.
    """
    if not body.customers:
        raise HTTPException(status_code=400, detail="No customers provided.")

    try:
        messages = generate_marketing_messages(body.customers, body.businessName or "Our Business")
        return {"messages": messages}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


# ── Send SMS ──────────────────────────────────────────────────────────────────

class SendSMSRequest(BaseModel):
    recipients: List[Dict[str, Any]]
    message: str


@app.post("/api/send-sms")
async def send_sms(body: SendSMSRequest):
    """Send the chosen marketing message to selected customers via Twilio."""
    if not body.recipients:
        raise HTTPException(status_code=400, detail="No recipients provided.")
    if not body.message.strip():
        raise HTTPException(status_code=400, detail="Message text is required.")

    try:
        result = send_sms_messages(body.recipients, body.message)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
