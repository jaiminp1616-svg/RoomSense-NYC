
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import pandas as pd
import joblib
import threading
import numpy as np

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://room-sense-nyc.vercel.app",
        "https://room-sense-nyc-git-main-jaiminp1616-svg.vercel.app",
        "http://localhost:3000",
        "http://127.0.0.1:5500"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"]
)

COLUMNS = [
    "neighbourhood_group",
    "neighbourhood",
    "latitude",
    "longitude",
    "price",
    "minimum_nights",
    "number_of_reviews",
    "reviews_per_month",
    "calculated_host_listings_count",
    "availability_365"
]

class Feature(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    price: float = Field(..., gt=0)
    minimum_nights: int = Field(..., ge=1, le=365)
    number_of_reviews: int = Field(..., ge=0)
    reviews_per_month: float = Field(..., ge=0)
    calculated_host_listings_count: int = Field(..., ge=0)
    availability_365: int = Field(..., ge=0, le=365)
    neighbourhood_group: str = Field(..., min_length=1)
    neighbourhood: str = Field(..., min_length=1)


_model = None

model_lock = threading.Lock()
prediction_lock = threading.Lock()


def get_model():
    global _model

    if _model is None:
        with model_lock:
            if _model is None:
                _model = joblib.load("Model_v2.pkl")

                # Avoid parallel tree prediction workers.
                classifier = _model.named_steps["Classifer"]
                classifier.n_jobs = 1

    return _model


@app.get("/")
def greet():
    return {"message": "RoomSense-NYC API is running"}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": _model is not None
    }


@app.post("/Predict")
def predict(feature: Feature):

    model = get_model()

    row = pd.DataFrame(
        [feature.model_dump()],
        columns=COLUMNS
    )

    # Only one prediction operation.
    with prediction_lock:
        probabilities = model.predict_proba(row)[0]

    predicted_index = int(np.argmax(probabilities))

    return {
        "Predicted_room_type": model.classes_[predicted_index],
        "Probability": probabilities.tolist(),
        "Classes": model.classes_.tolist()
    }
