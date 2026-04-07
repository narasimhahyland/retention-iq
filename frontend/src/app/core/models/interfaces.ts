export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RetentionPolicy {
  id: string;
  name: string;
  description: string;
  category: string;
  retentionYears: number;
  legalHoldRequired: boolean;
  applicableTypes: string[];
  archiveRule: string;
  deleteRule: string;
  recordCount?: number;
  mismatchCount?: number;
  stats?: {
    totalRecords: number;
    strongMatch: number;
    needsReview: number;
    missingMetadata: number;
  };
}

export interface RecordItem {
  id: string;
  recordId: string;
  name: string;
  fileType: string;
  recordType: string;
  department: string;
  owner: string;
  sensitivity: string;
  policyId?: string;
  policy?: { name: string; retentionYears: number };
  createdDate: string;
  lastAccessed: string;
  expiryDate?: string;
  legalHold: boolean;
  legalHoldReason?: string;
  status: string;
  riskLevel: string;
  tags: string[];
  sourceSystem: string;
  region: string;
  fileSize: string;
  language: string;
  metadata?: any;
  recommendations?: AiRecommendation[];
  auditLogs?: AuditLog[];
}

export interface AiRecommendation {
  id: string;
  recordId: string;
  suggestedAction: string;
  confidenceScore: number;
  riskScore: number;
  riskLevel: string;
  explanation: string[];
  policyMismatches?: string[];
  reviewed: boolean;
  reviewedBy?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  recordId: string;
  action: string;
  performedBy: string;
  previousState?: string;
  newState?: string;
  notes?: string;
  createdAt: string;
}

export interface ComplianceStats {
  totalRecords: number;
  complianceScore: number;
  highRiskCount: number;
  legalHoldCount: number;
  archiveCandidates: number;
  deleteCandidates: number;
  lowRiskCount: number;
  mediumRiskCount: number;
  criticalRiskCount: number;
  policyMismatchCount: number;
  missingMetadataCount: number;
}

export interface DashboardData {
  stats: ComplianceStats;
  riskDistribution: Array<{ level: string; count: number }>;
  departmentBreakdown: Array<{ department: string; _count: { id: number } }>;
  riskByDepartment: Array<{ department: string; riskLevel: string; _count: { id: number } }>;
  recentFlagged: RecordItem[];
  expiringRecords: Array<{ status: string; _count: { id: number } }>;
  monthlyTrend: Array<{ month: string; count: number }>;
  actionCounts: {
    highRisk: number;
    policyMismatches: number;
    archiveCandidates: number;
    holdConflicts: number;
    missingMetadata: number;
  };
}

export interface AiInsight {
  type: 'risk' | 'action' | 'alert';
  title: string;
  text: string;
  severity: 'info' | 'warning' | 'critical';
  actionLabel?: string;
  actionRoute?: string;
  actionParams?: Record<string, string>;
}

export interface ChatResponse {
  message: string;
  records: Array<{
    id: string; name: string; department: string;
    riskLevel: string; status: string; expiryDate?: string; policy?: string;
  }>;
  departmentBreakdown: Record<string, number>;
  suggestedActions: string[];
  totalResults: number;
}

export interface ClassificationResult {
  fileName: string;
  classification: {
    recordType: string;
    department: string;
    sensitivity: string;
    retentionCategory: string;
    suggestedPolicy: string;
    confidence: number;
    riskLevel: string;
    suggestedAction: string;
    warnings: string[];
  };
}

export interface PaginatedResponse<T> {
  records: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ExceptionData {
  exceptions: RecordItem[];
  summary: {
    policyMismatches: number;
    missingMetadata: number;
    legalHoldConflicts: number;
    expiringSoon: number;
    criticalRisk: number;
  };
}
