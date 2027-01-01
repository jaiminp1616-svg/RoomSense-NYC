# RoomSense NYC: Room Type Predictor

A web app that predicts the room type of a New York City listing (Entire home/apt, Private room or Shared room) using a machine learning model served with FastAPI.

## Features

- Clickable neighbourhood map
- Example listings and a "Surprise me" button
- Sliders with input validation
- Probability for each room type
- Price "what-if" chart
- Recent predictions that can be reloaded
- Light and dark themes
- Layout for desktop and mobile

## Tech stack

- **Backend:** Python, FastAPI, Pydantic, pandas, scikit-learn, joblib
- **Frontend:** HTML, CSS, JavaScript (no frameworks)

## Project structure

```
.
├── main.py            # FastAPI backend
├── Model_small.pkl    # Compressed model pipeline
├── index.html         # Web page
├── style.css          # Styles and animations
├── script.js          # Page logic and API calls
├── favicon.svg        # Logo
├── requirements.txt   # Python packages
└── README.md
```

## Run locally

1. Install the packages:

   ```
   pip install fastapi uvicorn pandas joblib scikit-learn
   ```

2. Start the API:

   ```
   python -m uvicorn main:app --reload
   ```

3. Open `index.html` in your browser.

The API runs at `http://127.0.0.1:8000`, with interactive docs at `http://127.0.0.1:8000/docs`.

## API

| Method | Path       | Description           |
|--------|------------|-----------------------|
| GET    | `/`        | Check the API is up   |
| POST   | `/Predict` | Predict the room type |

Example request body:

```json
{
  "neighbourhood_group": "Brooklyn",
  "neighbourhood": "Williamsburg",
  "latitude": 40.7081,
  "longitude": -73.9571,
  "price": 150,
  "minimum_nights": 2,
  "number_of_reviews": 25,
  "reviews_per_month": 1.2,
  "calculated_host_listings_count": 1,
  "availability_365": 180
}
```

The response contains `Predicted_room_type`, `Probability` and `Classes`. The probabilities are in the same order as the classes.

## Deployment

1. Set your live API address in `index.html` (the `apiUrl` field).
2. In `main.py`, replace `"*"` in `allow_origins` with your website address.
3. Use this start command on the API host:

   ```
   uvicorn main:app --host 0.0.0.0 --port $PORT
   ```

4. Pin package versions in `requirements.txt` to the ones used for training.

The model needs much more memory than its compressed file size suggests, so check the host's RAM limit.

## Note

Load `.pkl` files only from sources you trust, because loading one can run code.