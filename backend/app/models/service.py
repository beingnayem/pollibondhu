import uuid
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Numeric, Integer, Text, func, CheckConstraint, JSON
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.db.session import Base


class ServiceForm(Base):
    __tablename__ = "service_forms"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title_en = Column(String(150), nullable=False)
    title_bn = Column(String(150), nullable=False)
    fee_amount = Column(Numeric(10, 2), default=0.00, nullable=False)
    processing_time = Column(String(100), nullable=True)  # e.g., "3 working days", "7 days"
    schema_definition = Column(JSON().with_variant(JSONB, "postgresql"), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    certificate_template = Column(JSON().with_variant(JSONB, "postgresql"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Constraints
    __table_args__ = (
        CheckConstraint("fee_amount >= 0", name="check_service_form_fee"),
    )
    fields = relationship("ServiceField", back_populates="form", cascade="all, delete-orphan", order_by="ServiceField.order")
    document_requirements = relationship("ServiceDocumentRequirement", back_populates="form", cascade="all, delete-orphan")
    workflow_steps = relationship("ServiceWorkflowStep", back_populates="form", cascade="all, delete-orphan", order_by="ServiceWorkflowStep.step_number")


class ServiceField(Base):
    __tablename__ = "service_fields"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    form_id = Column(UUID(as_uuid=True), ForeignKey("service_forms.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    label_en = Column(String(150), nullable=False)
    label_bn = Column(String(150), nullable=False)
    field_type = Column(String(30), nullable=False)
    is_required = Column(Boolean, default=False, nullable=False)
    options = Column(JSON().with_variant(JSONB, "postgresql"), nullable=True)  # List of strings for select/radio/checkbox
    placeholder_en = Column(String(150), nullable=True)
    placeholder_bn = Column(String(150), nullable=True)
    order = Column(Integer, nullable=False, default=0)

    # Constraints
    __table_args__ = (
        CheckConstraint(
            "field_type IN ('text', 'textarea', 'number', 'date', 'select', 'radio', 'checkbox', 'file', 'phone', 'NID')",
            name="check_service_field_type"
        ),
    )

    # Relationships
    form = relationship("ServiceForm", back_populates="fields")


class ServiceDocumentRequirement(Base):
    __tablename__ = "service_document_requirements"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    form_id = Column(UUID(as_uuid=True), ForeignKey("service_forms.id", ondelete="CASCADE"), nullable=False)
    name_en = Column(String(150), nullable=False)
    name_bn = Column(String(150), nullable=False)
    is_mandatory = Column(Boolean, default=True, nullable=False)
    description_en = Column(Text, nullable=True)
    description_bn = Column(Text, nullable=True)

    # Relationships
    form = relationship("ServiceForm", back_populates="document_requirements")


class ServiceWorkflowStep(Base):
    __tablename__ = "service_workflow_steps"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    form_id = Column(UUID(as_uuid=True), ForeignKey("service_forms.id", ondelete="CASCADE"), nullable=False)
    step_number = Column(Integer, nullable=False)
    name_en = Column(String(150), nullable=False)
    name_bn = Column(String(150), nullable=False)
    responsible_role = Column(String(50), nullable=False)
    description_en = Column(Text, nullable=True)
    description_bn = Column(Text, nullable=True)

    # Constraints
    __table_args__ = (
        CheckConstraint(
            "responsible_role IN ('SuperAdmin', 'UnionAdmin', 'ServiceOfficer', 'AgricultureOfficer', 'Moderator')",
            name="check_workflow_responsible_role"
        ),
    )

    # Relationships
    form = relationship("ServiceForm", back_populates="workflow_steps")
