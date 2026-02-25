from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from datetime import datetime
import logging
from database import PredictionStorage
from retrain_model import retrain_model
import os

logger = logging.getLogger(__name__)

class ModelRetrainingScheduler:
    """Handles automatic model retraining on a schedule"""
    
    def __init__(self, 
                 min_samples_for_retraining=200,
                 check_interval_hours=24,
                 auto_retrain_day_of_week='sun',
                 auto_retrain_hour=2):
        """
        Initialize the scheduler
        
        Args:
            min_samples_for_retraining: Minimum new samples needed to trigger retraining
            check_interval_hours: How often to check if retraining is needed (in hours)
            auto_retrain_day_of_week: Day to auto-retrain (mon, tue, wed, thu, fri, sat, sun)
            auto_retrain_hour: Hour of day to retrain (0-23, in 24-hour format)
        """
        self.scheduler = BackgroundScheduler(timezone='UTC')
        self.storage = PredictionStorage()
        self.min_samples = min_samples_for_retraining
        self.check_interval_hours = check_interval_hours
        self.auto_retrain_day = auto_retrain_day_of_week
        self.auto_retrain_hour = auto_retrain_hour
        
        self.last_retrain_time = None
        self.retraining_in_progress = False
        
    def check_and_retrain(self):
        """Check if we have enough data and trigger retraining if needed"""
        
        if self.retraining_in_progress:
            logger.info("⏳ Retraining already in progress, skipping...")
            return
        
        try:
            logger.info("\n" + "="*60)
            logger.info(f"🔍 Scheduled Check: {datetime.now().isoformat()}")
            logger.info("="*60)
            
            # Get statistics
            stats = self.storage.get_statistics()
            high_conf_count = stats.get('high_confidence_count', 0)
            
            logger.info(f"📊 Current Statistics:")
            logger.info(f"   Total predictions: {stats.get('total_predictions', 0)}")
            logger.info(f"   High confidence (≥70%): {high_conf_count}")
            logger.info(f"   Minimum required: {self.min_samples}")
            
            # Check if we have enough new samples
            if high_conf_count >= self.min_samples:
                logger.info(f"\n✅ Sufficient data collected ({high_conf_count} ≥ {self.min_samples})")
                logger.info("🚀 Starting automatic retraining...")
                
                self.retraining_in_progress = True
                
                # Trigger retraining
                success = retrain_model(
                    original_data_path='water_potability.csv',
                    collected_data_path='collected_data.csv',
                    min_new_samples=self.min_samples,
                    output_model_path='water_potability_model_v2.pkl'
                )
                
                if success:
                    self.last_retrain_time = datetime.now()
                    logger.info(f"✅ Automatic retraining completed successfully!")
                    logger.info(f"⏰ Next scheduled check in {self.check_interval_hours} hours")
                    
                    # Archive the collected data after successful retraining
                    self._archive_collected_data()
                else:
                    logger.warning("⚠️  Retraining failed or was skipped")
                
                self.retraining_in_progress = False
                
            else:
                logger.info(f"\n⏳ Not enough data yet ({high_conf_count}/{self.min_samples})")
                logger.info(f"   Need {self.min_samples - high_conf_count} more high-confidence samples")
                logger.info(f"⏰ Next check in {self.check_interval_hours} hours")
            
            logger.info("="*60 + "\n")
            
        except Exception as e:
            logger.error(f"❌ Error during scheduled retraining check: {str(e)}")
            self.retraining_in_progress = False
    
    def _archive_collected_data(self):
        """Archive collected data after successful retraining"""
        try:
            import shutil
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            archive_path = f'collected_data_archive_{timestamp}.csv'
            
            shutil.copy('collected_data.csv', archive_path)
            logger.info(f"📦 Archived collected data to: {archive_path}")
            
            # Clear the collected data file (keep header)
            import pandas as pd
            df = pd.read_csv('collected_data.csv')
            df_empty = pd.DataFrame(columns=df.columns)
            df_empty.to_csv('collected_data.csv', index=False)
            logger.info("🧹 Cleared collected_data.csv for new data collection")
            
        except Exception as e:
            logger.error(f"⚠️  Failed to archive data: {str(e)}")
    
    def force_retrain_now(self):
        """Manually trigger retraining immediately (for API endpoint)"""
        logger.info("🔧 Manual retraining triggered...")
        self.check_and_retrain()
    
    def start(self):
        """Start the scheduler"""
        
        # Schedule 1: Periodic check (every X hours)
        self.scheduler.add_job(
            func=self.check_and_retrain,
            trigger=IntervalTrigger(hours=self.check_interval_hours),
            id='periodic_retrain_check',
            name='Periodic Retraining Check',
            replace_existing=True
        )
        
        # Schedule 2: Weekly auto-retrain (e.g., every Sunday at 2 AM)
        self.scheduler.add_job(
            func=self.check_and_retrain,
            trigger=CronTrigger(
                day_of_week=self.auto_retrain_day,
                hour=self.auto_retrain_hour,
                minute=0
            ),
            id='weekly_auto_retrain',
            name=f'Weekly Auto-Retrain ({self.auto_retrain_day.upper()} at {self.auto_retrain_hour}:00)',
            replace_existing=True
        )
        
        self.scheduler.start()
        
        logger.info("\n" + "="*60)
        logger.info("📅 Automatic Retraining Scheduler Started")
        logger.info("="*60)
        logger.info(f"✅ Periodic checks: Every {self.check_interval_hours} hours")
        logger.info(f"✅ Weekly auto-retrain: {self.auto_retrain_day.upper()} at {self.auto_retrain_hour}:00 UTC")
        logger.info(f"✅ Minimum samples required: {self.min_samples}")
        logger.info("="*60 + "\n")
    
    def stop(self):
        """Stop the scheduler"""
        self.scheduler.shutdown()
        logger.info("🛑 Scheduler stopped")
    
    def get_status(self):
        """Get current scheduler status"""
        jobs = self.scheduler.get_jobs()
        
        status = {
            "scheduler_running": self.scheduler.running,
            "retraining_in_progress": self.retraining_in_progress,
            "last_retrain_time": self.last_retrain_time.isoformat() if self.last_retrain_time else None,
            "min_samples_required": self.min_samples,
            "check_interval_hours": self.check_interval_hours,
            "scheduled_jobs": []
        }
        
        for job in jobs:
            next_run = job.next_run_time
            status["scheduled_jobs"].append({
                "id": job.id,
                "name": job.name,
                "next_run": next_run.isoformat() if next_run else None
            })
        
        return status