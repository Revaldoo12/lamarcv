import type { CVData, CVLanguage, FontScale, PlanType, TemplateId } from '../types/cv';

const MAX_JSON_BYTES = 512 * 1024; // 512 KB limit against memory/DoS payloads
const MAX_TEXT_SHORT = 160;
const MAX_TEXT_MEDIUM = 600;
const MAX_TEXT_LONG = 2000;
const MAX_ARRAY_ITEMS = 40;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DANGEROUS_PROTOCOL = /^\s*(javascript|vbscript|data|file):/i;

/**
 * Strips invisible control characters and enforces a maximum length.
 */
export function sanitizeText(value: unknown, maxLength = MAX_TEXT_SHORT): string {
  if (typeof value !== 'string') return '';
  // Remove null bytes and non-printable ASCII control chars except newline/tab
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return cleaned.slice(0, maxLength);
}

/**
 * Sanitizes URL-like fields (LinkedIn, portfolio, project link).
 * Rejects javascript:, data:, vbscript:, and file: schemes.
 */
export function sanitizeLink(value: unknown): string {
  const text = sanitizeText(value, 240).trim();
  if (!text) return '';
  if (DANGEROUS_PROTOCOL.test(text)) {
    return '';
  }
  return text;
}

/**
 * Safely parses JSON while stripping prototype pollution keys.
 */
export function safeJsonParse<T>(raw: string): { ok: true; data: T } | { ok: false; error: string } {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return { ok: false, error: 'File JSON kosong.' };
  }
  if (new Blob([raw]).size > MAX_JSON_BYTES) {
    return { ok: false, error: 'Ukuran file melebihi batas aman 512 KB.' };
  }

  try {
    const parsed = JSON.parse(raw, (key, val) => {
      if (FORBIDDEN_KEYS.has(key)) return undefined;
      return val;
    });
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Struktur JSON tidak valid.' };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return { ok: false, error: 'Format JSON rusak atau tidak dapat dibaca.' };
  }
}

function isValidTemplate(v: unknown): v is TemplateId {
  return (
    v === 'classic-ats' ||
    v === 'modern-clean' ||
    v === 'executive-compact' ||
    v === 'local-photo'
  );
}

/**
 * Only allows safe raster base64 image data URLs (JPEG/PNG/WebP) up to 350 KB.
 * Explicitly blocks SVG (which can execute scripts) and non-image data URLs.
 */
export function sanitizeImageDataUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 350 * 1024) return '';
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}

function isValidLanguage(v: unknown): v is CVLanguage {
  return v === 'id' || v === 'en';
}

function isValidFontScale(v: unknown): v is FontScale {
  return v === 'compact' || v === 'standard' || v === 'relaxed';
}

/**
 * Strictly validates and sanitizes an untrusted CVData object (from localStorage or JSON import).
 */
export function validateAndSanitizeCV(input: unknown): CVData | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const obj = input as Record<string, unknown>;

  if (!obj.personal || typeof obj.personal !== 'object' || Array.isArray(obj.personal)) {
    return null;
  }
  const p = obj.personal as Record<string, unknown>;

  const experiences = Array.isArray(obj.experiences)
    ? obj.experiences.slice(0, MAX_ARRAY_ITEMS).map((item, idx) => {
        const e = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const rawBullets = Array.isArray(e.bullets) ? e.bullets : [];
        return {
          id: sanitizeText(e.id, 64) || `exp-${Date.now()}-${idx}`,
          role: sanitizeText(e.role, MAX_TEXT_SHORT),
          company: sanitizeText(e.company, MAX_TEXT_SHORT),
          location: sanitizeText(e.location, MAX_TEXT_SHORT),
          startDate: sanitizeText(e.startDate, 40),
          endDate: sanitizeText(e.endDate, 40),
          bullets: rawBullets.slice(0, 15).map((b) => sanitizeText(b, MAX_TEXT_MEDIUM)),
        };
      })
    : [];

  const education = Array.isArray(obj.education)
    ? obj.education.slice(0, MAX_ARRAY_ITEMS).map((item, idx) => {
        const e = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: sanitizeText(e.id, 64) || `edu-${Date.now()}-${idx}`,
          institution: sanitizeText(e.institution, MAX_TEXT_SHORT),
          degree: sanitizeText(e.degree, MAX_TEXT_SHORT),
          gpa: sanitizeText(e.gpa, 32),
          startDate: sanitizeText(e.startDate, 40),
          endDate: sanitizeText(e.endDate, 40),
          highlights: sanitizeText(e.highlights, MAX_TEXT_MEDIUM),
        };
      })
    : [];

  const projects = Array.isArray(obj.projects)
    ? obj.projects.slice(0, MAX_ARRAY_ITEMS).map((item, idx) => {
        const pr = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: sanitizeText(pr.id, 64) || `proj-${Date.now()}-${idx}`,
          name: sanitizeText(pr.name, MAX_TEXT_SHORT),
          role: sanitizeText(pr.role, MAX_TEXT_SHORT),
          link: sanitizeLink(pr.link),
          period: sanitizeText(pr.period, 60),
          description: sanitizeText(pr.description, MAX_TEXT_LONG),
        };
      })
    : [];

  const skills = Array.isArray(obj.skills)
    ? obj.skills
        .slice(0, 60)
        .map((s) => sanitizeText(s, 60).trim())
        .filter(Boolean)
    : [];

  const certifications = Array.isArray(obj.certifications)
    ? obj.certifications
        .slice(0, 30)
        .map((c) => sanitizeText(c, MAX_TEXT_SHORT).trim())
        .filter(Boolean)
    : [];

  return {
    id: sanitizeText(obj.id, 64) || `cv-${Date.now()}`,
    title: sanitizeText(obj.title, 80) || 'CV Tanpa Judul',
    language: isValidLanguage(obj.language) ? obj.language : 'en',
    template: isValidTemplate(obj.template) ? obj.template : 'classic-ats',
    fontScale: isValidFontScale(obj.fontScale) ? obj.fontScale : 'standard',
    personal: {
      fullName: sanitizeText(p.fullName, MAX_TEXT_SHORT),
      headline: sanitizeText(p.headline, MAX_TEXT_SHORT),
      email: sanitizeText(p.email, 120),
      phone: sanitizeText(p.phone, 40),
      location: sanitizeText(p.location, 120),
      linkedin: sanitizeLink(p.linkedin),
      portfolio: sanitizeLink(p.portfolio),
      summary: sanitizeText(p.summary, MAX_TEXT_LONG),
      photoDataUrl: sanitizeImageDataUrl(p.photoDataUrl),
    },
    experiences,
    education,
    projects,
    skills,
    certifications,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function sanitizeFilename(raw: string, fallback = 'LamarCV'): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9\-_ ]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return cleaned || fallback;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidPlan(value: unknown): value is PlanType {
  return value === 'free' || value === 'pass-14d' || value === 'pro-monthly';
}
