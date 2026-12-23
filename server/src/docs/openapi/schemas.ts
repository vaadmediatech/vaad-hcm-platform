/**
 * Shared component schemas: the response envelope, errors, and the main records.
 * Prisma `Decimal` columns (leave days, money) come back as strings in JSON.
 */
import { arr, bool, date, dateTime, enumOf, int, nullable, num, obj, str, uuid, ref, type Schema } from "./builder.ts";

export const ROLES = ["admin", "hr", "manager", "employee"] as const;
export const EMPLOYEE_STATUSES = ["active", "inactive", "unconfirmed", "resigned", "dismissed", "terminated"] as const;
export const EMPLOYMENT_TYPES = ["full-time", "part-time", "contract", "intern"] as const;
export const GENDERS = ["female", "male", "prefer_not_to_say"] as const;
export const LEAVE_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;
export const DOCUMENT_STATUSES = ["pending", "approved", "rejected"] as const;
export const DOCUMENT_CATEGORIES = ["identity", "contract", "compliance", "certificate", "employment", "onboarding", "other"] as const;
export const NOTIFICATION_TYPES = ["LEAVE", "DOCUMENT", "ATTENDANCE", "PAYSLIP", "DEPARTMENT", "EMPLOYEE", "SYSTEM", "ONBOARDING", "SECURITY"] as const;
export const PAYROLL_STATUSES = ["DRAFT", "CALCULATED", "REVIEWED", "APPROVED", "PROCESSED", "CANCELLED"] as const;
export const MATERIAL_TYPES = ["DOCUMENT", "VIDEO", "SLIDES", "LINK", "PAGE"] as const;
export const MATERIAL_SECTIONS = ["COMPANY", "POLICIES", "ROLE_TRAINING", "OTHER"] as const;

const decimal = (description: string) => str({ description: `${description} (decimal, sent as a string)`, example: "5.0" });

export const schemas: Record<string, Schema> = {
  Error: obj(
    {
      success: bool({ example: false }),
      status: int({ example: 400 }),
      code: str({ example: "VALIDATION_ERROR" }),
      message: str({ example: "Validation failed" }),
      detail: nullable({ description: "Extra information, e.g. field errors for a validation failure." }),
    },
    ["success", "status", "code", "message"]
  ),

  Pagination: obj({
    page: int({ example: 1 }),
    limit: int({ example: 10 }),
    total: int({ example: 42 }),
    totalPages: int({ example: 5 }),
    hasNextPage: bool(),
    hasPreviousPage: bool(),
  }),

  UserSummary: obj({
    id: uuid(),
    email: str({ format: "email" }),
    role: enumOf(ROLES),
    first_name: str(),
    last_name: str(),
    avatar_url: nullable(str({ description: "Signed URL, valid for a limited time." })),
  }),

  EmployeeSummary: obj({
    id: uuid(),
    employee_code: nullable(str({ example: "VAAD-0042" })),
    first_name: str(),
    last_name: str(),
    email: str({ format: "email" }),
    job_title: nullable(str()),
    role: enumOf(ROLES),
    status: enumOf(EMPLOYEE_STATUSES),
    employment_type: enumOf(EMPLOYMENT_TYPES),
    avatar_url: nullable(str()),
  }),

  Employee: {
    allOf: [
      ref("EmployeeSummary"),
      obj({
        middle_name: nullable(str()),
        phone: nullable(str()),
        alternate_phone: nullable(str()),
        work_email: nullable(str()),
        gender: nullable(enumOf(GENDERS)),
        date_of_birth: nullable(date()),
        nationality: nullable(str()),
        residential_address: nullable(str()),
        city: nullable(str()),
        state_of_residence: nullable(str()),
        job_description: nullable(str()),
        manager_id: nullable(uuid()),
        hire_date: nullable(date()),
        probation_end_date: nullable(date()),
        contract_end_date: nullable(date({ description: "Last working day for contract and intern staff." })),
        date_exited: nullable(date()),
        owns_personal_computer: bool(),
        emergency_contact_name: nullable(str()),
        emergency_contact_relationship: nullable(str()),
        emergency_contact_number: nullable(str()),
        next_of_kin_name: nullable(str()),
        next_of_kin_relationship: nullable(str()),
        next_of_kin_phone: nullable(str()),
        next_of_kin_email: nullable(str()),
        next_of_kin_address: nullable(str()),
        paye_id: nullable(str()),
        bank_name: nullable(str()),
        account_number: nullable(str()),
        account_name: nullable(str()),
        created_at: dateTime(),
        updated_at: dateTime(),
      }),
    ],
  },

  Department: obj({
    id: uuid(),
    name: str(),
    description: nullable(str()),
    status: enumOf(["active", "inactive"]),
    manager_id: nullable(uuid()),
    reports_to: nullable(str()),
    role_purpose: nullable(str()),
    core_responsibilities: arr(str()),
    key_outputs: arr(str()),
    kpis: arr(str()),
    decision_authority: nullable(str()),
    backup_continuity: nullable(str()),
    created_at: dateTime(),
    updated_at: dateTime(),
  }),

  LeaveType: obj({
    id: uuid(),
    name: str({ example: "Annual leave" }),
    default_days_per_year: nullable(int({ example: 21 })),
    is_paid: bool(),
    requires_document: bool({ description: "Booked by HR; employees can't request it online yet." }),
    carries_over: bool(),
    max_carryover_days: nullable(int()),
    requires_balance: bool(),
    eligible_genders: arr(enumOf(["female", "male"]), { description: "Empty = everyone." }),
    eligible_employment_types: arr(enumOf(EMPLOYMENT_TYPES), { description: "Empty = every type." }),
    min_service_months: int(),
    eligible: bool({ description: "Whether the caller qualifies today (list endpoint)." }),
    eligible_count: int({ description: "Admin/HR, list endpoint: current employees who qualify today." }),
    created_at: dateTime(),
  }),

  LeaveBalance: obj({
    id: uuid(),
    employee_id: uuid(),
    leave_type_id: uuid(),
    year: int({ example: 2027 }),
    entitled_days: decimal("Allowance for the year, including carry-over"),
    used_days: decimal("Days already taken"),
    pending_days: decimal("Days reserved by pending or approved-but-not-yet-taken requests"),
    leaveType: ref("LeaveType"),
  }),

  LeaveRequest: obj({
    id: uuid(),
    employee_id: uuid(),
    leave_type_id: uuid(),
    start_date: date(),
    end_date: date(),
    total_days: decimal("Working days (Mon–Fri) in the range"),
    reason: nullable(str()),
    status: enumOf(LEAVE_STATUSES),
    approved_by: nullable(uuid()),
    approved_at: nullable(dateTime()),
    rejection_reason: nullable(str()),
    created_at: dateTime(),
    employee: obj({
      id: uuid(),
      first_name: str(),
      last_name: str(),
      job_title: nullable(str()),
      avatar_url: nullable(str()),
    }),
    leaveType: obj({ id: uuid(), name: str(), is_paid: bool() }),
  }),

  DocumentType: obj({
    id: uuid(),
    name: str(),
    category: enumOf(DOCUMENT_CATEGORIES),
    description: nullable(str()),
    isRequired: bool(),
    hasExpiry: bool(),
    allowedExtensions: arr(str({ example: "pdf" })),
    maxSizeMb: int({ example: 5 }),
    isActive: bool(),
    documentCount: int({ description: "Uploads of this type. Admin/HR only." }),
    createdAt: dateTime(),
    updatedAt: dateTime(),
  }),

  EmployeeDocument: obj({
    id: uuid(),
    employeeId: uuid(),
    fileName: str(),
    fileSizeMb: nullable(num({ example: 0.42 })),
    status: enumOf(DOCUMENT_STATUSES),
    notes: nullable(str({ description: "The uploader's note, or the rejection reason once rejected." })),
    expiryDate: nullable(date()),
    expiry_status: enumOf(["none", "valid", "expiring", "expired"], { description: "expiring = within 30 days (Lagos time)." }),
    is_current: bool({ description: "The newest non-rejected upload of this type for this person." }),
    uploadedAt: dateTime(),
    verifiedAt: nullable(dateTime()),
    verified_by_name: nullable(str()),
    uploaded_by_name: nullable(str()),
    uploaded_by_self: bool(),
    documentType: obj({ id: uuid(), name: str(), category: enumOf(DOCUMENT_CATEGORIES), hasExpiry: bool(), isRequired: bool() }),
    employee: obj({
      id: uuid(),
      first_name: str(),
      last_name: str(),
      email: str(),
      job_title: nullable(str()),
      avatar_url: nullable(str({ description: "Signed URL." })),
    }),
  }),

  DocumentDetails: {
    allOf: [
      ref("EmployeeDocument"),
      obj({
        previewUrl: str({ format: "uri", description: "Signed inline URL, valid 15 minutes." }),
        mimeType: str({ example: "application/pdf" }),
        history: arr(ref("EmployeeDocument"), { description: "Other uploads of the same type for this person (up to 10)." }),
      }),
    ],
  },

  DocumentChecklist: obj({
    items: arr(
      obj({
        documentType: obj({ id: uuid(), name: str(), category: enumOf(DOCUMENT_CATEGORIES), hasExpiry: bool(), allowedExtensions: arr(str()), maxSizeMb: int() }),
        state: enumOf(["missing", "pending", "rejected", "approved", "expiring", "expired"]),
        document: nullable(
          obj({ id: uuid(), status: enumOf(DOCUMENT_STATUSES), expiryDate: nullable(date()), uploadedAt: dateTime(), notes: nullable(str()) })
        ),
      })
    ),
    required: int({ description: "Active required document types." }),
    complete: int({ description: "Required types with a valid approved document." }),
    needsAction: int({ description: "Missing, rejected or expired items." }),
  }),

  Notification: obj({
    id: str(),
    user_id: uuid(),
    title: str(),
    message: str(),
    type: enumOf(NOTIFICATION_TYPES),
    link: nullable(str({ description: "In-app path to open, e.g. /leave?tab=requests", example: "/leave?tab=requests" })),
    is_read: bool(),
    created_at: dateTime(),
    read_at: nullable(dateTime()),
  }),

  NotificationPreference: obj({
    type: enumOf(NOTIFICATION_TYPES),
    inApp: bool(),
    email: bool(),
  }),

  OnboardingMaterial: obj({
    id: str(),
    title: str(),
    description: nullable(str()),
    type: enumOf(MATERIAL_TYPES),
    section: enumOf(MATERIAL_SECTIONS),
    url: nullable(str({ description: "External link (Google Doc, Slides, video)." })),
    body: nullable(str({ description: "Text page written in the app." })),
    fileUrl: nullable(str({ description: "Signed URL for an uploaded file." })),
    isRequired: bool(),
    requiresAcknowledgement: bool(),
    estimatedMinutes: nullable(int()),
    sortOrder: int(),
    isActive: bool(),
    createdAt: dateTime(),
    updatedAt: dateTime(),
  }),

  AdditionalEarning: obj(
    {
      name: str({ example: "Housing allowance" }),
      calculationType: enumOf(["FIXED", "PERCENTAGE"]),
      amount: num({ description: "Required for FIXED; omit for PERCENTAGE (the server calculates it)." }),
      percentage: nullable(num({ minimum: 0, maximum: 100, description: "Required for PERCENTAGE." })),
      calculationBaseType: nullable(
        enumOf([
          "BASIC_SALARY",
          "GROSS_SALARY",
          "HOUSING_ALLOWANCE",
          "TRANSPORT_ALLOWANCE",
          "MEDICAL_ALLOWANCE",
          "MEAL_ALLOWANCE",
          "WARDROBE_ALLOWANCE",
          "CUSTOM_AMOUNT",
        ])
      ),
      calculationBase: nullable(num({ description: "Only for calculationBaseType CUSTOM_AMOUNT." })),
      frequency: enumOf(["MONTHLY", "ANNUAL", "ONE_TIME"]),
    },
    ["name", "calculationType", "frequency"]
  ),

  MonthlyPayroll: obj({
    id: uuid(),
    month: int({ minimum: 1, maximum: 12 }),
    year: int(),
    periodStart: dateTime(),
    periodEnd: dateTime(),
    status: enumOf(PAYROLL_STATUSES),
    totalEmployees: int(),
    totalGross: decimal("Total gross"),
    totalEarnings: decimal("Total earnings"),
    totalPaye: decimal("Total PAYE"),
    totalDeductions: decimal("Total deductions"),
    totalNetPay: decimal("Total net pay"),
    preparedAt: nullable(dateTime()),
    reviewedAt: nullable(dateTime()),
    approvedAt: nullable(dateTime()),
    processedAt: nullable(dateTime()),
  }),

  Payslip: obj({
    id: uuid(),
    payrollEmployeeId: uuid(),
    status: enumOf(["PENDING", "GENERATED", "FAILED"]),
    fileName: nullable(str()),
    generatedAt: nullable(dateTime()),
    failureReason: nullable(str()),
  }),

  Session: obj({
    id: uuid(),
    browser: str({ example: "Chrome" }),
    os: str({ example: "Windows" }),
    mobile: bool(),
    ipAddress: nullable(str()),
    remember: bool({ description: "Signed in with \"keep me signed in\" (30 days)." }),
    createdAt: dateTime(),
    lastSeenAt: dateTime(),
    expiresAt: dateTime(),
    current: bool({ description: "True for the session making this request." }),
  }),
};
