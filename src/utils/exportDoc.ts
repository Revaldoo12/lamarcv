import type { CVData } from '../types/cv';
import { escapeHtml, sanitizeFilename } from './security.ts';

const HEADINGS = {
  en: {
    summary: 'PROFESSIONAL SUMMARY',
    experience: 'EXPERIENCE',
    education: 'EDUCATION',
    projects: 'SELECTED PROJECTS',
    skills: 'SKILLS',
    certifications: 'CERTIFICATIONS',
    gpa: 'GPA',
  },
  id: {
    summary: 'RINGKASAN PROFESIONAL',
    experience: 'PENGALAMAN',
    education: 'PENDIDIKAN',
    projects: 'PROYEK PILIHAN',
    skills: 'KEAHLIAN',
    certifications: 'SERTIFIKASI',
    gpa: 'IPK',
  },
};

/**
 * Produces the exact linear plain text that ATS parsers read from a single-column CV.
 */
export function cvToAtsPlainText(cv: CVData): string {
  const h = HEADINGS[cv.language];
  const lines: string[] = [];

  if (cv.personal.fullName.trim()) lines.push(cv.personal.fullName.trim().toUpperCase());
  if (cv.personal.headline.trim()) lines.push(cv.personal.headline.trim());

  const contacts = [
    cv.personal.location,
    cv.personal.phone,
    cv.personal.email,
    cv.personal.linkedin,
    cv.personal.portfolio,
  ]
    .map((s) => s.trim())
    .filter(Boolean);
  if (contacts.length > 0) lines.push(contacts.join(' | '));

  if (cv.personal.summary.trim()) {
    lines.push('', h.summary, cv.personal.summary.trim());
  }

  if (cv.experiences.length > 0) {
    lines.push('', h.experience);
    for (const exp of cv.experiences) {
      const header = [exp.role, exp.company].filter(Boolean).join(', ');
      const period = [exp.startDate, exp.endDate].filter(Boolean).join(' - ');
      lines.push(`${header}${period ? ` (${period})` : ''}`);
      if (exp.location) lines.push(exp.location);
      for (const b of exp.bullets) {
        if (b.trim()) lines.push(`- ${b.trim()}`);
      }
    }
  }

  if (cv.education.length > 0) {
    lines.push('', h.education);
    for (const edu of cv.education) {
      const period = [edu.startDate, edu.endDate].filter(Boolean).join(' - ');
      lines.push(`${edu.institution}${period ? ` (${period})` : ''}`);
      lines.push(`${edu.degree}${edu.gpa ? ` | ${h.gpa}: ${edu.gpa}` : ''}`);
      if (edu.highlights.trim()) lines.push(edu.highlights.trim());
    }
  }

  if (cv.projects.length > 0) {
    lines.push('', h.projects);
    for (const proj of cv.projects) {
      lines.push(
        `${proj.name}${proj.role ? ` | ${proj.role}` : ''}${proj.period ? ` (${proj.period})` : ''}`
      );
      if (proj.link) lines.push(proj.link);
      if (proj.description.trim()) lines.push(proj.description.trim());
    }
  }

  const validSkills = cv.skills.map((s) => s.trim()).filter(Boolean);
  if (validSkills.length > 0) {
    lines.push('', h.skills, validSkills.join(', '));
  }

  const validCerts = cv.certifications.map((c) => c.trim()).filter(Boolean);
  if (validCerts.length > 0) {
    lines.push('', h.certifications, ...validCerts.map((c) => `- ${c}`));
  }

  return lines.join('\n').trim();
}

export function getCVWordMetrics(cv: CVData): {
  wordCount: number;
  estimatedPages: number;
  status: 'empty' | 'sparse' | 'ideal' | 'dense';
  label: string;
} {
  const text = cvToAtsPlainText(cv);
  if (!text) {
    return { wordCount: 0, estimatedPages: 0, status: 'empty', label: '0 kata (kosong)' };
  }
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 520));

  if (wordCount < 140) {
    return {
      wordCount,
      estimatedPages: 1,
      status: 'sparse',
      label: `${wordCount} kata · Terlalu ringkas (target 250-500 kata)`,
    };
  }
  if (wordCount <= 520) {
    return {
      wordCount,
      estimatedPages: 1,
      status: 'ideal',
      label: `${wordCount} kata · Ideal 1 halaman A4`,
    };
  }
  return {
    wordCount,
    estimatedPages,
    status: 'dense',
    label: `${wordCount} kata · Estimasi ${estimatedPages} halaman (pertimbangkan template Padat)`,
  };
}

/**
 * Generates an XSS-safe Word-compatible .doc file using strict HTML escaping.
 */
export function downloadWordDoc(cv: CVData, isPro: boolean): void {
  const h = HEADINGS[cv.language];
  const e = escapeHtml;

  const contacts = [
    cv.personal.location,
    cv.personal.phone,
    cv.personal.email,
    cv.personal.linkedin,
    cv.personal.portfolio,
  ]
    .filter((s) => s && s.trim())
    .map(e)
    .join(' | ');

  const expHtml = cv.experiences
    .map(
      (exp) => `
      <div style="margin-bottom:10px;">
        <div><strong>${e(exp.role)}</strong>${exp.company ? `, ${e(exp.company)}` : ''} <span style="color:#555;">(${e([exp.startDate, exp.endDate].filter(Boolean).join(' - '))})</span></div>
        ${exp.location ? `<div style="font-style:italic;color:#555;font-size:10pt;">${e(exp.location)}</div>` : ''}
        <ul style="margin:4px 0 0 18px;padding:0;">
          ${exp.bullets
            .filter((b) => b.trim())
            .map((b) => `<li style="margin-bottom:2px;">${e(b)}</li>`)
            .join('')}
        </ul>
      </div>`
    )
    .join('');

  const eduHtml = cv.education
    .map(
      (edu) => `
      <div style="margin-bottom:8px;">
        <div><strong>${e(edu.institution)}</strong> <span style="color:#555;">(${e([edu.startDate, edu.endDate].filter(Boolean).join(' - '))})</span></div>
        <div>${e(edu.degree)}${edu.gpa ? ` (${e(h.gpa)}: ${e(edu.gpa)})` : ''}</div>
        ${edu.highlights ? `<div style="color:#555;font-size:10pt;">${e(edu.highlights)}</div>` : ''}
      </div>`
    )
    .join('');

  const projHtml = cv.projects
    .map(
      (proj) => `
      <div style="margin-bottom:8px;">
        <div><strong>${e(proj.name)}</strong>${proj.role ? ` | ${e(proj.role)}` : ''} <span style="color:#555;">${proj.period ? `(${e(proj.period)})` : ''}</span></div>
        ${proj.link ? `<div style="color:#555;font-size:9.5pt;">${e(proj.link)}</div>` : ''}
        ${proj.description ? `<div>${e(proj.description)}</div>` : ''}
      </div>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="${cv.language}">
<head><meta charset="utf-8"><title>${e(cv.personal.fullName || 'CV')}</title></head>
<body style="font-family:Calibri,Arial,sans-serif;font-size:10.5pt;color:#18181B;line-height:1.45;margin:36pt;">
  <h1 style="margin:0 0 4px 0;font-size:18pt;">${e(cv.personal.fullName || 'Nama Lengkap')}</h1>
  ${cv.personal.headline ? `<div style="font-size:11pt;color:#3F3F46;margin-bottom:4px;">${e(cv.personal.headline)}</div>` : ''}
  ${contacts ? `<div style="font-size:9.5pt;color:#52525B;border-bottom:1px solid #18181B;padding-bottom:8px;margin-bottom:12px;">${contacts}</div>` : ''}
  ${cv.personal.summary.trim() ? `<h2 style="font-size:11pt;border-bottom:1px solid #D4D4D8;padding-bottom:2px;margin:12px 0 6px 0;">${e(h.summary)}</h2><p style="margin:0;">${e(cv.personal.summary)}</p>` : ''}
  ${cv.experiences.length > 0 ? `<h2 style="font-size:11pt;border-bottom:1px solid #D4D4D8;padding-bottom:2px;margin:14px 0 6px 0;">${e(h.experience)}</h2>${expHtml}` : ''}
  ${cv.education.length > 0 ? `<h2 style="font-size:11pt;border-bottom:1px solid #D4D4D8;padding-bottom:2px;margin:14px 0 6px 0;">${e(h.education)}</h2>${eduHtml}` : ''}
  ${cv.projects.length > 0 ? `<h2 style="font-size:11pt;border-bottom:1px solid #D4D4D8;padding-bottom:2px;margin:14px 0 6px 0;">${e(h.projects)}</h2>${projHtml}` : ''}
  ${cv.skills.length > 0 ? `<h2 style="font-size:11pt;border-bottom:1px solid #D4D4D8;padding-bottom:2px;margin:14px 0 6px 0;">${e(h.skills)}</h2><p style="margin:0;">${e(cv.skills.join(', '))}</p>` : ''}
  ${cv.certifications.length > 0 ? `<h2 style="font-size:11pt;border-bottom:1px solid #D4D4D8;padding-bottom:2px;margin:14px 0 6px 0;">${e(h.certifications)}</h2><ul style="margin:4px 0 0 18px;padding:0;">${cv.certifications.map((c) => `<li>${e(c)}</li>`).join('')}</ul>` : ''}
  ${!isPro ? `<p style="margin-top:24px;font-size:8.5pt;color:#71717A;text-align:center;">Dibuat dengan LamarCV (Versi Gratis)</p>` : ''}
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFilename(cv.personal.fullName || cv.title, 'CV-ATS')}-${cv.language.toUpperCase()}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}
