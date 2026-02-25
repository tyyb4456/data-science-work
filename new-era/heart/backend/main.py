# main.py - FastAPI Backend for Heart Disease Prediction

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import pandas as pd
import numpy as np
import pickle
from typing import Optional

# Initialize FastAPI app
app = FastAPI(
    title="Heart Disease Prediction API",
    description="AI-powered cardiovascular risk assessment using XGBoost",
    version="1.0.0"
)

# Configure CORS to allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================================
# LOAD MODEL & PREPROCESSORS
# ==========================================
try:
    # Load the trained model
    with open('xgb_engineered_model.pkl', 'rb') as f:
        model = pickle.load(f)
    
    # Load scaler and encoders
    with open('scaler_new.pkl', 'rb') as f:
        scaler = pickle.load(f)
    
    with open('encoders_new.pkl', 'rb') as f:
        encoders = pickle.load(f)
    
    print("✅ Model and preprocessors loaded successfully!")
except FileNotFoundError as e:
    print(f"⚠️ Warning: {e}")
    print("Model files not found. Please ensure you've saved them.")
    model, scaler, encoders = None, None, None

# ==========================================
# PYDANTIC MODELS (Request/Response)
# ==========================================
class PatientData(BaseModel):
    Age: int = Field(..., ge=1, le=120, description="Patient age")
    Sex: str = Field(..., pattern="^(M|F)$", description="M or F")
    ChestPainType: str = Field(..., pattern="^(ATA|NAP|ASY|TA)$")
    RestingBP: int = Field(..., ge=0, le=300, description="Resting blood pressure")
    Cholesterol: int = Field(..., ge=0, le=600, description="Cholesterol level")
    FastingBS: int = Field(..., ge=0, le=1, description="Fasting blood sugar > 120 mg/dl (1=true, 0=false)")
    RestingECG: str = Field(..., pattern="^(Normal|ST|LVH)$")
    MaxHR: int = Field(..., ge=60, le=220, description="Maximum heart rate")
    ExerciseAngina: str = Field(..., pattern="^(Y|N)$")
    Oldpeak: float = Field(..., ge=-10, le=10, description="ST depression")
    ST_Slope: str = Field(..., pattern="^(Up|Flat|Down)$")

    class Config:
        schema_extra = {
            "example": {
                "Age": 40,
                "Sex": "M",
                "ChestPainType": "ATA",
                "RestingBP": 140,
                "Cholesterol": 289,
                "FastingBS": 0,
                "RestingECG": "Normal",
                "MaxHR": 172,
                "ExerciseAngina": "N",
                "Oldpeak": 0.0,
                "ST_Slope": "Up"
            }
        }

class PredictionResponse(BaseModel):
    hasDisease: bool
    probability: float
    probabilityNoDisease: float
    probabilityDisease: float
    riskLevel: str
    confidence: float
    riskFactors: dict

# ==========================================
# FEATURE ENGINEERING FUNCTION
# ==========================================
def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Apply the same feature engineering as training"""
    
    # 1. AGE-BASED FEATURES
    df['Age_Group'] = pd.cut(df['Age'], 
                             bins=[0, 40, 50, 60, 100], 
                             labels=['Young', 'Middle', 'Senior', 'Elderly'])
    df['Age_Risk'] = (df['Age'] / 10) ** 2
    
    # 2. BLOOD PRESSURE FEATURES
    df['BP_Category'] = pd.cut(df['RestingBP'],
                               bins=[0, 120, 130, 140, 200],
                               labels=['Normal', 'Elevated', 'Stage1', 'Stage2'])
    df['High_BP'] = (df['RestingBP'] > 140).astype(int)
    
    # 3. CHOLESTEROL FEATURES
    df['Chol_Category'] = pd.cut(df['Cholesterol'],
                                 bins=[0, 200, 240, 500],
                                 labels=['Desirable', 'Borderline', 'High'])
    df['High_Cholesterol'] = (df['Cholesterol'] > 240).astype(int)
    df['Chol_Risk'] = df['Cholesterol'] / 100
    
    # 4. HEART RATE FEATURES
    df['MaxHR_Percentage'] = df['MaxHR'] / (220 - df['Age'])
    df['HR_Reserve'] = (220 - df['Age']) - df['MaxHR']
    df['Low_MaxHR'] = (df['MaxHR'] < 100).astype(int)
    
    # 5. INTERACTION FEATURES
    df['Age_Chol_Interaction'] = df['Age'] * df['Cholesterol'] / 1000
    df['Age_BP_Interaction'] = df['Age'] * df['RestingBP'] / 100
    df['Chol_BP_Interaction'] = df['Cholesterol'] * df['RestingBP'] / 10000
    
    # 6. COMPOSITE RISK SCORES
    df['CV_Risk_Score'] = (
        (df['Age'] > 55).astype(int) * 2 +
        (df['RestingBP'] > 140).astype(int) * 2 +
        (df['Cholesterol'] > 240).astype(int) * 2 +
        (df['FastingBS'] == 1).astype(int) * 1 +
        (df['MaxHR'] < 120).astype(int) * 1
    )
    
    # 7. ST SEGMENT & EXERCISE FEATURES
    df['Oldpeak_Severity'] = pd.cut(df['Oldpeak'],
                                    bins=[-1, 0, 1, 2, 10],
                                    labels=['None', 'Mild', 'Moderate', 'Severe'])
    df['High_ST_Depression'] = (df['Oldpeak'] > 1).astype(int)
    
    # 8. GENDER-BASED FEATURES
    df['Male'] = (df['Sex'] == 'M').astype(int)
    df['Male_Age_Interaction'] = df['Male'] * df['Age']
    
    # 9. CHEST PAIN SEVERITY
    chest_pain_severity = {'ATA': 1, 'NAP': 2, 'TA': 3, 'ASY': 4}
    df['ChestPain_Severity'] = df['ChestPainType'].map(chest_pain_severity)
    
    # 10. BOOLEAN COMBINATIONS
    df['Multiple_Risks'] = (
        (df['Age'] > 55).astype(int) +
        (df['RestingBP'] > 140).astype(int) +
        (df['Cholesterol'] > 240).astype(int) +
        (df['ExerciseAngina'] == 'Y').astype(int) +
        (df['Oldpeak'] > 1).astype(int)
    )
    df['High_Risk_Profile'] = (df['Multiple_Risks'] >= 3).astype(int)
    
    return df

def preprocess_input(data: dict) -> pd.DataFrame:
    """Preprocess input data with feature engineering"""
    
    # Create DataFrame
    df = pd.DataFrame([data])
    
    # Apply feature engineering
    df_engineered = engineer_features(df)
    
    # Scale numeric features
    numeric_cols = df_engineered.select_dtypes(include=['int64', 'float64']).columns
    numeric_cols = numeric_cols.drop('FastingBS', errors='ignore')
    df_engineered[numeric_cols] = scaler.transform(df_engineered[numeric_cols])
    
    # Encode categorical features
    categorical_cols = df_engineered.select_dtypes(include=['object', 'category']).columns
    for col in categorical_cols:
        if col in encoders:
            df_engineered[col] = encoders[col].transform(df_engineered[col])
    
    return df_engineered

def calculate_risk_level(probability: float) -> str:
    """Determine risk level based on probability"""
    if probability < 0.2:
        return "Very Low"
    elif probability < 0.4:
        return "Low"
    elif probability < 0.6:
        return "Moderate"
    elif probability < 0.8:
        return "High"
    else:
        return "Very High"

def identify_risk_factors(data: dict) -> dict:
    """Identify present risk factors"""
    risk_factors = {}
    
    if data['Age'] > 55:
        risk_factors['age'] = f"Age {data['Age']} (>55 increases risk)"
    
    if data['RestingBP'] > 140:
        risk_factors['blood_pressure'] = f"High BP: {data['RestingBP']} mmHg"
    
    if data['Cholesterol'] > 240:
        risk_factors['cholesterol'] = f"High Cholesterol: {data['Cholesterol']} mg/dl"
    
    if data['FastingBS'] == 1:
        risk_factors['fasting_bs'] = "Elevated fasting blood sugar"
    
    if data['MaxHR'] < 100:
        risk_factors['max_hr'] = f"Low max heart rate: {data['MaxHR']} bpm"
    
    if data['ExerciseAngina'] == 'Y':
        risk_factors['exercise_angina'] = "Exercise-induced angina present"
    
    if data['Oldpeak'] > 1:
        risk_factors['st_depression'] = f"ST depression: {data['Oldpeak']}"
    
    if data['ChestPainType'] == 'ASY':
        risk_factors['chest_pain'] = "Asymptomatic chest pain type"
    
    return risk_factors

# ==========================================
# API ENDPOINTS
# ==========================================

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "message": "Heart Disease Prediction API is running",
        "model_loaded": model is not None,
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "model_status": "loaded" if model is not None else "not_loaded",
        "scaler_status": "loaded" if scaler is not None else "not_loaded",
        "encoders_status": "loaded" if encoders is not None else "not_loaded"
    }

@app.post("/predict", response_model=PredictionResponse)
async def predict(patient: PatientData):
    """
    Predict heart disease risk for a patient
    
    Returns probability and risk assessment
    """
    
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    try:
        # Convert to dict
        patient_dict = patient.dict()
        
        # Preprocess with feature engineering
        processed_data = preprocess_input(patient_dict)
        
        # Make prediction
        prediction = model.predict(processed_data)[0]
        prediction_proba = model.predict_proba(processed_data)[0]
        
        prob_no_disease = float(prediction_proba[0])
        prob_disease = float(prediction_proba[1])
        
        # Calculate risk level
        risk_level = calculate_risk_level(prob_disease)
        
        # Identify risk factors
        risk_factors = identify_risk_factors(patient_dict)
        
        return PredictionResponse(
            hasDisease=bool(prediction == 1),
            probability=prob_disease,
            probabilityNoDisease=prob_no_disease,
            probabilityDisease=prob_disease,
            riskLevel=risk_level,
            confidence=max(prob_no_disease, prob_disease),
            riskFactors=risk_factors
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.post("/batch-predict")
async def batch_predict(patients: list[PatientData]):
    """
    Predict heart disease risk for multiple patients
    """
    
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    results = []
    for patient in patients:
        try:
            result = await predict(patient)
            results.append(result)
        except Exception as e:
            results.append({"error": str(e)})
    
    return results

@app.get("/model-info")
async def model_info():
    """Get information about the model"""
    return {
        "model_type": "XGBoost Classifier",
        "accuracy": 0.9022,
        "roc_auc": 0.9451,
        "features": 11,
        "engineered_features": 20,
        "training_samples": 918
    }