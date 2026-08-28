import logging
import sys
from app.core.config import settings

# Setup standard formatting
LOG_FORMAT = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"


def setup_logging():
    """
    Configures the root logging settings to write standardized logs to stdout.
    """
    logging.basicConfig(
        level=logging.INFO,
        format=LOG_FORMAT,
        handlers=[
            logging.StreamHandler(sys.stdout)
        ]
    )

    # Silence verbose third-party loggers if needed
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)

    logger = logging.getLogger(settings.PROJECT_NAME)
    logger.info("Application logging successfully initialized.")
    return logger


# Instantiate logger
logger = logging.getLogger(settings.PROJECT_NAME)
