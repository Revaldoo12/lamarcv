import type { CVData, ExperienceItem, EducationItem } from '../types/cv';
import { sanitizeLink, sanitizeText, validateAndSanitizeCV } from './security.ts';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB max upload

/**
 * Parses raw plain text from an existing CV (pasted or extracted from PDF/TXT)
 * into a structured, sanitized LamarCV CVData object.
 */
export function parseRawCVText(rawText: string, id = `cv-import-${Date.now()}`): CVData {
  const cleaned = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const emailMatch = cleaned.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = cleaned.match(/(\+62|62|08)[\d\s-]{8,16}/);
  const linkedinMatch = cleaned.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9-_]+/i);
  const githubMatch = cleaned.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9-_]+/i);

  // First non-contact line is typically the candidate's full name
  const firstCandidateLine =
    lines.find(
      (l) =>
        !l.includes('@') &&
        !/^(\+62|08|http|linkedin|github)/i.test(l) &&
        l.length >= 3 &&
        l.length <= 70
    ) || '';

  // Detect section buckets
  type Bucket = 'header' | 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'certifications';
  const buckets: Record<Bucket, string[]> = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
  };

  let currentBucket: Bucket = 'header';
  for (const line of lines) {
    const low = line.toLowerCase().replace(/[:\-_]/g, '').trim();
    if (/^(professional summary|summary|profile|about me|ringkasan profesional|ringkasan|profil|tentang saya)$/.test(low)) {
      currentBucket = 'summary';
      continue;
    }
    if (/^(experience|work experience|employment|pengalaman|pengalaman kerja|pengalaman organisasi)$/.test(low)) {
      currentBucket = 'experience';
      continue;
    }
    if (/^(education|academic|pendidikan|riwayat pendidikan)$/.test(low)) {
      currentBucket = 'education';
      continue;
    }
    if (/^(skills|technical skills|core competencies|keahlian|kemampuan)$/.test(low)) {
      currentBucket = 'skills';
      continue;
    }
    if (/^(projects|selected projects|proyek|proyek pilihan|portofolio)$/.test(low)) {
      currentBucket = 'projects';
      continue;
    }
    if (/^(certifications|certificates|awards|sertifikasi|penghargaan)$/.test(low)) {
      currentBucket = 'certifications';
      continue;
    }
    buckets[currentBucket].push(line);
  }

  // Skills extraction
  const skillsRaw = buckets.skills.join(', ');
  const skills = skillsRaw
    .split(/[,•|/\n]+/)
    .map((s) => s.replace(/^[-*]\s*/, '').trim())
    .filter((s) => s.length >= 2 && s.length <= 45)
    .slice(0, 20);

  // Experience extraction (group bullet lines under role headings)
  const experiences: ExperienceItem[] = [];
  let activeExp: ExperienceItem | null = null;
  for (const line of buckets.experience) {
    const isBullet = /^[-•*]\s+/.test(line);
    if (isBullet) {
      if (!activeExp) {
        activeExp = {
          id: `exp-imp-${experiences.length + 1}`,
          role: 'Pengalaman',
          company: '',
          location: '',
          startDate: '',
          endDate: '',
          bullets: [],
        };
        experiences.push(activeExp);
      }
      activeExp.bullets.push(line.replace(/^[-•*]\s+/, '').trim());
    } else if (!activeExp || activeExp.bullets.length > 0 || line.length < 90) {
      const [rolePart, companyPart] = line.split(/[,|@—–-]{1}\s+/);
      activeExp = {
        id: `exp-imp-${experiences.length + 1}`,
        role: sanitizeText(rolePart || line, 120),
        company: sanitizeText(companyPart || '', 120),
        location: '',
        startDate: '',
        endDate: '',
        bullets: [],
      };
      experiences.push(activeExp);
    } else {
      activeExp.bullets.push(line);
    }
  }

  // Education extraction
  const education: EducationItem[] = [];
  if (buckets.education.length > 0) {
    const inst = buckets.education[0] || '';
    const deg = buckets.education[1] || '';
    const gpaMatch = buckets.education.join(' ').match(/(?:gpa|ipk)\s*[:=]?\s*([0-4][.,]\d{1,2})/i);
    education.push({
      id: 'edu-imp-1',
      institution: sanitizeText(inst, 140),
      degree: sanitizeText(deg, 140),
      gpa: gpaMatch ? `${gpaMatch[1].replace(',', '.')} / 4.00` : '',
      startDate: '',
      endDate: '',
      highlights: sanitizeText(buckets.education.slice(2).join(' '), 300),
    });
  }

  const isIndonesian = /\b(pengalaman|pendidikan|keahlian|ringkasan|universitas)\b/i.test(cleaned);

  const headlineCandidate =
    buckets.header.find(
      (l) =>
        l !== firstCandidateLine &&
        !l.includes('@') &&
        !/(\+62|62|08)[\d\s-]{7,}/.test(l) &&
        !/^(https?:\/\/|linkedin|github)/i.test(l) &&
        l.length <= 120
    ) || '';

  const candidate: CVData = {
    id,
    title: `Impor: ${sanitizeText(firstCandidateLine || 'CV Lama', 40)}`,
    language: isIndonesian ? 'id' : 'en',
    template: 'classic-ats',
    personal: {
      fullName: sanitizeText(firstCandidateLine, 120),
      headline: sanitizeText(headlineCandidate, 140),
      email: sanitizeText(emailMatch?.[0] || '', 120),
      phone: sanitizeText(phoneMatch?.[0]?.trim() || '', 40),
      location: '',
      linkedin: sanitizeLink(linkedinMatch?.[0] || ''),
      portfolio: sanitizeLink(githubMatch?.[0] || ''),
      summary: sanitizeText(buckets.summary.join(' '), 800),
      photoDataUrl: '',
    },
    experiences: experiences.slice(0, 8),
    education,
    projects: [],
    skills,
    certifications: buckets.certifications.map((c) => c.replace(/^[-•*]\s*/, '').trim()).slice(0, 10),
    updatedAt: new Date().toISOString(),
  };

  return validateAndSanitizeCV(candidate) || candidate;
}

/**
 * Extracts readable text from an uploaded PDF file in the browser using pdfjs-dist.
 */
export async function extractTextFromPdfFile(file: File): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (file.size > MAX_PDF_BYTES) {
    return { ok: false, error: 'Ukuran file PDF maksimal 5 MB.' };
  }

  const buffer = await file.arrayBuffer();
  const header = new TextDecoder('ascii').decode(buffer.slice(0, 5));
  if (header !== '%PDF-') {
    return { ok: false, error: 'File yang dipilih bukan dokumen PDF yang valid.' };
  }

  try {
    const pdfjs = await import('pdfjs-dist');
    const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

    const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
    const maxPages = Math.min(doc.numPages, 5);
    const pageTexts: string[] = [];

    for (let i = 1; i <= maxPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter((s) => s.trim().length > 0);
      pageTexts.push(strings.join('\n'));
    }

    const combined = pageTexts.join('\n\n').trim();
    if (combined.length < 20) {
      return {
        ok: false,
        error: 'PDF ini tidak memiliki teks yang bisa dibaca (kemungkinan hasil scan gambar). Silakan salin-tempel teks CV secara manual.',
      };
    }

    return { ok: true, text: combined };
  } catch {
    return {
      ok: false,
      error: 'Gagal membaca isi PDF. Pastikan file tidak terenkripsi password, atau gunakan mode tempel teks.',
    };
  }
}
