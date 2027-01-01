# RoomSense NYC: AI-Powered Room Type Predictor

RoomSense NYC is a machine learning web application that predicts the room type of a New York City Airbnb listing based on its location, pricing, availability, and hosting details.

It classifies listings into three categories:
- Entire home/apt
- Private room
- Shared room

The application uses an optimized Random Forest classification pipeline served through FastAPI, with an interactive frontend built using HTML, CSS, and JavaScript.

## Features

- **Interactive NYC Map:** Select neighbourhoods directly from a clickable map.
- **Room Type Prediction:** Predicts one of three Airbnb room categories.
- **Probability Analysis:** Displays prediction probabilities for all three classes.
- **What-if Price Analysis:** Explore how changing listing prices affects model predictions through an interactive chart.
- **Example Listings:** Try predefined listing examples or generate a random example.
- **Recent Predictions:** View and reload previous predictions.
- **Interactive Sliders:** Adjust numerical features with synchronized input controls.
- **Input Validation:** Validates user inputs before sending API requests.
- **Responsive Design:** Optimized for desktop and mobile devices.
- **Dark and Light Themes:** Switch between two visual themes.

## Tech Stack

| Component | Technologies |
|---|---|
| Programming Language | Python, JavaScript |
| Machine Learning | Scikit-learn, Random Forest |
| Backend | FastAPI, Pydantic |
| Data Processing | Pandas, NumPy |
| Model Serialization | Joblib |
| Frontend | HTML5, CSS3, JavaScript |
| Deployment | Render, Vercel |

## Machine Learning Model

The project uses the New York City Airbnb Open Data dataset from Kaggle.

**Dataset:** [New York City Airbnb Open Data](https://www.kaggle.com/datasets/dgomonov/new-york-city-airbnb-open-data)

- Original dataset: 48,895 listings.
- Classification algorithm: Random Forest Classifier.
- Preprocessing: ColumnTransformer and Pipeline.
- Numerical features: Median imputation and StandardScaler.
- Categorical features: Most-frequent imputation and OneHotEncoder.
- Class balancing: Balanced class weights.

### Model Performance

| Metric | Score |
|---|---:|
| Accuracy | 85.63% |
| Macro F1-score | 74.63% |

*Evaluation results are from the held-out test dataset.*

### Model Optimization

The original model required excessive memory when deployed.

To improve deployment efficiency, an optimized model version was created with a smaller serialized size and fewer decision trees.

| Metric | Original Model | Optimized Model |
|---|---:|---:|
| Model size | 43.78 MB | 7.87 MB |
| Random Forest trees | 300 | 150 |
| Total tree nodes | 2,420,296 | 364,842 |
| RAM after loading | 389.21 MB | 203.09 MB |

The optimized model significantly reduces memory consumption, making it more suitable for resource-constrained deployment environments.

## Project Structure

```text
RoomSense-NYC/
│
├── main.py              # FastAPI backend
├── Model_v2.pkl         # Optimized ML model
├── index.html           # Frontend structure
├── style.css            # Styling and animations
├── script.js            # Frontend logic and API integration
├── favicon.svg          # Application icon
├── requirements.txt     # Python dependencies
└── README.md            # Project documentation
```

## Installation and Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/jaiminp1616-svg/RoomSense-NYC.git
cd RoomSense-NYC
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Start the FastAPI backend

```bash
python -m uvicorn main:app --reload
```

The API will be available at:

- API: http://127.0.0.1:8000
- Interactive API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

### 4. Run the frontend

Open `index.html` in your browser and configure the API URL as:

```text
http://127.0.0.1:8000
```

## API Documentation

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Check API availability |
| GET | `/health` | Check service and model loading status |
| POST | `/Predict` | Predict the room type and return probabilities |

### Example Request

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

### Example Response

```json
{
  "Predicted_room_type": "Private room",
  "Probability": [0.15, 0.75, 0.10],
  "Classes": [
    "Entire home/apt",
    "Private room",
    "Shared room"
  ]
}
```

*Probabilities above are illustrative.*

## Deployment

RoomSense NYC uses separate frontend and backend hosting.

- **Frontend:** Vercel
- **Backend:** Render

The backend uses the following production start command:

```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

The frontend communicates with the deployed FastAPI service through HTTP requests.

CORS is configured to allow requests from the deployed frontend domain.

The optimized model (`Model_v2.pkl`) is loaded lazily and reused between prediction requests to reduce unnecessary memory usage.

## Important Note

Pickle-based model files (`.pkl`) can execute arbitrary code during loading. Only load model files from trusted sources.

---

**Developed by Jaimin Patel**

[GitHub](https://github.com/jaiminp1616-svg) · [LinkedIn](https://www.linkedin.com/in/pateljaimin1616/)
