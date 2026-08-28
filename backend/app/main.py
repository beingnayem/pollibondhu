from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.api.api import api_router
from app.core.logging import setup_logging
from app.core.errors import register_error_handlers
import os

# Initialize logging configuration
setup_logging()

# Ensure static directories exist for uploads
os.makedirs("static", exist_ok=True)

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
)

# Register dynamic exception handlers
register_error_handlers(app)

# Set all CORS enabled origins
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Include aggregate router
app.include_router(api_router, prefix=settings.API_V1_STR)

# Mount static files server
app.mount("/api/static", StaticFiles(directory="static"), name="static")


@app.get("/")
def read_root():
    return {
        "message": f"Welcome to the {settings.PROJECT_NAME} API. Please head to {settings.API_V1_STR}/health for health checks or docs for API reference."
    }
