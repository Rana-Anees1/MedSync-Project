# MedSync AI service

Python FastAPI service that serves two **machine-learning** risk models to the MedSync Express API:

| Model | Predicts | Used for |
|---|---|---|
| Cancellation-risk model | Probability that a case in preparation is cancelled on the day of surgery | Readiness board, case detail, dashboards, analytics, daily risk alerts |
| Complication-risk model | Probability of a post-operative complication | Chooses the recovery monitoring plan at discharge |

```
React (frontend) → Express API (backend) → AI service (this folder) → trained models
                                 ↘ MongoDB
```

## Important: training data is synthetic

No real patient data exists yet, so the models are trained on a **synthetic dataset** produced by `training/synthetic_data.py`
from a documented, assumed data-generating process. Its overall rates are calibrated to published studies
(20% day-of-surgery cancellation, 30% of them organisational, 12% major complications; sources in
`reports/literature_calibration.md`), but the weight of each factor is an assumption. The models therefore show that the pipeline works end to end
(data → training → evaluation → explained predictions → use in the app); **they are not clinically validated**.
Every prediction is labelled `model.type = "ml"` and `trainedOn = "synthetic data"`, and the UI says so.
MedSync records real outcomes (cancellation reasons, recovery alerts), which can replace the synthetic data later.

## Method

- Algorithm: logistic regression with standardised inputs (scikit-learn), chosen because every prediction can be explained
  exactly as the sum of per-feature contributions (shown as the “main factors”).
- Evaluation on a held-out 20 % test split: ROC AUC, Brier score, accuracy and calibration table (`reports/evaluation.md`).

## Run (Windows / VS Code)

```powershell
cd ai-service
python -m venv .venv
.venv\Scripts\activate                 # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m training.synthetic_data      # creates data/*.csv
python -m training.train               # trains models/*.joblib and writes reports/evaluation.md
python -m pytest                       # 7 tests
uvicorn app.main:app --port 8000       # http://localhost:8000/docs
```

Then set `AI_SERVICE_URL=http://localhost:8000` in `backend/.env` and restart the backend.
If the service is stopped or not configured, the API automatically uses its rule-based estimate.

## Endpoints

| Method | Path | Body |
|---|---|---|
| GET | /health | – (model status, version, metrics) |
| POST | /v1/risk/cancellation | `{ case, patient, today }` |
| POST | /v1/risk/cancellation/batch | `{ cases: [{ case, patient }], today }` |
| POST | /v1/risk/complication | `{ case, patient }` |

Response: `{ probability, level, factors: [{ label, impact, direction }], model: { name, version, type: "ml", trainedOn } }`
(the complication endpoint also returns `tier`). The Express API applies the hospital’s own risk thresholds.
