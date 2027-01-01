
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import pandas as pd
import joblib
from functools import lru_cache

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
    'neighbourhood_group',
    'neighbourhood',
    'latitude',
    'longitude',
    'price',
    'minimum_nights',
    'number_of_reviews',
    'reviews_per_month',
    'calculated_host_listings_count',
    'availability_365'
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


# Load model only once, when first needed
@lru_cache(maxsize=1)
def get_model():
    return joblib.load("Model_small.pkl")


@app.get("/")
def greet():
    return {"message": "Hello Guys"}


@app.post("/Predict")
def Predict(feature: Feature):

    model = get_model()

    row = pd.DataFrame(
        [feature.model_dump()],
        columns=COLUMNS
    )

    prediction = model.predict(row)
    probability = model.predict_proba(row)

    return {
        "Predicted_room_type": prediction.tolist()[0],
        "Probability": probability[0].tolist(),
        "Classes": model.classes_.tolist()
    }
