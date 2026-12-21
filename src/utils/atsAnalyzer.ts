import type { ATSCheckItem, ATSReport, CVData } from '../types/cv';

const STOPWORDS = new Set([
  // English
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'our', 'are', 'you',
  'into', 'about', 'more', 'other', 'such', 'their', 'they', 'them', 'been', 'being', 'were', 'was',
  'can', 'could', 'should', 'would', 'able', 'work', 'working', 'team', 'role', 'position', 'company',
  'looking', 'join', 'using', 'used', 'strong', 'good', 'great', 'plus', 'bonus', 'preferred', 'required',
  'requirements', 'responsibilities', 'qualifications', 'experience', 'years', 'year', 'minimum', 'must',
  'including', 'include', 'across', 'within', 'through', 'well', 'high', 'skills', 'skill', 'ability',
  'knowledge', 'understanding', 'solid', 'field', 'related', 'degree', 'student', 'fresh', 'graduate',
  'final', 'intern', 'junior', 'senior', 'based', 'jakarta', 'indonesia', 'remote', 'hybrid', 'onsite',
  'basic', 'basics', 'environment', 'clean', 'maintain', 'build', 'write', 'help', 'make', 'ensure',
  // Indonesian
  'yang', 'dan', 'atau', 'untuk', 'dengan', 'dalam', 'pada', 'dari', 'akan', 'dapat', 'bisa', 'kami',
  'anda', 'kita', 'sebagai', 'secara', 'serta', 'juga', 'lebih', 'baik', 'memiliki', 'mampu', 'menjadi',
  'terkait', 'bidang', 'minimal', 'tahun', 'pengalaman', 'kualifikasi', 'tanggung', 'jawab', 'posisi',
  'perusahaan', 'tim', 'kerja', 'bekerja', 'dibutuhkan', 'dicari', 'nilai', 'tambah', 'mahir', 'menguasai',
]);

const KNOWN_PHRASES = [
  'react', 'next.js', 'nextjs', 'typescript', 'javascript', 'tailwind css', 'tailwind', 'html', 'css',
  'node.js', 'nodejs', 'python', 'java', 'golang', 'go', 'php', 'laravel', 'sql', 'postgresql', 'mysql',
  'mongodb', 'supabase', 'firebase', 'rest api', 'restful api', 'graphql', 'git', 'github', 'docker',
  'kubernetes', 'aws', 'gcp', 'azure', 'ci/cd', 'unit testing', 'jest', 'vitest', 'cypress', 'playwright',
  'figma', 'ui/ux', 'ux design', 'product management', 'project management', 'agile', 'scrum', 'jira',
  'data analysis', 'data analytics', 'excel', 'tableau', 'power bi', 'google analytics', 'seo', 'sem',
  'digital marketing', 'content marketing', 'copywriting', 'social media', 'public speaking',
  'communication', 'problem-solving', 'problem solving', 'leadership', 'accessibility', 'responsive',
  'performance', 'bahasa indonesia', 'english', 'bilingual', 'accounting', 'financial modeling', 'sap',
  'customer service', 'sales', 'business development', 'machine learning', 'deep learning', 'flutter',
  'react native', 'kotlin', 'swift', 'c++', 'c#', '.net', 'vue', 'angular', 'svelte', 'redux', 'prisma',
];

const ACTION_VERBS = [
  'built', 'developed', 'designed', 'led', 'managed', 'coordinated', 'created', 'implemented',
  'improved', 'reduced', 'increased', 'launched', 'delivered', 'integrated', 'optimized', 'analyzed',
  'automated', 'collaborated', 'mentored', 'negotiated', 'spearheaded', 'streamlined', 'architected',
  'mengembangkan', 'membangun', 'merancang', 'memimpin', 'mengelola', 'mengkoordinasikan',
  'meningkatkan', 'mengurangi', 'mengintegrasikan', 'mengoptimalkan', 'menganalisis', 'meluncurkan',
];

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9+#./\-\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function getCVPlainText(cv: CVData): string {
  const parts: string[] = [
    cv.personal.fullName,
    cv.personal.headline,
    cv.personal.summary,
    ...cv.skills,
    ...cv.certifications,
    ...cv.experiences.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...cv.education.flatMap((e) => [e.institution, e.degree, e.highlights]),
    ...cv.projects.flatMap((p) => [p.name, p.role, p.description]),
  ];
  return normalizeText(parts.filter(Boolean).join(' '));
}

function extractJDKeywords(jobDescription: string): string[] {
  const normalized = normalizeText(jobDescription);
  if (!normalized) return [];

  const found = new Set<string>();

  // 1. Match known multi-word & domain phrases first
  for (const phrase of KNOWN_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|\\s|/|,) ${escaped} ($|\\s|/|,)`.replace(/ /g, ''), 'i');
    if (regex.test(` ${normalized} `)) {
      found.add(phrase);
    }
  }

  // 2. Supplement with frequent domain words if fewer than 12 keywords found
  if (found.size < 12) {
    const tokens = normalized
      .split(/\s+/)
      .map((t) => t.replace(/^[.,/]+|[.,/]+$/g, ''))
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));

    const freq = new Map<string, number>();
    for (const token of tokens) {
      freq.set(token, (freq.get(token) ?? 0) + 1);
    }

    const sorted = [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([word]) => word);

    for (const word of sorted) {
      if (found.size >= 16) break;
      const alreadyCovered = [...found].some((k) => k.includes(word) || word.includes(k));
      if (!alreadyCovered) {
        found.add(word);
      }
    }
  }

  return [...found].slice(0, 18);
}

export function analyzeATS(cv: CVData, jobDescription: string): ATSReport {
  const cvText = getCVPlainText(cv);
  const jdKeywords = extractJDKeywords(jobDescription);

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of jdKeywords) {
    if (cvText.includes(kw.toLowerCase())) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const keywordScore =
    jdKeywords.length > 0
      ? Math.round((matchedKeywords.length / jdKeywords.length) * 100)
      : 0;

  // Structure & ATS hygiene checks
  const hasContact = Boolean(
    cv.personal.fullName.trim() &&
      cv.personal.email.trim() &&
      cv.personal.phone.trim() &&
      cv.personal.location.trim()
  );

  const summaryLen = cv.personal.summary.trim().length;
  const hasSummary = summaryLen >= 40 && summaryLen <= 500;

  const allBullets = [
    ...cv.experiences.flatMap((e) => e.bullets),
    ...cv.projects.map((p) => p.description),
  ].filter((b) => b.trim().length > 0);

  const hasQuantifiedImpact = allBullets.some((b) => /\d+(%|x|\+|k|rb|jt|,\d{3})|\b\d+\s+(users|students|clients|tools|members|merchants|pengguna|orang|proyek)\b/i.test(b));

  const hasActionVerbs = allBullets.some((b) => {
    const firstWord = b.trim().toLowerCase().split(/\s+/)[0]?.replace(/[^a-z]/g, '');
    return ACTION_VERBS.includes(firstWord);
  });

  const hasEnoughSkills = cv.skills.filter((s) => s.trim().length > 0).length >= 4;
  const hasContent = cv.experiences.length > 0 || cv.projects.length > 0 || cv.education.length > 0;

  const checks: ATSCheckItem[] = [
    {
      id: 'contact',
      label: 'Kontak Lengkap (Nama, Email, HP, Kota)',
      passed: hasContact,
      detail: hasContact
        ? 'Header CV sudah mencantumkan informasi kontak utama yang dicari rekruter.'
        : 'Lengkapi nama, email aktif, nomor HP, dan domisili agar lolos screening awal.',
    },
    {
      id: 'summary',
      label: 'Ringkasan Profil Ringkas & Jelas',
      passed: hasSummary,
      detail: hasSummary
        ? `Panjang ringkasan ${summaryLen} karakter, ideal untuk dibaca cepat dalam 6 detik.`
        : 'Tulis ringkasan 2 sampai 3 kalimat (40 sampai 500 karakter) yang menyorot peran dan keahlian utama.',
    },
    {
      id: 'metrics',
      label: 'Dampak Terukur (Angka / Persentase)',
      passed: hasQuantifiedImpact,
      detail: hasQuantifiedImpact
        ? 'Sudah ada metrik angka yang memperkuat bukti hasil kerja.'
        : 'Tambahkan angka konkret di poin pengalaman (misal: "meningkatkan 20%", "mengelola 15 orang").',
    },
    {
      id: 'verbs',
      label: 'Diawali Kata Kerja Aksi (Action Verbs)',
      passed: hasActionVerbs,
      detail: hasActionVerbs
        ? 'Poin pengalaman sudah memakai kata kerja aktif yang kuat.'
        : 'Awali poin pengalaman dengan kata kerja aksi seperti Built, Managed, Developed, atau Mengelola.',
    },
    {
      id: 'skills',
      label: 'Daftar Keahlian Minimal 4 Skill',
      passed: hasEnoughSkills,
      detail: hasEnoughSkills
        ? `Terdapat ${cv.skills.length} keahlian yang mudah dipindai sistem ATS.`
        : 'Tambahkan minimal 4 keahlian relevan agar parser ATS menangkap kompetensi inti.',
    },
    {
      id: 'sections',
      label: 'Riwayat Pendidikan / Pengalaman Terisi',
      passed: hasContent,
      detail: hasContent
        ? 'Struktur utama CV sudah siap diekspor ke PDF.'
        : 'Isi minimal satu bagian pengalaman, proyek, atau pendidikan.',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const structureScore = Math.round((passedCount / checks.length) * 100);

  const overallScore =
    jdKeywords.length > 0
      ? Math.round(keywordScore * 0.65 + structureScore * 0.35)
      : structureScore;

  const suggestions: string[] = [];
  if (jdKeywords.length === 0) {
    suggestions.push('Tempel deskripsi lowongan (Job Description) di atas agar sistem bisa menghitung skor kecocokan keyword secara akurat.');
  } else if (missingKeywords.length > 0) {
    suggestions.push(
      `Pertimbangkan memasukkan keyword yang memang kamu kuasai: ${missingKeywords.slice(0, 6).join(', ')}.`
    );
  }
  for (const c of checks) {
    if (!c.passed) {
      suggestions.push(c.detail);
    }
  }

  return {
    overallScore,
    keywordScore,
    structureScore,
    matchedKeywords,
    missingKeywords,
    checks,
    suggestions,
  };
}
