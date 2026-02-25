from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import pickle
import numpy as np
from schemas import (
    WaterQualityInput, 
    PredictionResponse, 
    HealthResponse,
    ModelInfoResponse
)
from feature_engineering import engineer_features, select_top_features
from database import PredictionStorage
from scheduler import ModelRetrainingScheduler
import logging

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Water Potability Prediction API",
    description="API for predicting water potability with automatic model retraining",
    version="2.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables
model_artifacts = None
storage = PredictionStorage('collected_data.csv')
scheduler = None

TOP_FEATURES = [
    'ph_neutral', 'ph_squared', 'ph', 'high_solids', 'Sulfate',
    'sulfate_chloramine_ratio', 'feature_std', 'ph_distance_from_neutral',
    'ph_hardness', 'chloramines_squared', 'hardness_solids_ratio',
    'turbidity_squared', 'feature_mean', 'ph_chloramines', 'Hardness'
]


@app.on_event("startup")
async def startup_event():
    """Load model and start scheduler on startup"""
    global model_artifacts, scheduler
    
    # Load model
    try:
        with open('water_potability_model.pkl', 'rb') as f:
            model_artifacts = pickle.load(f)
        logger.info("✅ Model loaded successfully!")
    except Exception as e:
        logger.error(f"❌ Error loading model: {str(e)}")
        model_artifacts = None
    
    # Start automatic retraining scheduler
    try:
        scheduler = ModelRetrainingScheduler(
            min_samples_for_retraining=50,  # Retrain after 50 new samples
            check_interval_hours=24,         # Check every 24 hours
            auto_retrain_day_of_week='sun',  # Auto-retrain every Sunday
            auto_retrain_hour=2              # At 2:00 AM UTC
        )
        scheduler.start()
        logger.info("✅ Automatic retraining scheduler started!")
    except Exception as e:
        logger.error(f"❌ Error starting scheduler: {str(e)}")


@app.on_event("shutdown")
async def shutdown_event():
    """Stop scheduler on shutdown"""
    global scheduler
    if scheduler:
        scheduler.stop()
        logger.info("✅ Scheduler stopped")


@app.get("/", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy" if model_artifacts is not None else "unhealthy",
        "model_loaded": model_artifacts is not None,
        "message": "Water Potability Prediction API is running"
    }


@app.get("/model/info", response_model=ModelInfoResponse)
async def get_model_info():
    """Get model information"""
    if model_artifacts is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    return {
        "model_type": "Voting Ensemble (XGBoost + Random Forest + LightGBM)",
        "n_features": len(TOP_FEATURES),
        "feature_names": TOP_FEATURES,
        "performance": model_artifacts.get('performance', {})
    }


@app.get("/scheduler/status")
async def get_scheduler_status():
    """Get scheduler status and statistics"""
    global scheduler
    
    if not scheduler:
        raise HTTPException(status_code=503, detail="Scheduler not initialized")
    
    # Get scheduler status
    scheduler_status = scheduler.get_status()
    
    # Get data statistics
    data_stats = storage.get_statistics()
    
    return {
        "success": True,
        "scheduler": scheduler_status,
        "data_collection": data_stats,
        "message": "Scheduler is running" if scheduler_status['scheduler_running'] else "Scheduler is stopped"
    }


@app.post("/scheduler/trigger-retrain")
async def trigger_manual_retrain(background_tasks: BackgroundTasks):
    """Manually trigger model retraining"""
    global scheduler
    
    if not scheduler:
        raise HTTPException(status_code=503, detail="Scheduler not initialized")
    
    if scheduler.retraining_in_progress:
        return {
            "success": False,
            "message": "Retraining is already in progress"
        }
    
    # Trigger retraining in background
    background_tasks.add_task(scheduler.force_retrain_now)
    
    return {
        "success": True,
        "message": "Manual retraining triggered. Check logs for progress."
    }


@app.get("/data/statistics")
async def get_data_statistics():
    """Get statistics about collected data"""
    stats = storage.get_statistics()
    return {
        "success": True,
        "statistics": stats,
        "message": "Data collection statistics retrieved successfully"
    }


@app.post("/predict", response_model=PredictionResponse)
async def predict_potability(input_data: WaterQualityInput):
    """
    Predict water potability
    If confidence > 70%, automatically save to dataset
    """
    if model_artifacts is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    try:
        # Convert input to dict
        data = input_data.model_dump()
        
        # Engineer features
        df_engineered = engineer_features(data)
        
        # Select top features
        df_selected = select_top_features(df_engineered, TOP_FEATURES)
        
        # Scale features
        scaler = model_artifacts['scaler']
        X_scaled = scaler.transform(df_selected)
        
        # Make prediction
        model = model_artifacts['voting_ensemble']
        prediction = int(model.predict(X_scaled)[0])
        probabilities = model.predict_proba(X_scaled)[0]
        
        # Calculate confidence and risk level
        confidence = float(probabilities[prediction] * 100)
        prob_not_potable = float(probabilities[0] * 100)
        prob_potable = float(probabilities[1] * 100)
        
        # Determine risk level
        if prediction == 1 and confidence >= 70:
            risk_level = "LOW"
            message = "Water is safe for drinking with high confidence"
        elif prediction == 1 and confidence >= 60:
            risk_level = "MEDIUM"
            message = "Water appears safe but consider additional testing"
        elif prediction == 0 and confidence >= 70:
            risk_level = "HIGH"
            message = "Water is NOT safe for drinking"
        else:
            risk_level = "MEDIUM"
            message = "Uncertain prediction - recommend professional water testing"
        
        # Auto-save high confidence predictions
        saved_to_dataset = False
        if confidence >= 70.0:
            saved = storage.add_prediction(
                input_data=data,
                prediction=prediction,
                confidence=confidence
            )
            if saved:
                saved_to_dataset = True
                logger.info(f"💾 High-confidence prediction saved (confidence: {confidence:.2f}%)")
        
        return {
            "prediction": prediction,
            "prediction_label": "✅ POTABLE" if prediction == 1 else "❌ NOT POTABLE",
            "confidence": round(confidence, 2),
            "probability_not_potable": round(prob_not_potable, 2),
            "probability_potable": round(prob_potable, 2),
            "risk_level": risk_level,
            "message": message,
            "input_parameters": data,
            "saved_to_dataset": saved_to_dataset
        }
        
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


# Run with: uvicorn main:app --reload