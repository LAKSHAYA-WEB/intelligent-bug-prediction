from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from .database import create_database, engine, Base
from . import models

from .routers import (
    auth,
    projects,
    github,
    metrics,
    bugs,
    ml,
    impact,
    testing,
    dashboard,
    reports
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure database exists & tables are created
    try:
        create_database()
        Base.metadata.create_all(bind=engine)
        print(">> Database and tables verified successfully.")
    except Exception as e:
        print(f"Warning during database auto-init: {e}")
    yield
    print(">> Shutting down PredictiveBug API.")

app = FastAPI(
    title="PredictiveBug API",
    description="Intelligent Bug Prediction and Risk-Based Testing System",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all modular routers under /api
app.include_router(auth.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(github.router, prefix="/api")
app.include_router(metrics.router, prefix="/api")
app.include_router(bugs.router, prefix="/api")
app.include_router(ml.router, prefix="/api")
app.include_router(impact.router, prefix="/api")
app.include_router(testing.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(reports.router, prefix="/api")

@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "service": "PredictiveBug Intelligent Bug Prediction System",
        "version": "1.0.0"
    }

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal Server Error: {str(exc)}"}
    )
