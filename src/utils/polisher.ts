import { CVData, CVLanguage, CoverLetterInput } from '../types/cv';

const PHRASE_MAP_EN: Array<[RegExp, string]> = [
  [/\b(bikin|membuat|buat)\b/gi, 'Developed'],
  [/\b(ngurus|mengurus|atur|mengatur|pegang)\b/gi, 'Managed'],
  [/\b(bantu|membantu)\b/gi, 'Supported'],
  [/\b(jualan|menjual|jual)\b/gi, 'Drove sales for'],
  [/\b(ngajar|mengajar|ajar)\b/gi, 'Instructed'],
  [/\b(desain|mendesain)\b/gi, 'Designed'],
  [/\b(analisis|menganalisis|analisa)\b/gi, 'Analyzed'],
  [/\b(koordinasi|mengkoordinasi)\b/gi, 'Coordinated'],
  [/\b(sosmed|media sosial)\b/gi, 'social media channels'],
  [/\b(uang|keuangan|duit|anggaran)\b/gi, 'budget and financial reporting'],
  [/\b(acara|kegiatan)\b/gi, 'event operations'],
  [/\b(web|website)\b/gi, 'responsive web applications'],
  [/\b(tim|kelompok)\b/gi, 'cross-functional team'],
  [/\b(pelanggan|pembeli|konsumen)\b/gi, 'customers'],
  [/\b(kampus|organisasi)\b/gi, 'campus organization'],
];

const PHRASE_MAP_ID: Array<[RegExp, string]> = [
  [/\b(bikin|buat)\b/gi, 'Mengembangkan'],
  [/\b(ngurus|atur|pegang)\b/gi, 'Mengelola'],
  [/\b(bantu)\b/gi, 'Mendukung'],
  [/\b(jualan|jual)\b/gi, 'Meningkatkan penjualan'],
  [/\b(ngajar|ajar)\b/gi, 'Mengajar'],
  [/\b(sosmed)\b/gi, 'media sosial'],
  [/\b(duit|uang)\b/gi, 'anggaran keuangan'],
  [/\b(kerja bareng|bareng)\b/gi, 'berkolaborasi dengan'],
];

function localPolishBullet(raw: string, targetLang: CVLanguage): string {
  const cleaned = raw.trim().replace(/^[-•*]\s*/, '');
  if (!cleaned) return '';

  let result = cleaned;
  const map = targetLang === 'en' ? PHRASE_MAP_EN : PHRASE_MAP_ID;
  for (const [pattern, replacement] of map) {
    result = result.replace(pattern, replacement);
  }

  result = result.replace(/\s+/g, ' ').trim();
  // Ensure starts with an uppercase strong verb
  const startsWithVerb =
    targetLang === 'en'
      ? /^(Built|Developed|Managed|Supported|Drove|Instructed|Designed|Analyzed|Coordinated|Led|Delivered|Improved|Optimized|Implemented|Created|Streamlined)/i.test(result)
      : /^(Mengembangkan|Mengelola|Mendukung|Meningkatkan|Mengajar|Merancang|Menganalisis|Mengkoordinasikan|Memimpin|Membangun|Mengoptimalkan)/i.test(result);

  if (!startsWithVerb) {
    const prefix = targetLang === 'en' ? 'Delivered and managed' : 'Melaksanakan dan mengelola';
    const lowered = result.charAt(0).toLowerCase() + result.slice(1);
    result = `${prefix} ${lowered}`;
  } else {
    result = result.charAt(0).toUpperCase() + result.slice(1);
  }

  // Add gentle metric hint if no numbers exist
  if (!/\d/.test(result)) {
    result =
      targetLang === 'en'
        ? `${result.replace(/\.$/, '')}, achieving measurable improvements in quality and turnaround time.`
        : `${result.replace(/\.$/, '')} dengan hasil yang terukur dan tepat waktu.`;
  } else if (!result.endsWith('.')) {
    result = `${result}.`;
  }

  return result;
}

export async function polishBulletPoint(
  rawText: string,
  targetLang: CVLanguage,
  geminiApiKey?: string
): Promise<{ text: string; source: 'server' | 'gemini' | 'local' }> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { text: '', source: 'local' };
  }

  // 1. Production server proxy (/api/polish) when enabled in deployment
  const useServerAi =
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string> }).env?.VITE_USE_SERVER_AI === 'true';

  if (useServerAi) {
    try {
      const res = await fetch('/api/polish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, language: targetLang }),
      });
      if (res.ok) {
        const data = (await res.json()) as { text?: string };
        if (data.text) {
          return { text: data.text, source: 'server' };
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  // 2. Optional user-supplied session Gemini API key
  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const langLabel = targetLang === 'en' ? 'professional English' : 'Bahasa Indonesia profesional';
      const prompt = `Rewrite this resume bullet point into ONE concise, ATS-friendly bullet point in ${langLabel}. Start with a strong action verb, keep it factual, do not invent fake numbers, and return ONLY the single rewritten sentence without bullet symbols or markdown:\n\n"${trimmed}"`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const generated: string | undefined =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (generated) {
          return {
            text: generated.replace(/^[-•*]\s*/, '').replace(/^"|"$/g, ''),
            source: 'gemini',
          };
        }
      }
    } catch {
      // Fall back cleanly to local deterministic polisher
    }
  }

  return {
    text: localPolishBullet(trimmed, targetLang),
    source: 'local',
  };
}

export function generateCoverLetterLocal(cv: CVData, input: CoverLetterInput, matchedKeywords: string[]): string {
  const name = cv.personal.fullName.trim() || '[Nama Lengkap Anda]';
  const role = input.targetRole.trim() || cv.personal.headline.trim() || '[Posisi yang Dilamar]';
  const company = input.companyName.trim() || '[Nama Perusahaan]';
  const manager = input.hiringManager.trim() || (input.language === 'en' ? 'Hiring Team' : 'Tim Rekrutmen');
  const topSkills = (matchedKeywords.length > 0 ? matchedKeywords : cv.skills).slice(0, 5);
  const skillsText = topSkills.length > 0 ? topSkills.join(', ') : (input.language === 'en' ? 'relevant technical and analytical skills' : 'keahlian teknis dan kolaborasi tim');

  const latestExp = cv.experiences[0];
  const latestEdu = cv.education[0];
  const highlightBullet = latestExp?.bullets.find((b) => b.trim().length > 0);

  if (input.language === 'en') {
    const opening =
      input.tone === 'direct'
        ? `I am writing to apply for the ${role} position at ${company}. With practical experience in ${skillsText}, I am eager to contribute immediately to your team.`
        : `I am pleased to submit my application for the ${role} role at ${company}. After reviewing your job description, I believe my background in ${skillsText} aligns closely with the priorities of this position.`;

    const bodyExp = latestExp
      ? `Most recently, as ${latestExp.role} at ${latestExp.company}, I focused on delivering tangible outcomes. ${highlightBullet ? `Specifically, I ${highlightBullet.charAt(0).toLowerCase() + highlightBullet.slice(1)}` : ''}`
      : latestEdu
        ? `Through my academic training in ${latestEdu.degree} at ${latestEdu.institution}, I have built strong foundations in ${skillsText} and applied them across hands-on projects.`
        : `Throughout my recent projects and training, I have developed reliable execution habits in ${skillsText}.`;

    const closing = `I would welcome the opportunity to discuss how my skills and work ethic can support ${company}. Thank you for your time and consideration.`;

    return `Dear ${manager},\n\n${opening}\n\n${bodyExp}\n\n${closing}\n\nSincerely,\n${name}\n${[cv.personal.email, cv.personal.phone].filter(Boolean).join(' | ')}`;
  }

  const openingId =
    input.tone === 'direct'
      ? `Dengan surat ini, saya mengajukan lamaran untuk posisi ${role} di ${company}. Bekal pengalaman saya di bidang ${skillsText} membuat saya siap berkontribusi secara efektif di tim Anda.`
      : `Saya bermaksud mengajukan lamaran untuk posisi ${role} di ${company}. Berdasarkan kualifikasi yang dibutuhkan, latar belakang dan kompetensi saya pada ${skillsText} sangat relevan untuk mendukung target tim Anda.`;

  const bodyId = latestExp
    ? `Pada pengalaman terakhir sebagai ${latestExp.role} di ${latestExp.company}, saya terbiasa bekerja secara terstruktur dan berorientasi pada hasil. ${highlightBullet ? `Salah satu kontribusi utama saya adalah: ${highlightBullet}` : ''}`
    : latestEdu
      ? `Selama menempuh pendidikan ${latestEdu.degree} di ${latestEdu.institution}, saya aktif mengasah kemampuan di bidang ${skillsText} melalui berbagai proyek praktis.`
      : `Melalui berbagai proyek yang telah saya kerjakan, saya terbiasa menerapkan ${skillsText} untuk menyelesaikan masalah secara terukur.`;

  const closingId = `Besar harapan saya untuk dapat berdiskusi lebih lanjut pada tahap wawancara mengenai kontribusi yang dapat saya berikan di ${company}. Terima kasih atas waktu dan perhatian Bapak/Ibu.`;

  return `Kepada Yth. ${manager} ${company},\n\n${openingId}\n\n${bodyId}\n\n${closingId}\n\nHormat saya,\n${name}\n${[cv.personal.email, cv.personal.phone].filter(Boolean).join(' | ')}`;
}
