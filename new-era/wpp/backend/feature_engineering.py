import numpy as np
import pandas as pd

def engineer_features(data: dict) -> pd.DataFrame:
    """
    Engineer features from raw water quality parameters
    Same logic as your notebook
    
    IMPORTANT: Converts lowercase input keys to capitalized column names
    to match the training data format
    """
    # Map lowercase API inputs to capitalized column names (matching CSV)
    column_mapping = {
        'ph': 'ph',  # ph stays lowercase
        'hardness': 'Hardness',
        'solids': 'Solids',
        'chloramines': 'Chloramines',
        'sulfate': 'Sulfate',
        'conductivity': 'Conductivity',
        'organic_carbon': 'Organic_carbon',
        'trihalomethanes': 'Trihalomethanes',
        'turbidity': 'Turbidity'
    }
    
    # Rename keys to match training data
    renamed_data = {column_mapping.get(k, k): v for k, v in data.items()}
    
    # Create dataframe from input
    df = pd.DataFrame([renamed_data])
    
    # 1. Interaction features
    df['ph_hardness'] = df['ph'] * df['Hardness']
    df['ph_chloramines'] = df['ph'] * df['Chloramines']
    df['sulfate_conductivity'] = df['Sulfate'] * df['Conductivity']
    df['hardness_solids'] = df['Hardness'] * df['Solids']
    
    # 2. Ratio features
    df['hardness_solids_ratio'] = df['Hardness'] / (df['Solids'] + 1)
    df['sulfate_chloramine_ratio'] = df['Sulfate'] / (df['Chloramines'] + 1)
    
    # 3. Polynomial features
    df['ph_squared'] = df['ph'] ** 2
    df['turbidity_squared'] = df['Turbidity'] ** 2
    df['chloramines_squared'] = df['Chloramines'] ** 2
    
    # 4. Domain-specific features
    df['ph_neutral'] = ((df['ph'] >= 6.5) & (df['ph'] <= 8.5)).astype(int)
    df['ph_distance_from_neutral'] = np.abs(df['ph'] - 7.0)
    df['high_solids'] = (df['Solids'] > 20000).astype(int)
    
    # 5. Statistical aggregates
    original_features = ['ph', 'Hardness', 'Solids', 'Chloramines', 'Sulfate', 
                        'Conductivity', 'Organic_carbon', 'Trihalomethanes', 'Turbidity']
    df['feature_mean'] = df[original_features].mean(axis=1)
    df['feature_std'] = df[original_features].std(axis=1)
    
    return df


def select_top_features(df: pd.DataFrame, top_features: list) -> pd.DataFrame:
    """Select only the top 15 features"""
    return df[top_features]