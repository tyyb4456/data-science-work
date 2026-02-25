import pandas as pd
import os
from datetime import datetime
import json
from typing import Dict
import logging

logger = logging.getLogger(__name__)

class PredictionStorage:
    """Handle storage of predictions for continuous learning"""
    
    def __init__(self, storage_path='collected_data.csv'):
        self.storage_path = storage_path
        self.columns = [
            'timestamp', 'ph', 'hardness', 'solids', 'chloramines', 
            'sulfate', 'conductivity', 'organic_carbon', 'trihalomethanes', 
            'turbidity', 'predicted_label', 'confidence', 'user_feedback'
        ]
        self._initialize_storage()
    
    def _initialize_storage(self):
        """Create storage file if it doesn't exist"""
        if not os.path.exists(self.storage_path):
            df = pd.DataFrame(columns=self.columns)
            df.to_csv(self.storage_path, index=False)
            logger.info(f"✅ Created new storage file: {self.storage_path}")
        else:
            logger.info(f"📂 Using existing storage: {self.storage_path}")
    
    def add_prediction(self, input_data: Dict, prediction: int, 
                      confidence: float, user_feedback: str = None) -> bool:
        """
        Add a new prediction to storage
        
        Args:
            input_data: Dictionary of water quality parameters
            prediction: 0 or 1 (not potable or potable)
            confidence: Confidence percentage (0-100)
            user_feedback: Optional user feedback
        
        Returns:
            bool: True if saved successfully
        """
        try:
            # Create new row
            new_row = {
                'timestamp': datetime.now().isoformat(),
                'ph': input_data['ph'],
                'hardness': input_data['hardness'],
                'solids': input_data['solids'],
                'chloramines': input_data['chloramines'],
                'sulfate': input_data['sulfate'],
                'conductivity': input_data['conductivity'],
                'organic_carbon': input_data['organic_carbon'],
                'trihalomethanes': input_data['trihalomethanes'],
                'turbidity': input_data['turbidity'],
                'predicted_label': prediction,
                'confidence': confidence,
                'user_feedback': user_feedback
            }
            
            # Read existing data
            df = pd.read_csv(self.storage_path)
            
            # Append new row
            df = pd.concat([df, pd.DataFrame([new_row])], ignore_index=True)
            
            # Save
            df.to_csv(self.storage_path, index=False)
            
            logger.info(f"✅ Saved prediction with confidence {confidence:.2f}%")
            return True
            
        except Exception as e:
            logger.error(f"❌ Error saving prediction: {str(e)}")
            return False
    
    def get_high_confidence_data(self, confidence_threshold: float = 70.0) -> pd.DataFrame:
        """Get all predictions above confidence threshold"""
        try:
            df = pd.read_csv(self.storage_path)
            high_conf = df[df['confidence'] >= confidence_threshold]
            logger.info(f"📊 Found {len(high_conf)} high-confidence predictions")
            return high_conf
        except Exception as e:
            logger.error(f"❌ Error reading data: {str(e)}")
            return pd.DataFrame()
    
    def get_statistics(self) -> Dict:
        """Get statistics about collected data"""
        try:
            df = pd.read_csv(self.storage_path)
            
            stats = {
                'total_predictions': len(df),
                'high_confidence_count': len(df[df['confidence'] >= 70.0]),
                'potable_predictions': len(df[df['predicted_label'] == 1]),
                'not_potable_predictions': len(df[df['predicted_label'] == 0]),
                'average_confidence': df['confidence'].mean() if len(df) > 0 else 0,
                'last_update': df['timestamp'].max() if len(df) > 0 else None
            }
            
            return stats
            
        except Exception as e:
            logger.error(f"❌ Error getting statistics: {str(e)}")
            return {}