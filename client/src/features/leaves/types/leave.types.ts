export interface LeaveStats {
  totalRequests: number;
  pendingRequests: number;
  approvedLeaves: number;
  rejectedLeaves: number;
  cancelledRequests: number;
  currentlyOnLeave: number;
  /** Approved leave starting within the next 30 days. */
  upcomingLeaves: number;
  /** Approved working days taken so far this calendar year. */
  daysTakenThisYear: number;
}

export interface LeaveStatsResponse {
  success: boolean;
  message: string;
  data: LeaveStats;
}

export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";


export interface LeaveEmployee {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
}

export interface LeaveTypeSummary {
  id: string;
  name: string;
}

export interface LeaveRequestSummary {
  id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  status: LeaveStatus;
  created_at: string;
  /** Only on /on-leave: true when the leave is happening today. */
  is_current?: boolean;
  employee: LeaveEmployee & { job_title?: string | null };
  leaveType: LeaveTypeSummary;
}

export interface RecentLeaveRequestsResponse {
  success: boolean;
  message: string;
  data: LeaveRequestSummary[];
}

export interface LeaveRequestEmployee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  avatar_url: string | null;
  job_title?: string | null;
  /** Present on the single-request endpoint. */
  departments?: { id: string; name: string }[];
}

export interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string | null;
  status: LeaveStatus;
  approved_at: string | null;
  created_at: string;
  rejection_reason?: string | null;
  employee: LeaveRequestEmployee;
  leaveType: LeaveTypeSummary;
}

export interface LeaveRequestCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
}

export interface LeaveRequestResponse {
  success: boolean;
  message: string;
  data: LeaveRequest[];
  counts: LeaveRequestCounts;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface LeaveRequestFilters {
  search?: string;
  status?: string;
  leave_type_id?: string;
  employee_id?: string;
  page?: number;
  limit?: number;
}
export interface LeaveBalanceFilters {
  search?: string;
  departmentId?: string;
  leaveTypeId?: string;
  page?: number;
  limit?: number;
}

export interface LeaveBalanceEmployee {
  id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  departments: {
    department: {
      id: string;
      name: string;
    };
  }[];
}

export interface LeaveBalancePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface LeaveBalanceTypeRow {
  leave_type_id: string;
  name: string;
  entitled: number;
  used: number;
  pending: number;
  remaining: number;
}

export interface LeaveBalanceItem {
  employee: LeaveBalanceEmployee;
  total_used: number;
  total_entitled: number;
  total_pending: number;
  total_remaining: number;
  active_types_used: number;
  leave_types_used: string[];
  balances: LeaveBalanceTypeRow[];
}

export interface LeaveBalanceResponse {
  data: LeaveBalanceItem[];
  pagination: LeaveBalancePagination;
}

export interface EmployeeLeaveBalance {
  id: string;
  year: number;
  leaveType: {
    id: string;
    name: string;
    is_paid?: boolean;
    requires_document?: boolean;
  };
  allocated: number;
  used: number;
  pending: number;
  remaining: number;
  usage_percentage: number;
}

export interface EmployeeLeaveBalanceResponse {
  success: boolean;
  data: {
    employee: LeaveBalanceEmployee;
    balances: EmployeeLeaveBalance[];
  };
}

export interface LeaveType {
  id: string;
  name: string;
  default_days_per_year: number | null;
  requires_document: boolean;
  is_paid: boolean;
  carries_over: boolean;
  max_carryover_days: number;
  created_at: string;
  /** Who gets it. Empty lists mean everyone. */
  eligible_genders: EligibleGender[];
  eligible_employment_types: EmploymentTypeValue[];
  min_service_months: number;
  /** Whether the signed-in user qualifies today. */
  eligible: boolean;
  /** Admin/HR only: how many current employees qualify today. */
  eligible_count?: number;
}

export type EligibleGender = "female" | "male";
export type EmploymentTypeValue = "full-time" | "part-time" | "contract" | "intern";

export interface LeaveEligibility {
  eligible_genders: EligibleGender[];
  eligible_employment_types: EmploymentTypeValue[];
  min_service_months: number;
}

export interface LeaveTypesResponse {
  success: boolean;
  count: number;
  data: LeaveType[];
  /** Admin/HR only: people missing details that limited leave types depend on. */
  summary?: { active_employees: number; missing_gender: number; missing_hire_date: number };
}

export interface CreateLeaveTypePayload extends LeaveEligibility {
  name: string;
  default_days_per_year: number | null;
  requires_document: boolean;
  is_paid: boolean;
  carries_over: boolean;
  max_carryover_days: number;
}


export interface CreateLeaveTypeResponse {
  success: boolean;
  message: string;
  data: LeaveType;
}
export interface LeaveBalanceLeaveType {
  id: string;
  name: string;
}

export interface LeaveBalance {
  id: string;
  year: number;
  leaveType: LeaveBalanceLeaveType;
  allocated: number;
  used: number;
  pending: number;
  remaining: number;
  usage_percentage: number;
}

export interface SubmitLeaveRequestType {
  leave_type_id: string;
  start_date: string;
  end_date: string;
  reason?: string;
}

export interface SubmitLeaveRequestResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    employee_id: string;
    leave_type_id: string;
    start_date: string;
    end_date: string;
    total_days: number;
    reason?: string | null;
    document_url?: string | null;
    status: LeaveStatus;
    created_at: string;
    employee?: {
      id: string;
      first_name: string;
      last_name: string;
      email: string;
      avatar_url?: string | null;
    };
    leaveType?: {
      id: string;
      name: string;
    };
  };
}

export interface LeaveApiError {
  success: boolean;
  status: number;
  code: string;
  message: string;
  detail: string | null;
}

export interface LeaveRequestLeaveType {
  id: string;
  name: string;
  default_days_per_year: number | null;
  requires_document: boolean;
  is_paid: boolean;
  carries_over: boolean;
  max_carryover_days: number;
  created_at: string;
}

export interface LeaveRequestApprover {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface LeaveRequestDetails {
  id: string;
  employee_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  total_days: string;
  reason: string | null;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;

  approver: LeaveRequestApprover | null;
  employee: LeaveRequestEmployee;
  leaveType: LeaveRequestLeaveType;
}

export interface LeaveRequestDetailsResponse {
  success: boolean;
  message: string;
  data: LeaveRequestDetails;
}


export type LeaveRequestAction = "APPROVE" | "REJECT";

export type ApproveOrRejectLeaveRequestPayload =
  | {
    action: "APPROVE";
  }
  | {
    action: "REJECT";
    rejectionReason: string;
  };



export interface ApproveOrRejectLeaveRequestResponse {
  success: boolean;
  message: string;
  data?: {
    id: string;
    status: LeaveRequestAction;
    reason?: string;
  };
}

export interface ApiError {
  success: boolean;
  message: string;
}

export interface UpdateLeaveTypePayload extends Partial<LeaveEligibility> {
  id: string;
  name?: string;
  is_paid?: boolean;
  carries_over?: boolean;
  requires_document?: boolean;
  max_carryover_days?: number;
  default_days_per_year?: number;
}

export interface DeleteLeaveTypePayload {
  id: string;
}

export type UpdateLeaveTypeResponse = LeaveType;

export interface DeleteLeaveTypeResponse {
  id: string;
  name: string;
}

