from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from app.core.exceptions import (
    AppException,
    ObjectNotFoundError,
    ValidationError,
    PermissionDeniedError,
)
from app.core.logging import logger


def register_error_handlers(app: FastAPI):
    """
    Registers global exception hooks to convert all app and standard validation
    failures into a unified JSON schema format.
    """

    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException):
        # Determine status code based on subclass
        status_code = 500
        error_name = "ApplicationError"

        if isinstance(exc, ObjectNotFoundError):
            status_code = 404
            error_name = "Not Found"
        elif isinstance(exc, PermissionDeniedError):
            status_code = 403
            error_name = "Forbidden"
        elif isinstance(exc, ValidationError):
            status_code = 400
            error_name = "Bad Request"

        logger.warning(f"Application error caught: {error_name} ({exc.code}) - {exc.message}")

        return JSONResponse(
            status_code=status_code,
            content={
                "error": error_name,
                "detail": exc.message,
                "code": exc.code
            }
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        # Parse Pydantic validation errors into clean strings
        errors = exc.errors()
        error_details = []
        for error in errors:
            loc = " -> ".join(str(l) for l in error.get("loc", []))
            msg = error.get("msg", "invalid field")
            error_details.append(f"{loc}: {msg}")

        logger.warning(f"Request validation error caught: {', '.join(error_details)}")

        return JSONResponse(
            status_code=422,
            content={
                "error": "Unprocessable Entity",
                "detail": "; ".join(error_details),
                "code": "REQUEST_VALIDATION_FAILED"
            }
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        logger.error(f"Unhandled system error: {str(exc)}", exc_info=True)

        return JSONResponse(
            status_code=500,
            content={
                "error": "Internal Server Error",
                "detail": "An unexpected server error occurred. Please contact system support.",
                "code": "INTERNAL_SERVER_ERROR"
            }
        )
