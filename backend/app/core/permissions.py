class Role:
    CITIZEN = "Citizen"
    SUPER_ADMIN = "SuperAdmin"
    UNION_ADMIN = "UnionAdmin"
    SERVICE_OFFICER = "ServiceOfficer"
    AGRI_OFFICER = "AgricultureOfficer"
    MODERATOR = "Moderator"
    CONTENT_MANAGER = "ContentManager"


class Permission:
    # System Operations
    REGISTER_UNION = "system:register_union"
    CREATE_UNION_ADMIN = "system:create_union_admin"
    VIEW_SYSTEM_SETTINGS = "system:view_settings"
    
    # User & Staff Management
    MANAGE_LOCAL_STAFF = "user:manage_staff"
    BLOCK_CITIZEN = "user:block_citizen"
    
    # Civic Services & Forms
    CREATE_FORM_SCHEMA = "service:create_schema"
    APPLY_FOR_SERVICE = "service:apply"
    REVIEW_APPLICATIONS = "service:review"
    RECOMMEND_STATUS = "service:recommend_status"
    APPROVE_CERTIFICATE = "service:approve_certificate"
    
    # Payments
    SUBMIT_PAYMENT_TXID = "payment:submit_txid"
    VERIFY_PAYMENT = "payment:verify"
    
    # Shomaj Community
    POST_SHOMAJ = "shomaj:post"
    MODERATE_SHOMAJ = "shomaj:moderate"
    
    # Complaints
    FILE_COMPLAINT = "complaint:file"
    CLASSIFY_COMPLAINT = "complaint:classify"
    
    # Agriculture
    BOOK_APPOINTMENT = "agri:book_appointment"
    MANAGE_SLOTS = "agri:manage_slots"
    PUBLISH_ADVISORY = "agri:publish_advisory"
    
    # Public Content & Directories
    MANAGE_DIRECTORIES = "content:manage_directories"
    MANAGE_ANNOUNCEMENTS = "content:manage_announcements"
    MANAGE_SURVEYS = "content:manage_surveys"
    VOTE_POLLS = "content:vote_polls"
    
    # Development Projects
    UPDATE_PROJECTS = "project:update"
    
    # Audit Logs
    READ_GLOBAL_AUDIT = "audit:read_global"
    READ_UNION_AUDIT = "audit:read_union"


# Approved functional permission matrix mapping roles to their permitted actions
ROLE_PERMISSIONS = {
    Role.SUPER_ADMIN: {
        Permission.REGISTER_UNION,
        Permission.CREATE_UNION_ADMIN,
        Permission.VIEW_SYSTEM_SETTINGS,
        Permission.MANAGE_LOCAL_STAFF,
        Permission.BLOCK_CITIZEN,
        Permission.CREATE_FORM_SCHEMA,
        Permission.REVIEW_APPLICATIONS,
        Permission.RECOMMEND_STATUS,
        Permission.APPROVE_CERTIFICATE,
        Permission.VERIFY_PAYMENT,
        Permission.POST_SHOMAJ,
        Permission.MODERATE_SHOMAJ,
        Permission.CLASSIFY_COMPLAINT,
        Permission.MANAGE_DIRECTORIES,
        Permission.MANAGE_ANNOUNCEMENTS,
        Permission.MANAGE_SURVEYS,
        Permission.UPDATE_PROJECTS,
        Permission.READ_GLOBAL_AUDIT,
        Permission.READ_UNION_AUDIT,
    },
    Role.UNION_ADMIN: {
        Permission.MANAGE_LOCAL_STAFF,
        Permission.BLOCK_CITIZEN,
        Permission.CREATE_FORM_SCHEMA,
        Permission.REVIEW_APPLICATIONS,
        Permission.RECOMMEND_STATUS,
        Permission.APPROVE_CERTIFICATE,
        Permission.VERIFY_PAYMENT,
        Permission.POST_SHOMAJ,
        Permission.MODERATE_SHOMAJ,
        Permission.CLASSIFY_COMPLAINT,
        Permission.MANAGE_SLOTS,
        Permission.PUBLISH_ADVISORY,
        Permission.MANAGE_DIRECTORIES,
        Permission.MANAGE_ANNOUNCEMENTS,
        Permission.MANAGE_SURVEYS,
        Permission.UPDATE_PROJECTS,
        Permission.READ_UNION_AUDIT,
    },
    Role.CITIZEN: {
        Permission.APPLY_FOR_SERVICE,
        Permission.SUBMIT_PAYMENT_TXID,
        Permission.POST_SHOMAJ,
        Permission.FILE_COMPLAINT,
        Permission.BOOK_APPOINTMENT,
        Permission.VOTE_POLLS,
    },
    Role.SERVICE_OFFICER: {
        Permission.REVIEW_APPLICATIONS,
        Permission.RECOMMEND_STATUS,
    },
    Role.AGRI_OFFICER: {
        Permission.MANAGE_SLOTS,
        Permission.PUBLISH_ADVISORY,
    },
    Role.MODERATOR: {
        Permission.MODERATE_SHOMAJ,
        Permission.CLASSIFY_COMPLAINT,
    },
    Role.CONTENT_MANAGER: {
        Permission.MANAGE_DIRECTORIES,
        Permission.MANAGE_ANNOUNCEMENTS,
        Permission.MANAGE_SURVEYS,
        Permission.UPDATE_PROJECTS,
    }
}
