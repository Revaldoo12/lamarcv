import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  escapeHtml,
  safeJsonParse,
  sanitizeFilename,
  sanitizeImageDataUrl,
  sanitizeLink,
  sanitizeText,
  validateAndSanitizeCV,
} from '../src/utils/security.ts';
import { parseRawCVText } from '../src/utils/cvImporter.ts';
import { formatInterviewPrepText, generateInterviewPrep } from '../src/utils/interviewPrep.ts';
import { analyzeATS } from '../src/utils/atsAnalyzer.ts';
import { createEmptyCV, SAMPLE_CV_EN, SAMPLE_JOB_DESCRIPTION } from '../src/data/defaultCV.ts';
import { cvToAtsPlainText, getCVWordMetrics } from '../src/utils/exportDoc.ts';
import { verifyMidtransSignature } from '../api/midtrans-webhook.ts';

test('security: blocks prototype pollution in JSON imports', () => {
  const malicious = '{"__proto__":{"polluted":"yes"},"constructor":{"prototype":{"hacked":true}},"personal":{"fullName":"Raka"}}';
  const parsed = safeJsonParse<Record<string, unknown>>(malicious);
  assert.equal(parsed.ok, true);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(({} as Record<string, unknown>).hacked, undefined);
});

test('security: rejects oversized JSON payloads (>512KB)', () => {
  const huge = JSON.stringify({ pad: 'a'.repeat(600 * 1024) });
  const parsed = safeJsonParse(huge);
  assert.equal(parsed.ok, false);
});

test('security: sanitizeLink strips dangerous XSS protocols', () => {
  assert.equal(sanitizeLink('javascript:alert(1)'), '');
  assert.equal(sanitizeLink('  JAVASCRIPT:void(0)'), '');
  assert.equal(sanitizeLink('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeLink('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeLink('https://rakapratama.dev'), 'https://rakapratama.dev');
  assert.equal(sanitizeLink('linkedin.com/in/rakapratama'), 'linkedin.com/in/rakapratama');
});

test('security: escapeHtml neutralizes XSS tags', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
  );
});

test('security: sanitizeText strips null bytes and control chars', () => {
  assert.equal(sanitizeText('Hello\u0000World\u0007!', 50), 'HelloWorld!');
  assert.equal(sanitizeFilename('../../etc/passwd'), 'etcpasswd');
});

test('security: validateAndSanitizeCV cleans untrusted CV objects', () => {
  assert.equal(validateAndSanitizeCV(null), null);
  assert.equal(validateAndSanitizeCV({ foo: 'bar' }), null);

  const sanitized = validateAndSanitizeCV({
    id: 'test-1',
    title: 'My CV',
    language: 'en',
    template: 'executive-compact',
    personal: {
      fullName: 'Test User',
      linkedin: 'javascript:alert(1)',
      portfolio: 'https://example.com',
    },
    skills: ['React', 'SQL'],
  });

  assert.ok(sanitized);
  assert.equal(sanitized.personal.linkedin, '');
  assert.equal(sanitized.personal.portfolio, 'https://example.com');
  assert.equal(sanitized.template, 'executive-compact');
});

test('security: verifyMidtransSignature validates authentic SHA-512 and rejects tampering', () => {
  const serverKey = 'SB-Mid-server-TESTKEY123';
  const orderId = 'ORDER-2026-001';
  const statusCode = '200';
  const grossAmount = '19000.00';
  const validSig = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');

  assert.equal(
    verifyMidtransSignature({ orderId, statusCode, grossAmount, serverKey, receivedSignature: validSig }),
    true
  );
  assert.equal(
    verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount: '1.00',
      serverKey,
      receivedSignature: validSig,
    }),
    false
  );
  assert.equal(
    verifyMidtransSignature({ orderId, statusCode, grossAmount, serverKey, receivedSignature: 'forged' }),
    false
  );
});

test('core: ATS analyzer scores sample CV and handles empty CV safely', () => {
  const sampleReport = analyzeATS(SAMPLE_CV_EN, SAMPLE_JOB_DESCRIPTION);
  assert.ok(sampleReport.overallScore >= 60);
  assert.ok(sampleReport.matchedKeywords.includes('react'));
  assert.equal(sampleReport.structureScore, 100);

  const emptyReport = analyzeATS(createEmptyCV(), SAMPLE_JOB_DESCRIPTION);
  assert.equal(emptyReport.overallScore, 0);
  assert.equal(emptyReport.matchedKeywords.length, 0);
});

test('core: ATS plain text & word density metrics', () => {
  const plain = cvToAtsPlainText(SAMPLE_CV_EN);
  assert.ok(plain.includes('RAKA PRATAMA'));
  assert.ok(plain.includes('EXPERIENCE'));

  const metrics = getCVWordMetrics(SAMPLE_CV_EN);
  assert.equal(metrics.status, 'ideal');
  assert.equal(getCVWordMetrics(createEmptyCV()).status, 'empty');
});

test('security: sanitizeImageDataUrl blocks SVG XSS and allows safe JPEG/PNG', () => {
  assert.equal(sanitizeImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='), '');
  assert.equal(sanitizeImageDataUrl('data:text/html;base64,PHNjcmlwdD4='), '');
  assert.equal(sanitizeImageDataUrl('javascript:alert(1)'), '');
  const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
  assert.equal(sanitizeImageDataUrl(validPng), validPng);
});

test('core: parseRawCVText extracts name, contacts, skills, experience, and education', () => {
  const raw = `Budi Santoso
budi.santoso@example.com | +62 812-9999-8888 | linkedin.com/in/budisantoso

PENGALAMAN
Marketing Intern, PT Karya Maju
- Mengelola kampanye media sosial dan meningkatkan klik 25%

PENDIDIKAN
Universitas Indonesia
S1 Manajemen IPK: 3.85

KEAHLIAN
SEO, Copywriting, Excel, Google Analytics`;

  const parsed = parseRawCVText(raw);
  assert.equal(parsed.language, 'id');
  assert.equal(parsed.personal.fullName, 'Budi Santoso');
  assert.equal(parsed.personal.email, 'budi.santoso@example.com');
  assert.equal(parsed.personal.linkedin, 'linkedin.com/in/budisantoso');
  assert.ok(parsed.skills.includes('SEO'));
  assert.equal(parsed.experiences.length, 1);
  assert.equal(parsed.education[0]?.gpa, '3.85 / 4.00');
});

test('core: generateInterviewPrep produces tailored STAR questions in ID and EN', () => {
  const report = analyzeATS(SAMPLE_CV_EN, SAMPLE_JOB_DESCRIPTION);
  const itemsId = generateInterviewPrep(SAMPLE_CV_EN, report, 'Frontend Engineer', 'PT Nusantara', 'id');
  assert.equal(itemsId.length, 5);
  assert.ok(itemsId[0].question.includes('Frontend Engineer'));
  assert.ok(itemsId[0].starGuide.action.includes('Frontend Developer Intern'));

  const formatted = formatInterviewPrepText(itemsId, 'Frontend Engineer', 'PT Nusantara');
  assert.ok(formatted.includes('METODE STAR'));
  assert.ok(formatted.includes('Situation:'));
});
