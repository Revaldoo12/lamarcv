import type { ATSReport, CVData, CVLanguage } from '../types/cv';

export interface InterviewQuestionItem {
  id: string;
  category: string;
  question: string;
  whyAsked: string;
  starGuide: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
}

export function generateInterviewPrep(
  cv: CVData,
  report: ATSReport,
  targetRole: string,
  companyName: string,
  lang: CVLanguage
): InterviewQuestionItem[] {
  const role = targetRole.trim() || cv.personal.headline.trim() || (lang === 'en' ? 'this position' : 'posisi ini');
  const company = companyName.trim() || (lang === 'en' ? 'the company' : 'perusahaan ini');
  const latestExp = cv.experiences[0];
  const latestProj = cv.projects[0];
  const topMatched = report.matchedKeywords.slice(0, 3);
  const topMissing = report.missingKeywords.slice(0, 2);

  if (lang === 'en') {
    return [
      {
        id: 'q-intro',
        category: 'Opening',
        question: `Walk me through your background and why you are interested in the ${role} role at ${company}.`,
        whyAsked: 'Tests communication clarity and how well your past work connects to this specific role.',
        starGuide: {
          situation: `Start with your current profile (${cv.personal.headline || 'your academic/work background'}).`,
          task: `Highlight your focus areas in ${topMatched.join(', ') || cv.skills.slice(0, 3).join(', ') || 'your core skills'}.`,
          action: latestExp
            ? `Reference your key work as ${latestExp.role} at ${latestExp.company}.`
            : 'Mention a concrete hands-on project that proves your readiness.',
          result: `Connect directly to what ${company} needs in the job description.`,
        },
      },
      {
        id: 'q-exp',
        category: 'Behavioral (STAR)',
        question: latestExp
          ? `Tell me about the most impactful result you achieved as ${latestExp.role} at ${latestExp.company}.`
          : 'Tell me about a challenging project you completed and how you handled obstacles.',
        whyAsked: 'Verifies that the bullet points on your CV reflect genuine ownership and measurable impact.',
        starGuide: {
          situation: latestExp
            ? `Describe the context at ${latestExp.company} (${latestExp.startDate || 'recent period'}).`
            : `Set the context for ${latestProj?.name || 'your main project'}.`,
          task: 'State the exact problem, deadline, or target metric you were responsible for.',
          action: latestExp?.bullets[0]
            ? `Explain step-by-step how you executed: "${latestExp.bullets[0]}"`
            : 'Walk through the specific tools and decisions you personally made.',
          result: 'Close with a concrete number (time saved, users reached, or cost reduced).',
        },
      },
      {
        id: 'q-tech',
        category: 'Technical / Role Fit',
        question: `How have you applied ${topMatched[0] || cv.skills[0] || 'your core technical skill'} in a real project, and what trade-offs did you face?`,
        whyAsked: 'Separates surface-level keyword listing from practical hands-on experience.',
        starGuide: {
          situation: `Pick a concrete deliverable from ${latestProj?.name || latestExp?.company || 'your recent work'}.`,
          task: 'Explain why that specific tool or method was chosen over alternatives.',
          action: 'Detail one bug, bottleneck, or constraint you solved while building it.',
          result: 'Share what worked well and what you would improve next time.',
        },
      },
      {
        id: 'q-gap',
        category: 'Skill Gap & Learning',
        question:
          topMissing.length > 0
            ? `This role mentions ${topMissing.join(' and ')}, which is not emphasized on your CV. How would you ramp up quickly?`
            : 'Tell me about a time you had to learn an unfamiliar tool or workflow under a tight deadline.',
        whyAsked: 'Evaluates honesty, self-awareness, and learning speed when requirements are new.',
        starGuide: {
          situation: 'Acknowledge honestly what you know today without bluffing.',
          task: 'Connect it to an adjacent skill you already master from your CV.',
          action: 'Give a concrete 2-week ramp-up plan (official docs, small prototype, pairing with team).',
          result: 'Share a past example where you picked up a new tool quickly and shipped on time.',
        },
      },
      {
        id: 'q-collab',
        category: 'Teamwork',
        question: 'Describe a disagreement or miscommunication with a teammate or stakeholder and how you resolved it.',
        whyAsked: 'Checks whether you can collaborate constructively in cross-functional teams.',
        starGuide: {
          situation: 'Pick a real coordination moment (campus org, internship, or group project).',
          task: 'Clarify both sides of the disagreement neutrally without blaming anyone.',
          action: 'Explain how you listened, used data or user impact, and aligned on a solution.',
          result: 'Highlight the final outcome and how the working relationship improved.',
        },
      },
    ];
  }

  return [
    {
      id: 'q-intro',
      category: 'Pembuka HR',
      question: `Ceritakan secara singkat latar belakang kamu dan kenapa tertarik melamar posisi ${role} di ${company}.`,
      whyAsked: 'Mengukur kejelasan komunikasi dan relevansi profil kamu dengan kebutuhan posisi ini.',
      starGuide: {
        situation: `Mulai dari profil saat ini (${cv.personal.headline || 'latar belakang pendidikan/pengalaman'}).`,
        task: `Sorot 2 sampai 3 keahlian utama yang cocok: ${topMatched.join(', ') || cv.skills.slice(0, 3).join(', ') || 'keahlian inti di CV'}.`,
        action: latestExp
          ? `Singgung kontribusi nyata saat menjadi ${latestExp.role} di ${latestExp.company}.`
          : 'Ceritakan satu proyek nyata yang membuktikan kesiapan kerja kamu.',
        result: `Tutup dengan alasan spesifik kenapa kamu ingin berkontribusi di ${company}.`,
      },
    },
    {
      id: 'q-exp',
      category: 'Behavioral (STAR)',
      question: latestExp
        ? `Dari pengalaman sebagai ${latestExp.role} di ${latestExp.company}, pencapaian mana yang paling kamu banggakan dan bagaimana prosesnya?`
        : 'Ceritakan satu proyek paling menantang yang pernah kamu kerjakan dan bagaimana kamu menyelesaikannya.',
      whyAsked: 'Memastikan poin pencapaian di CV benar-benar hasil kerja nyata, bukan sekadar tulisan.',
      starGuide: {
        situation: latestExp
          ? `Jelaskan konteks tim atau masalah di ${latestExp.company}.`
          : `Jelaskan latar belakang proyek ${latestProj?.name || 'utama kamu'}.`,
        task: 'Sebutkan target atau tanggung jawab spesifik yang kamu pegang sendiri.',
        action: latestExp?.bullets[0]
          ? `Uraikan langkah konkret di balik poin ini: "${latestExp.bullets[0]}"`
          : 'Jelaskan metode, alat, dan keputusan teknis yang kamu ambil.',
        result: 'Tutup dengan angka dampak yang jelas (efisiensi waktu, jumlah pengguna, atau penghematan biaya).',
      },
    },
    {
      id: 'q-tech',
      category: 'Teknis / User Interview',
      question: `Bagaimana kamu menerapkan ${topMatched[0] || cv.skills[0] || 'keahlian utamamu'} di proyek nyata, dan kendala apa yang sempat muncul?`,
      whyAsked: 'Membedakan kandidat yang hanya mencantumkan keyword dengan yang benar-benar pernah praktik.',
      starGuide: {
        situation: `Ambil contoh nyata dari ${latestProj?.name || latestExp?.company || 'proyek terbaru'}.`,
        task: 'Jelaskan alasan memilih pendekatan atau teknologi tersebut.',
        action: 'Ceritakan satu bug, hambatan data, atau revisi penting yang kamu selesaikan.',
        result: 'Sebutkan hasil akhirnya dan pelajaran yang kamu ambil.',
      },
    },
    {
      id: 'q-gap',
      category: 'Celah Skill & Adaptasi',
      question:
        topMissing.length > 0
          ? `Lowongan ini menyebut ${topMissing.join(' dan ')} yang belum terlalu menonjol di CV kamu. Bagaimana caramu beradaptasi cepat?`
          : 'Ceritakan pengalaman saat kamu harus mempelajari alat atau proses baru dalam waktu singkat.',
      whyAsked: 'Menilai kejujuran, kesadaran diri, dan kecepatan belajar saat menghadapi hal baru.',
      starGuide: {
        situation: 'Jawab jujur tanpa mengada-ada soal level penguasaan saat ini.',
        task: 'Hubungkan dengan skill serupa yang sudah kamu kuasai di CV.',
        action: 'Jelaskan rencana belajar konkret dalam 1 sampai 2 minggu pertama (dokumentasi, proyek kecil, diskusi tim).',
        result: 'Berikan bukti masa lalu saat kamu berhasil mengejar materi baru dan tetap tepat waktu.',
      },
    },
    {
      id: 'q-collab',
      category: 'Kolaborasi Tim',
      question: 'Pernahkah terjadi perbedaan pendapat dengan rekan tim atau atasan? Bagaimana kamu menyelesaikannya?',
      whyAsked: 'Mengukur kedewasaan kerja sama di lingkungan tim lintas divisi.',
      starGuide: {
        situation: 'Pilih contoh nyata dari magang, kepanitiaan, atau proyek kuliah.',
        task: 'Jelaskan perbedaan sudut pandang secara netral tanpa menyalahkan pihak lain.',
        action: 'Ceritakan bagaimana kamu mendengarkan masukan dan mengambil keputusan berbasis data/tujuan bersama.',
        result: 'Tekankan hasil akhir proyek dan hubungan kerja yang tetap baik.',
      },
    },
  ];
}

export function formatInterviewPrepText(items: InterviewQuestionItem[], role: string, company: string): string {
  const header = `PANDUAN PERSIAPAN INTERVIEW (METODE STAR)\nPosisi: ${role || '-'} | Perusahaan: ${company || '-'}\n${'='.repeat(54)}\n`;
  const body = items
    .map(
      (item, idx) =>
        `\n${idx + 1}. [${item.category}] ${item.question}\n   Tujuan HR: ${item.whyAsked}\n   - Situation: ${item.starGuide.situation}\n   - Task: ${item.starGuide.task}\n   - Action: ${item.starGuide.action}\n   - Result: ${item.starGuide.result}`
    )
    .join('\n');
  return `${header}${body}`.trim();
}
