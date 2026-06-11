from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os

from backend.database import engine, SessionLocal
from backend.models.models import Base
from backend.routers.campaigns import router as campaigns_router
from backend.services.seed_service import seed_demo_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_demo_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="MediaBuying AI System",
    description="AI system for media buying and affiliate marketing management",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(campaigns_router)

# Serve React build
dist_dir = os.path.join(os.path.dirname(__file__), "frontend", "dist")
assets_dir = os.path.join(dist_dir, "assets")
if os.path.isdir(assets_dir):
    app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")


@app.get("/health")
def health():
    return {"status": "ok", "service": "MediaBuying AI"}


@app.get("/", response_class=FileResponse)
def serve_frontend():
    return os.path.join(dist_dir, "index.html")


@app.get("/{full_path:path}", response_class=FileResponse)
def spa_fallback(full_path: str):
    return os.path.join(dist_dir, "index.html")
