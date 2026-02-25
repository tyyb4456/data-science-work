from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, func
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from typing import List, Optional
from datetime import datetime, timedelta
import json

# Database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./coffee_sales.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False},
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# In-memory cache for dashboard data
cache = {
    "data": None,
    "timestamp": None,
    "ttl": 60  # Cache for 60 seconds
}

# Database Model
class CoffeeSale(Base):
    __tablename__ = "coffee_sales"

    id = Column(Integer, primary_key=True, index=True)
    hour_of_day = Column(Integer, nullable=False, index=True)
    cash_type = Column(String(50), nullable=False)
    money = Column(Float, nullable=False)
    coffee_name = Column(String(100), nullable=False, index=True)
    Time_of_Day = Column(String(20), nullable=False, index=True)
    Weekday = Column(String(10), nullable=False, index=True)
    Month_name = Column(String(10), nullable=False)
    Weekdaysort = Column(Integer, nullable=False)
    Monthsort = Column(Integer, nullable=False, index=True)
    Date = Column(String(20), nullable=False, index=True)
    Time = Column(String(20), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Coffee Sales API - Optimized")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models
class CoffeeEntryCreate(BaseModel):
    hour_of_day: int = Field(..., ge=0, le=23)
    cash_type: str
    money: float = Field(..., gt=0)
    coffee_name: str
    Time_of_Day: str
    Weekday: str
    Month_name: str
    Weekdaysort: int = Field(..., ge=1, le=7)
    Monthsort: int = Field(..., ge=1, le=12)
    Date: str
    Time: str

class CoffeeEntryResponse(CoffeeEntryCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def invalidate_cache():
    """Invalidate cache when new data is added"""
    cache["data"] = None
    cache["timestamp"] = None

def is_cache_valid():
    """Check if cache is still valid"""
    if cache["data"] is None or cache["timestamp"] is None:
        return False
    
    elapsed = (datetime.now() - cache["timestamp"]).total_seconds()
    return elapsed < cache["ttl"]

# Endpoints
@app.get("/")
async def root():
    return {
        "status": "online",
        "message": "Coffee Sales API - Optimized with Caching",
        "database": "SQLite",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/coffee-entry", response_model=CoffeeEntryResponse, status_code=201)
async def add_coffee_entry(entry: CoffeeEntryCreate, db: Session = Depends(get_db)):
    """Add a new coffee sale entry"""
    try:
        db_entry = CoffeeSale(**entry.model_dump())
        db.add(db_entry)
        db.commit()
        db.refresh(db_entry)
        
        # Invalidate cache
        invalidate_cache()
        
        return db_entry
    
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error saving entry: {str(e)}")

@app.get("/api/entries/all-optimized")
async def get_all_entries_optimized(db: Session = Depends(get_db)):
    """
    Get all entries - OPTIMIZED with caching and selective fields
    This endpoint returns only necessary fields for dashboard
    """
    try:
        # Check cache first
        if is_cache_valid():
            print("✅ Serving from cache")
            return {
                "entries": cache["data"],
                "count": len(cache["data"]),
                "cached": True,
                "cache_age": (datetime.now() - cache["timestamp"]).total_seconds()
            }
        
        print("⚡ Fetching from database...")
        
        # Fetch only necessary columns (not the whole object)
        entries = db.query(
            CoffeeSale.id,
            CoffeeSale.hour_of_day,
            CoffeeSale.cash_type,
            CoffeeSale.money,
            CoffeeSale.coffee_name,
            CoffeeSale.Time_of_Day,
            CoffeeSale.Weekday,
            CoffeeSale.Month_name,
            CoffeeSale.Weekdaysort,
            CoffeeSale.Monthsort,
            CoffeeSale.Date,
            CoffeeSale.Time
        ).order_by(CoffeeSale.Date, CoffeeSale.Time).all()
        
        # Convert to list of dicts for JSON serialization
        data = [
            {
                "id": e.id,
                "hour_of_day": e.hour_of_day,
                "cash_type": e.cash_type,
                "money": e.money,
                "coffee_name": e.coffee_name,
                "Time_of_Day": e.Time_of_Day,
                "Weekday": e.Weekday,
                "Month_name": e.Month_name,
                "Weekdaysort": e.Weekdaysort,
                "Monthsort": e.Monthsort,
                "Date": e.Date,
                "Time": e.Time
            }
            for e in entries
        ]
        
        # Update cache
        cache["data"] = data
        cache["timestamp"] = datetime.now()
        
        return {
            "entries": data,
            "count": len(data),
            "cached": False
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching entries: {str(e)}")

@app.get("/api/entries/all", response_model=List[CoffeeEntryResponse])
async def get_all_entries(db: Session = Depends(get_db)):
    """Get all entries - LEGACY endpoint (slower for large datasets)"""
    try:
        entries = db.query(CoffeeSale).order_by(CoffeeSale.Date, CoffeeSale.Time).all()
        return entries
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching all entries: {str(e)}")

@app.get("/api/entries/count")
async def get_entries_count(db: Session = Depends(get_db)):
    """Get total count - VERY FAST"""
    try:
        count = db.query(func.count(CoffeeSale.id)).scalar()
        return {"count": count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error counting entries: {str(e)}")

@app.get("/api/entries/recent")
async def get_recent_entries(limit: int = 10, db: Session = Depends(get_db)):
    """Get recent entries"""
    try:
        entries = db.query(CoffeeSale)\
            .order_by(CoffeeSale.created_at.desc())\
            .limit(limit)\
            .all()
        
        return {"entries": entries, "count": len(entries)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching entries: {str(e)}")

@app.get("/api/entries/paginated")
async def get_entries_paginated(
    page: int = 1,
    page_size: int = 100,
    db: Session = Depends(get_db)
):
    """Get entries with pagination"""
    try:
        offset = (page - 1) * page_size
        
        total = db.query(func.count(CoffeeSale.id)).scalar()
        
        entries = db.query(CoffeeSale)\
            .order_by(CoffeeSale.Date.desc(), CoffeeSale.Time.desc())\
            .offset(offset)\
            .limit(page_size)\
            .all()
        
        return {
            "entries": entries,
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching paginated entries: {str(e)}")

@app.get("/api/stats")
async def get_statistics(db: Session = Depends(get_db)):
    """Get basic statistics - OPTIMIZED with single query"""
    try:
        # Single aggregated query
        stats = db.query(
            func.count(CoffeeSale.id).label('total_count'),
            func.sum(CoffeeSale.money).label('total_revenue'),
            func.avg(CoffeeSale.money).label('avg_transaction')
        ).first()
        
        # Most popular coffee - separate query
        top_coffee = db.query(
            CoffeeSale.coffee_name,
            func.count(CoffeeSale.id).label('count')
        ).group_by(CoffeeSale.coffee_name)\
         .order_by(func.count(CoffeeSale.id).desc())\
         .first()
        
        return {
            "total_transactions": stats.total_count or 0,
            "total_revenue": float(stats.total_revenue or 0),
            "average_transaction": float(stats.avg_transaction or 0),
            "top_coffee": top_coffee[0] if top_coffee else "N/A",
            "top_coffee_count": top_coffee[1] if top_coffee else 0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error calculating statistics: {str(e)}")

@app.delete("/api/entries/{entry_id}")
async def delete_entry(entry_id: int, db: Session = Depends(get_db)):
    """Delete a specific entry"""
    try:
        entry = db.query(CoffeeSale).filter(CoffeeSale.id == entry_id).first()
        
        if not entry:
            raise HTTPException(status_code=404, detail="Entry not found")
        
        db.delete(entry)
        db.commit()
        
        invalidate_cache()
        
        return {"status": "success", "message": f"Entry {entry_id} deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error deleting entry: {str(e)}")

@app.delete("/api/entries/clear")
async def clear_all_entries(db: Session = Depends(get_db)):
    """Clear all entries"""
    try:
        count = db.query(CoffeeSale).delete()
        db.commit()
        
        invalidate_cache()
        
        return {"status": "success", "message": f"All entries cleared. {count} records deleted."}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error clearing entries: {str(e)}")

@app.post("/api/cache/clear")
async def clear_cache():
    """Manually clear cache"""
    invalidate_cache()
    return {"status": "success", "message": "Cache cleared"}

@app.get("/api/cache/status")
async def cache_status():
    """Check cache status"""
    return {
        "cached": cache["data"] is not None,
        "entry_count": len(cache["data"]) if cache["data"] else 0,
        "timestamp": cache["timestamp"].isoformat() if cache["timestamp"] else None,
        "age_seconds": (datetime.now() - cache["timestamp"]).total_seconds() if cache["timestamp"] else None,
        "is_valid": is_cache_valid()
    }