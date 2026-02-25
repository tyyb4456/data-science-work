import pandas as pd
import pickle
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import RobustScaler
from sklearn.ensemble import RandomForestClassifier, VotingClassifier
from xgboost import XGBClassifier
from lightgbm import LGBMClassifier
from sklearn.metrics import accuracy_score, roc_auc_score
from imblearn.over_sampling import SMOTE
from feature_engineering import engineer_features
import logging
from datetime import datetime

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

TOP_FEATURES = [
    'ph_neutral', 'ph_squared', 'ph', 'high_solids', 'Sulfate',
    'sulfate_chloramine_ratio', 'feature_std', 'ph_distance_from_neutral',
    'ph_hardness', 'chloramines_squared', 'hardness_solids_ratio',
    'turbidity_squared', 'feature_mean', 'ph_chloramines', 'Hardness'
]

def retrain_model(
    original_data_path='water_potability.csv',
    collected_data_path='collected_data.csv',
    min_new_samples=50,
    output_model_path='water_potability_model_v2.pkl'
):
    """
    Retrain model with original data + high-confidence predictions
    
    Args:
        original_data_path: Path to original training data
        collected_data_path: Path to collected predictions
        min_new_samples: Minimum number of new samples required for retraining
        output_model_path: Where to save the retrained model
    """
    
    logger.info("="*60)
    logger.info("🔄 Starting Model Retraining Process")
    logger.info("="*60)
    
    # Load original data
    logger.info(f"\n📂 Loading original data from {original_data_path}")
    df_original = pd.read_csv(original_data_path)
    logger.info(f"Original data: {df_original.shape[0]} samples")
    
    # Load collected data
    logger.info(f"\n📂 Loading collected data from {collected_data_path}")
    try:
        df_collected = pd.read_csv(collected_data_path)
        # Filter high-confidence predictions only
        df_collected = df_collected[df_collected['confidence'] >= 70.0]
        logger.info(f"Collected high-confidence data: {df_collected.shape[0]} samples")
        
        if len(df_collected) < min_new_samples:
            logger.warning(f"⚠️  Not enough new samples ({len(df_collected)} < {min_new_samples})")
            logger.warning("Retraining skipped. Collect more data first.")
            return False
            
    except FileNotFoundError:
        logger.warning("⚠️  No collected data found. Using original data only.")
        df_collected = pd.DataFrame()
    
    # Combine datasets
    if len(df_collected) > 0:
        # Prepare collected data (rename columns to match original)
        df_collected_clean = df_collected[[
            'ph', 'hardness', 'solids', 'chloramines', 'sulfate',
            'conductivity', 'organic_carbon', 'trihalomethanes', 'turbidity'
        ]].copy()
        df_collected_clean.columns = [
            'ph', 'Hardness', 'Solids', 'Chloramines', 'Sulfate',
            'Conductivity', 'Organic_carbon', 'Trihalomethanes', 'Turbidity'
        ]
        df_collected_clean['Potability'] = df_collected['predicted_label'].values
        
        # Combine
        df_combined = pd.concat([df_original, df_collected_clean], ignore_index=True)
        logger.info(f"\n✅ Combined dataset: {df_combined.shape[0]} samples")
        logger.info(f"   Original: {df_original.shape[0]}")
        logger.info(f"   New: {df_collected_clean.shape[0]}")
    else:
        df_combined = df_original
    
    # Engineer features for all data
    logger.info("\n🔧 Engineering features...")
    df_fe = df_combined.copy()
    
    # Add all engineered features (same as training)
    df_fe['ph_hardness'] = df_fe['ph'] * df_fe['Hardness']
    df_fe['ph_chloramines'] = df_fe['ph'] * df_fe['Chloramines']
    df_fe['sulfate_conductivity'] = df_fe['Sulfate'] * df_fe['Conductivity']
    df_fe['hardness_solids'] = df_fe['Hardness'] * df_fe['Solids']
    df_fe['hardness_solids_ratio'] = df_fe['Hardness'] / (df_fe['Solids'] + 1)
    df_fe['sulfate_chloramine_ratio'] = df_fe['Sulfate'] / (df_fe['Chloramines'] + 1)
    df_fe['ph_squared'] = df_fe['ph'] ** 2
    df_fe['turbidity_squared'] = df_fe['Turbidity'] ** 2
    df_fe['chloramines_squared'] = df_fe['Chloramines'] ** 2
    df_fe['ph_neutral'] = ((df_fe['ph'] >= 6.5) & (df_fe['ph'] <= 8.5)).astype(int)
    df_fe['ph_distance_from_neutral'] = np.abs(df_fe['ph'] - 7.0)
    df_fe['high_solids'] = (df_fe['Solids'] > 20000).astype(int)
    
    original_features = ['ph', 'Hardness', 'Solids', 'Chloramines', 'Sulfate',
                        'Conductivity', 'Organic_carbon', 'Trihalomethanes', 'Turbidity']
    df_fe['feature_mean'] = df_fe[original_features].mean(axis=1)
    df_fe['feature_std'] = df_fe[original_features].std(axis=1)
    
    # Select features and target
    X = df_fe[TOP_FEATURES]
    y = df_fe['Potability']
    
    logger.info(f"Feature matrix shape: {X.shape}")
    logger.info(f"Class distribution:\n{y.value_counts()}")
    
    # Apply SMOTE
    logger.info("\n⚖️  Applying SMOTE for class balancing...")
    smote = SMOTE(random_state=42)
    X_sm, y_sm = smote.fit_resample(X, y)
    logger.info(f"After SMOTE: {X_sm.shape[0]} samples")
    
    # Scale
    logger.info("\n📏 Scaling features...")
    scaler = RobustScaler()
    X_scaled = scaler.fit_transform(X_sm)
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y_sm, test_size=0.2, random_state=42, stratify=y_sm
    )
    logger.info(f"Train: {X_train.shape[0]}, Test: {X_test.shape[0]}")
    
    # Load best params from original model
    with open(output_model_path, 'rb') as f:
        old_model = pickle.load(f)
    best_params = old_model.get('best_params', {})
    
    # Train models
    logger.info("\n🚀 Training models...")
    
    xgb = XGBClassifier(**best_params, eval_metric='logloss', random_state=42)
    rf = RandomForestClassifier(n_estimators=300, max_depth=12, random_state=42, n_jobs=-1)
    lgbm = LGBMClassifier(n_estimators=300, learning_rate=0.05, random_state=42, verbose=-1)
    
    voting_clf = VotingClassifier(
        estimators=[('xgb', xgb), ('rf', rf), ('lgbm', lgbm)],
        voting='soft',
        n_jobs=-1
    )
    
    voting_clf.fit(X_train, y_train)
    
    # Evaluate
    y_pred = voting_clf.predict(X_test)
    y_pred_proba = voting_clf.predict_proba(X_test)[:, 1]
    
    accuracy = accuracy_score(y_test, y_pred)
    roc_auc = roc_auc_score(y_test, y_pred_proba)
    
    logger.info("\n✅ Model Performance:")
    logger.info(f"   Accuracy: {accuracy:.4f}")
    logger.info(f"   ROC-AUC: {roc_auc:.4f}")
    
    # Save model
    model_artifacts = {
        'voting_ensemble': voting_clf,
        'scaler': scaler,
        'feature_names': TOP_FEATURES,
        'best_params': best_params,
        'performance': {
            'roc_auc': roc_auc,
            'accuracy': accuracy
        },
        'training_info': {
            'retrained_at': datetime.now().isoformat(),
            'total_samples': len(df_combined),
            'new_samples': len(df_collected) if len(df_collected) > 0 else 0
        }
    }
    
    # Backup old model
    backup_path = output_model_path.replace('.pkl', f'_backup_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pkl')
    import shutil
    shutil.copy(output_model_path, backup_path)
    logger.info(f"\n💾 Backed up old model to {backup_path}")
    
    # Save new model
    with open(output_model_path, 'wb') as f:
        pickle.dump(model_artifacts, f)
    
    logger.info(f"💾 Saved retrained model to {output_model_path}")
    logger.info("\n" + "="*60)
    logger.info("✅ Retraining Complete!")
    logger.info("="*60)
    
    return True


if __name__ == "__main__":
    retrain_model()