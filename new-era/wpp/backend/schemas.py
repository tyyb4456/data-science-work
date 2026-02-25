from pydantic import BaseModel, Field, validator
from typing import Literal

class WaterQualityInput(BaseModel):
    """Input schema for water quality prediction"""
    ph: float = Field(..., ge=0, le=14, description="pH level (0-14)")
    hardness: float = Field(..., ge=0, description="Hardness in mg/L")
    solids: float = Field(..., ge=0, description="Total dissolved solids in ppm")
    chloramines: float = Field(..., ge=0, description="Chloramines in mg/L")
    sulfate: float = Field(..., ge=0, description="Sulfate in mg/L")
    conductivity: float = Field(..., ge=0, description="Conductivity in μS/cm")
    organic_carbon: float = Field(..., ge=0, description="Organic carbon in mg/L")
    trihalomethanes: float = Field(..., ge=0, description="Trihalomethanes in μg/L")
    turbidity: float = Field(..., ge=0, description="Turbidity in NTU")
    
    class Config:
        json_schema_extra = {
            "example": {
                "ph": 7.5,
                "hardness": 180.0,
                "solids": 20000.0,
                "chloramines": 7.0,
                "sulfate": 350.0,
                "conductivity": 400.0,
                "organic_carbon": 12.0,
                "trihalomethanes": 70.0,
                "turbidity": 3.5
            }
        }


class PredictionResponse(BaseModel):
    """Response schema for prediction"""
    prediction: int  # 0 or 1
    prediction_label: str  # "POTABLE" or "NOT POTABLE"
    confidence: float  # Confidence percentage
    probability_not_potable: float
    probability_potable: float
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    message: str
    input_parameters: dict


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    model_loaded: bool
    message: str


class ModelInfoResponse(BaseModel):
    """Model information response"""
    model_type: str
    n_features: int
    feature_names: list
    performance: dict

class PredictionResponse(BaseModel):
    """Response schema for prediction"""
    prediction: int
    prediction_label: str
    confidence: float
    probability_not_potable: float
    probability_potable: float
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    message: str
    input_parameters: dict
    saved_to_dataset: bool = False  # New field