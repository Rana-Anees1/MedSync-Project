"""
Feature extraction shared by training and the prediction API.

The API receives the same case object that the Express API builds (see backend/src/services/caseDto.js):
{ status, surgeryDate, lastPatientActivity, items[], labs.abnormal[], confirmations.patient, operation, procedureName, ... }
and a patient object { age, comorbidities[], bmi, smoker, previousNoShow }.
"""
from datetime import date

CLOSED = {"completed", "not_required"}
READY_STATES = {"READY", "SCHEDULED"}

# name -> label used when explaining a prediction
CANCELLATION_FEATURES = [
    ("overdue_items", "Readiness items overdue"),
    ("pending_required", "Required items still open"),
    ("days_to_surgery", "Days until surgery"),
    ("not_cleared_near_surgery", "Not cleared by anaesthesia close to surgery"),
    ("inactive_days", "Days since the patient last responded"),
    ("donor_pending_near_surgery", "Blood donor not arranged close to surgery"),
    ("comorbidity_count", "Number of comorbidities"),
    ("abnormal_results", "Abnormal pre-operative result recorded"),
    ("previous_no_show", "Missed a previous appointment"),
    ("patient_confirmed", "Patient confirmed attendance"),
    ("case_ready", "Case already ready or scheduled"),
]
COMPLICATION_FEATURES = [
    ("age", "Age"),
    ("diabetes", "Diabetes"),
    ("smoker", "Smoker"),
    ("obesity", "BMI 30 or above"),
    ("procedure_risk", "Procedure type"),
    ("long_operation", "Operation longer than 100 minutes"),
    ("abnormal_results", "Abnormal pre-operative result recorded"),
    ("preop_overdue_count", "Delays during pre-operative preparation"),
]
PROCEDURE_RISK = {
    "Laparoscopic cholecystectomy": 0.30,
    "Inguinal hernia repair (open mesh)": 0.20,
    "Total thyroidectomy": 0.35,
    "Laparoscopic interval appendicectomy": 0.25,
    "Excision of pilonidal sinus": 0.40,
}


def _d(iso):
    y, m, dd = (int(x) for x in str(iso)[:10].split("-"))
    return date(y, m, dd)


def _days(a, b):
    return (_d(a) - _d(b)).days


def cancellation_features(case: dict, patient: dict | None, today: str) -> dict:
    patient = patient or {}
    items = case.get("items") or []
    days = max(-5, min(30, _days(case["surgeryDate"], today)))
    last = case.get("lastPatientActivity") or case.get("listedOn") or today
    donor = next((i for i in items if i.get("key") == "donors"), None)
    status = case.get("status", "")
    return {
        "overdue_items": sum(1 for i in items if i.get("status") == "overdue"),
        "pending_required": sum(1 for i in items if i.get("mandatory") and i.get("status") not in CLOSED),
        "days_to_surgery": days,
        "not_cleared_near_surgery": int(status not in READY_STATES and days <= 3),
        "inactive_days": max(0, min(14, _days(today, last))),
        "donor_pending_near_surgery": int(bool(donor) and donor.get("status") not in CLOSED and days <= 3),
        "comorbidity_count": len(patient.get("comorbidities") or []),
        "abnormal_results": int(bool((case.get("labs") or {}).get("abnormal"))),
        "previous_no_show": int(bool(patient.get("previousNoShow"))),
        "patient_confirmed": int(bool((case.get("confirmations") or {}).get("patient"))),
        "case_ready": int(status in READY_STATES),
    }


def complication_features(case: dict, patient: dict | None) -> dict:
    patient = patient or {}
    op = case.get("operation") or {}
    return {
        "age": float(patient.get("age") or 45),
        "diabetes": int("Diabetes" in (patient.get("comorbidities") or [])),
        "smoker": int(bool(patient.get("smoker"))),
        "obesity": int((patient.get("bmi") or 0) >= 30),
        "procedure_risk": PROCEDURE_RISK.get(case.get("procedureName", ""), 0.25),
        "long_operation": int((op.get("durationMin") or 0) > 100),
        "abnormal_results": int(bool((case.get("labs") or {}).get("abnormal"))),
        "preop_overdue_count": int(case.get("preopOverdueCount") or 0),
    }


NEGATIVE = {
    "not_cleared_near_surgery": "Clearance not yet urgent",
    "donor_pending_near_surgery": "No donor problem close to surgery",
    "abnormal_results": "No abnormal results recorded",
    "previous_no_show": "No missed appointments",
    "patient_confirmed": "Attendance not confirmed",
    "case_ready": "Not yet ready or scheduled",
    "diabetes": "No diabetes",
    "smoker": "Non-smoker",
    "obesity": "BMI below 30",
    "long_operation": "Operation 100 minutes or shorter",
}


def describe(name: str, value, label: str) -> str:
    """Human-readable explanation line for one feature value."""
    if name in {"overdue_items", "pending_required", "comorbidity_count", "preop_overdue_count"}:
        return f"{label}: {int(value)}"
    if name in {"days_to_surgery", "inactive_days"}:
        return f"{label}: {int(value)}"
    if name == "age":
        return f"Age {int(value)}"
    if name == "procedure_risk":
        return label
    return label if value else NEGATIVE.get(name, label)
