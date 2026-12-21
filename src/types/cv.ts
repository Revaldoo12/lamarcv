export type CVLanguage = 'id' | 'en';
export type TemplateId = 'classic-ats' | 'modern-clean' | 'executive-compact' | 'local-photo';
export type FontScale = 'compact' | 'standard' | 'relaxed';
export type PlanType = 'free' | 'pass-14d' | 'pro-monthly';
export type ApplicationStatus = 'draft' | 'applied' | 'interview' | 'offer' | 'rejected';

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  cvId: string;
  cvTitle: string;
  status: ApplicationStatus;
  appliedDate: string;
  jobUrl: string;
  notes: string;
}

export interface PersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio: string;
  summary: string;
  photoDataUrl?: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  gpa: string;
  startDate: string;
  endDate: string;
  highlights: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  link: string;
  period: string;
  description: string;
}

export interface CVData {
  id: string;
  title: string;
  language: CVLanguage;
  template: TemplateId;
  fontScale?: FontScale;
  personal: PersonalInfo;
  experiences: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  skills: string[];
  certifications: string[];
  updatedAt: string;
}

export interface ATSCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ATSReport {
  overallScore: number;
  keywordScore: number;
  structureScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  checks: ATSCheckItem[];
  suggestions: string[];
}

export interface CoverLetterInput {
  companyName: string;
  targetRole: string;
  hiringManager: string;
  jobDescription: string;
  language: CVLanguage;
  tone: 'formal' | 'direct';
}

export interface UserPlanState {
  plan: PlanType;
  activatedAt?: string;
  pdfExportsCount: number;
  polishCount: number;
}
