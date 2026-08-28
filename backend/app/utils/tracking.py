import random
import string
from datetime import datetime
from sqlalchemy.orm import Session

def generate_unique_tracking_id(
    db: Session,
    union_name: str,
    service_title: str,
    format_pattern: str = "PB-{union_prefix}-{service_prefix}-{date}-{random_suffix}"
) -> str:
    """
    Generates a configurable, collision-safe unique tracking ID.
    The collision safety is ensured by checking uniqueness against the database and retrying if necessary.
    """
    # Import model locally to avoid circular dependency
    from app.models.application import ServiceApplication

    # Clean and uppercase prefix letters
    union_prefix = "".join([c for c in union_name if c.isalnum()]).upper()[:3]
    service_prefix = "".join([c for c in service_title if c.isalnum()]).upper()[:3]
    
    # Defaults in case prefixes are too short or empty
    if not union_prefix:
        union_prefix = "UNN"
    if not service_prefix:
        service_prefix = "SRV"

    now = datetime.now()
    date_str = now.strftime("%Y%m%d")

    max_attempts = 10
    for _ in range(max_attempts):
        # Generate 6 character alphanumeric suffix
        random_suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
        
        tracking_id = format_pattern.format(
            union_prefix=union_prefix,
            service_prefix=service_prefix,
            date=date_str,
            random_suffix=random_suffix,
            year=now.strftime("%Y"),
            month=now.strftime("%m"),
            day=now.strftime("%d")
        )

        # Collision safety validation check
        exists = db.query(ServiceApplication).filter(ServiceApplication.tracking_id == tracking_id).first()
        if not exists:
            return tracking_id
            
    # Final fallback if all attempts collide (highly unlikely)
    random_suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=10))
    return f"PB-{union_prefix}-{service_prefix}-{date_str}-{random_suffix}"
