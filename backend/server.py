from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# YouTube API configuration
YOUTUBE_API_KEY = os.environ.get('YOUTUBE_API_KEY', '')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

class ChannelStats(BaseModel):
    channel_id: str
    channel_title: str
    channel_thumbnail: str
    subscriber_count: int
    view_count: int
    video_count: int
    hidden_subscriber_count: bool = False

class MilestoneRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    channel_id: str
    milestone: int
    subscriber_count: int
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

def get_youtube_service():
    """Create YouTube API service"""
    return build(
        "youtube",
        "v3",
        developerKey=YOUTUBE_API_KEY,
        cache_discovery=False
    )

@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.get("/youtube/channel-by-handle")
async def get_channel_by_handle(handle: str):
    """Get channel ID from handle (e.g., @lets_enterprise)"""
    if not YOUTUBE_API_KEY:
        raise HTTPException(status_code=500, detail="YouTube API key not configured")
    
    try:
        youtube = get_youtube_service()
        # Remove @ if present
        clean_handle = handle.replace('@', '')
        
        # Search for channel by handle
        request = youtube.search().list(
            part="snippet",
            q=clean_handle,
            type="channel",
            maxResults=5
        )
        response = request.execute()
        
        if not response.get("items"):
            raise HTTPException(status_code=404, detail="Channel not found")
        
        # Find exact match or return first result
        for item in response["items"]:
            channel_id = item["id"]["channelId"]
            # Get full channel details
            channel_request = youtube.channels().list(
                part="snippet",
                id=channel_id
            )
            channel_response = channel_request.execute()
            
            if channel_response.get("items"):
                snippet = channel_response["items"][0]["snippet"]
                custom_url = snippet.get("customUrl", "").lower()
                
                # Check if handle matches
                if clean_handle.lower() in custom_url or custom_url.replace("@", "") == clean_handle.lower():
                    return {
                        "channel_id": channel_id,
                        "channel_title": snippet["title"],
                        "channel_thumbnail": snippet["thumbnails"]["high"]["url"] if "high" in snippet["thumbnails"] else snippet["thumbnails"]["default"]["url"],
                        "custom_url": custom_url
                    }
        
        # Return first result if no exact match
        first_item = response["items"][0]
        return {
            "channel_id": first_item["id"]["channelId"],
            "channel_title": first_item["snippet"]["title"],
            "channel_thumbnail": first_item["snippet"]["thumbnails"]["high"]["url"] if "high" in first_item["snippet"]["thumbnails"] else first_item["snippet"]["thumbnails"]["default"]["url"],
            "custom_url": ""
        }
        
    except HttpError as e:
        if "quotaExceeded" in str(e):
            raise HTTPException(status_code=429, detail="YouTube API quota exceeded")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get("/youtube/stats/{channel_id}", response_model=ChannelStats)
async def get_channel_stats(channel_id: str):
    """Get channel statistics by channel ID"""
    if not YOUTUBE_API_KEY:
        raise HTTPException(status_code=500, detail="YouTube API key not configured")
    
    try:
        youtube = get_youtube_service()
        
        request = youtube.channels().list(
            part="statistics,snippet",
            id=channel_id
        )
        response = request.execute()
        
        if not response.get("items"):
            raise HTTPException(status_code=404, detail="Channel not found")
        
        item = response["items"][0]
        stats = item["statistics"]
        snippet = item["snippet"]
        
        return ChannelStats(
            channel_id=channel_id,
            channel_title=snippet.get("title", "Unknown"),
            channel_thumbnail=snippet["thumbnails"]["high"]["url"] if "high" in snippet["thumbnails"] else snippet["thumbnails"]["default"]["url"],
            subscriber_count=int(stats.get("subscriberCount", 0)),
            view_count=int(stats.get("viewCount", 0)),
            video_count=int(stats.get("videoCount", 0)),
            hidden_subscriber_count=stats.get("hiddenSubscriberCount", False)
        )
        
    except HttpError as e:
        if "quotaExceeded" in str(e):
            raise HTTPException(status_code=429, detail="YouTube API quota exceeded")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/youtube/milestone")
async def record_milestone(channel_id: str, milestone: int, subscriber_count: int):
    """Record a milestone achievement"""
    milestone_record = MilestoneRecord(
        channel_id=channel_id,
        milestone=milestone,
        subscriber_count=subscriber_count
    )
    
    doc = milestone_record.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    await db.milestones.insert_one(doc)
    return {"message": "Milestone recorded", "milestone": milestone}

@api_router.get("/youtube/milestones/{channel_id}")
async def get_milestones(channel_id: str):
    """Get all milestones for a channel"""
    milestones = await db.milestones.find(
        {"channel_id": channel_id}, 
        {"_id": 0}
    ).sort("milestone", -1).to_list(100)
    return {"milestones": milestones}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
