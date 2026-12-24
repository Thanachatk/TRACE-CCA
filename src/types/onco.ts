export type Language = 'th' | 'en';

export type NavRoute =
  | 'screening'
  | 'patients'
  | 'workspace'
  | 'overview'
  | 'upload'
  | 'library'
  | 'chat'
  | 'reports';

export type RiskLevel = 'high' | 'moderate' | 'low' | 'insufficient';

export type VerificationStatus = 'pending' | 'accepted' | 'edited' | 'rejected';

export type OrganType = 'bile_duct' | 'breast' | 'colon' | 'lung' | 'other';

export interface MorphologicalConcept {
  id: string;
  key: 'pleomorphism' | 'nc_ratio' | 'mitosis' | 'architecture' | 'hyperchromasia';
  labelTh: string;
  labelEn: string;
  measuredValue: string;
  unit: string;
  score: number; // 0-100 normalized severity index
  benignBaseline: number;
  malignantPrototype: number;
  normalRangeLabel: string;
  status: RiskLevel;
  descriptionTh: string;
  descriptionEn: string;
  methodology: string;
}

export interface EvidenceReference {
  id: string;
  refCode: string;
  titleTh: string;
  titleEn: string;
  organ: OrganType;
  diagnosisTh: string;
  diagnosisEn: string;
  grade: string;
  similarity: number; // 0-100 cosine similarity
  sourceDataset: string;
  verifiedBy: string;
  verifiedDate: string;
  imageUrl: string;
  cropOrigin: string; // CSS object-position for patch feel
  keyMetrics: {
    pleomorphism: string;
    ncRatio: string;
    mitosis: string;
    architecture: string;
  };
  consensusNoteTh: string;
  consensusNoteEn: string;
  tags: string[];
}

export interface ROIFinding {
  id: string;
  code: string; // e.g., ROI-1
  priorityRank: number;
  titleTh: string;
  titleEn: string;
  risk: RiskLevel;
  milAttentionScore: number; // 0-100
  confidence: number; // 0-100
  uncertaintyMargin: number; // ±%
  areaMm2: number;
  tileCount: number;
  coordinates: string;
  // Percentage coordinates on the image (0-100)
  bbox: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  // SVG polygon points in 0..100 coordinate space
  polygon: string;
  heatmapCenter: { x: number; y: number; r: number };
  cropPosition: string; // e.g., '28% 26%'
  summaryTh: string;
  summaryEn: string;
  concepts: MorphologicalConcept[];
  matchedRefIds: string[];
}

export interface ClinicalClaim {
  id: string;
  roiId: string;
  category: 'localize' | 'reason' | 'ground' | 'quality';
  statementTh: string;
  statementEn: string;
  evidenceTags: string[];
  uncertaintyNoteTh?: string;
  uncertaintyNoteEn?: string;
  confidence: number;
  status: VerificationStatus;
  editedText?: string;
  reviewerNote?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface QualityMetrics {
  overallScore: number; // 0-100
  focusSharpness: number; // 0-100
  stainConsistency: number; // 0-100
  tissueCoverage: number; // 0-100
  artifactRatio: number; // 0-100 (lower is better)
  isSufficient: boolean;
  warningsTh: string[];
  warningsEn: string[];
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  roleTh: string;
  roleEn: string;
  action: 'accepted' | 'edited' | 'rejected' | 'abstained' | 'uploaded' | 'exported';
  target: string;
  detailTh: string;
  detailEn: string;
}

export interface PathologyCase {
  id: string;
  patientPseudonym: string;
  ageSex: string;
  organ: OrganType;
  organLabelTh: string;
  organLabelEn: string;
  specimenTypeTh: string;
  specimenTypeEn: string;
  stain: string;
  magnification: string;
  scanner: string;
  receivedDate: string;
  urgency: 'stat' | 'urgent' | 'routine';
  imageUrl: string;
  imageWidthPx: number;
  imageHeightPx: number;
  micronsPerPixel: number;
  overallStatus: 'needs_review' | 'in_review' | 'verified' | 'abstained';
  primaryFindingTh: string;
  primaryFindingEn: string;
  epistemicUncertainty: number; // ±%
  clinicalQuestionTh: string;
  clinicalQuestionEn: string;
  quality: QualityMetrics;
  rois: ROIFinding[];
  claims: ClinicalClaim[];
  auditLog: AuditEntry[];
  isUserUploaded?: boolean;
  plainLanguageSummaryTh: string;
  plainLanguageSummaryEn: string;
}

export interface ChatCitation {
  label: string;
  type: 'roi' | 'metric' | 'ref' | 'quality';
  roiId?: string;
  refId?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  mode?: 'clinical' | 'plain';
  timestamp: string;
  abstained?: boolean;
  citations?: ChatCitation[];
}
