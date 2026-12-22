export type OnboardingMaterialType = "DOCUMENT" | "VIDEO" | "SLIDES" | "LINK" | "PAGE";
export type OnboardingSection = "COMPANY" | "POLICIES" | "ROLE_TRAINING" | "OTHER";
/** Where the content lives: an uploaded file, a link, or a page written in the app. */
export type MaterialSource = "FILE" | "LINK" | "PAGE";

export interface OnboardingMaterial {
  id: string;
  title: string;
  description: string | null;
  documentKey: string | null;
  url: string | null;
  body: string | null;
  /** Signed file URL or the link; null for pages (and for files when storage is unavailable). */
  documentUrl: string | null;
  source: MaterialSource;
  type: OnboardingMaterialType;
  section: OnboardingSection;
  isRequired: boolean;
  requiresAcknowledgement: boolean;
  estimatedMinutes: number | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string | null;
  data: T;
}

export type OnboardingMaterialsResponse = ApiEnvelope<OnboardingMaterial[]>;
export type OnboardingMaterialResponse = ApiEnvelope<OnboardingMaterial>;

export type ItemStatus = "not_started" | "opened" | "completed" | "signed";
export type OnboardingStatus = "IN_PROGRESS" | "COMPLETED";

export interface OnboardingPerson {
  id: string;
  first_name: string;
  last_name: string;
  job_title: string | null;
  status: string;
  avatar_url: string | null;
  departments: Array<{ id: string; name: string }>;
}

export interface ChecklistItem {
  material: OnboardingMaterial;
  status: ItemStatus;
  openedAt: string | null;
  completedAt: string | null;
  acknowledgedAt: string | null;
  acknowledgedName: string | null;
}

interface RunSummary {
  id: string;
  employee: OnboardingPerson;
  startDate: string;
  dueDate: string;
  status: OnboardingStatus;
  completedAt: string | null;
  daysLeft: number;
  overdue: boolean;
  done: number;
  total: number;
  percent: number;
  lastActivityAt: string | null;
}

export interface OnboardingChecklist extends RunSummary {
  items: ChecklistItem[];
}

export interface OnboardingAssignmentRow extends RunSummary {
  working: boolean;
}

export interface OnboardingAssignmentsData {
  items: OnboardingAssignmentRow[];
  summary: {
    inProgress: number;
    overdue: number;
    completed: number;
    dueThisWeek: number;
    averagePercent: number;
  };
}

export type AssignmentFilter = "all" | "in_progress" | "overdue" | "completed";

export interface OnboardingCandidate extends OnboardingPerson {
  hire_date: string | null;
}

export interface StartOnboardingResult {
  started: string[];
  skipped: Array<{ employeeId: string; reason: "not_found" | "already_onboarding" | "not_working" }>;
}
