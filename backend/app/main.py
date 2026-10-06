from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database import Base, engine
from app.routers import auth, projects, github

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="PredictiveBug API",
    version="1.0.0",
    description="Sprint 1 API for PredictiveBug"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(github.router, prefix="/api/github", tags=["GitHub"])

@app.get("/")
def root():
    return {"message": "PredictiveBug Sprint 1 API is running"}

@app.get("/api/health")
def health():
    return {"status": "ok", "sprint": 1}
