class AppException(Exception):
    """Base application exception for PolliBondhu business rules."""
    def __init__(self, message: str, code: str = "INTERNAL_ERROR"):
        self.message = message
        self.code = code
        super().__init__(self.message)


class ObjectNotFoundError(AppException):
    """Raised when a requested resource is not found in the database."""
    def __init__(self, message: str = "Resource not found", code: str = "RESOURCE_NOT_FOUND"):
        super().__init__(message, code)


class ValidationError(AppException):
    """Raised when data validations fail business check rules."""
    def __init__(self, message: str = "Validation failed", code: str = "VALIDATION_FAILED"):
        super().__init__(message, code)


class PermissionDeniedError(AppException):
    """Raised when the user fails RBAC checks or dynamic context boundaries."""
    def __init__(self, message: str = "Permission denied", code: str = "PERMISSION_DENIED"):
        super().__init__(message, code)
