import type { CVData } from '../types/cv';

export const createEmptyCV = (id = 'cv-blank'): CVData => ({
  id,
  title: 'CV Baru',
  language: 'en',
  template: 'classic-ats',
  personal: {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    portfolio: '',
    summary: '',
  },
  experiences: [],
  education: [],
  projects: [],
  skills: [],
  certifications: [],
  updatedAt: new Date().toISOString(),
});

export const SAMPLE_CV_EN: CVData = {
  id: 'cv-sample-1',
  title: 'Contoh Draft: Software & Product',
  language: 'en',
  template: 'classic-ats',
  personal: {
    fullName: 'Raka Pratama',
    headline: 'Final-Year Computer Science Student | Frontend & Product Enthusiast',
    email: 'raka.pratama@example.com',
    phone: '+62 812-3456-7890',
    location: 'Jakarta, Indonesia',
    linkedin: 'linkedin.com/in/rakapratama',
    portfolio: 'rakapratama.dev',
    summary:
      'Computer Science undergraduate with hands-on experience building responsive web applications using React, TypeScript, and SQL. Focused on clean user flows, measurable performance gains, and cross-functional collaboration.',
  },
  experiences: [
    {
      id: 'exp-1',
      role: 'Frontend Developer Intern',
      company: 'PT Solusi Digital Nusantara',
      location: 'Jakarta, Indonesia',
      startDate: 'Feb 2026',
      endDate: 'Aug 2026',
      bullets: [
        'Built reusable dashboard components in React and TypeScript, reducing form completion time by 28% across 3 internal tools.',
        'Integrated REST API endpoints with optimistic UI states and clear error handling for 1,200+ weekly active users.',
        'Collaborated with 2 product designers and 4 backend engineers in bi-weekly Agile sprints to ship checkout improvements.',
      ],
    },
    {
      id: 'exp-2',
      role: 'Head of Event Operations',
      company: 'TechFest Campus Committee',
      location: 'Tangerang, Indonesia',
      startDate: 'Aug 2025',
      endDate: 'Dec 2025',
      bullets: [
        'Coordinated a 15-member operations team to deliver a 2-day technology seminar attended by 450+ students.',
        'Managed event budget of Rp45,000,000 and negotiated vendor pricing, achieving 12% cost savings.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'Universitas Nusantara',
      degree: 'B.Sc. in Computer Science',
      gpa: '3.78 / 4.00',
      startDate: 'Sep 2023',
      endDate: 'Expected Jul 2027',
      highlights: 'Relevant Coursework: Data Structures, Software Engineering, Database Systems, Human-Computer Interaction.',
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'WarungKasir Web App',
      role: 'Fullstack Developer',
      link: 'github.com/rakapratama/warungkasir',
      period: 'Jan 2026 - Mar 2026',
      description:
        'Developed a lightweight POS and WhatsApp order catalog for 5 local F&B merchants using React, Tailwind CSS, and Supabase.',
    },
  ],
  skills: [
    'TypeScript',
    'React',
    'Next.js',
    'Tailwind CSS',
    'SQL',
    'REST API',
    'Git',
    'Figma',
    'Agile / Scrum',
    'English (Professional)',
  ],
  certifications: [
    'Google UX Design Certificate (2025)',
    'AWS Cloud Practitioner Essentials (2026)',
  ],
  updatedAt: new Date().toISOString(),
};

export const SAMPLE_JOB_DESCRIPTION = `We are looking for a Junior Frontend Engineer / Software Engineer Intern to join our product team in Jakarta.

Responsibilities:
- Build and maintain responsive web interfaces using React, TypeScript, and Tailwind CSS.
- Collaborate with product managers, UI/UX designers (Figma), and backend engineers to integrate REST APIs.
- Optimize web performance, accessibility, and cross-browser compatibility.
- Write clean, maintainable code using Git in an Agile/Scrum environment.

Requirements:
- Final-year student or fresh graduate in Computer Science, Information Systems, or related field.
- Solid understanding of JavaScript, TypeScript, React, HTML, CSS, and SQL basics.
- Experience with Next.js, unit testing, or CI/CD is a strong plus.
- Strong problem-solving and communication skills in Bahasa Indonesia and English.`;

export const ROLE_JD_PRESETS: Array<{ id: string; label: string; company: string; role: string; jd: string }> = [
  {
    id: 'frontend',
    label: 'Frontend Engineer',
    company: 'PT Teknologi Nusantara',
    role: 'Junior Frontend Engineer',
    jd: SAMPLE_JOB_DESCRIPTION,
  },
  {
    id: 'data-analyst',
    label: 'Data Analyst',
    company: 'PT FinTech Karya Bersama',
    role: 'Junior Data Analyst',
    jd: `We are hiring a Junior Data Analyst to support business intelligence and product analytics.
Responsibilities:
- Extract, clean, and analyze datasets using SQL, Python, and Excel.
- Build interactive dashboards in Tableau or Power BI for stakeholders.
- Track KPIs, funnel conversion, and retention metrics with clear problem-solving insights.
Requirements:
- Experience with SQL, Python, Excel, data analysis, and Tableau or Power BI.
- Strong communication skills in Bahasa Indonesia and English.`,
  },
  {
    id: 'ui-ux',
    label: 'UI/UX Designer',
    company: 'Studio Produk Digital ID',
    role: 'Product / UI/UX Designer',
    jd: `Looking for a UI/UX Designer to craft accessible web and mobile products.
Responsibilities:
- Conduct user research, wireframing, and interactive prototyping in Figma.
- Collaborate with frontend engineers on design systems, accessibility, and responsive layouts.
Requirements:
- Portfolio demonstrating UI/UX design, Figma, usability testing, and Agile collaboration.
- Strong visual communication and problem-solving skills.`,
  },
  {
    id: 'marketing',
    label: 'Digital Marketing',
    company: 'Brand Lokal Kreatif',
    role: 'Digital Marketing Specialist',
    jd: `Dicari Digital Marketing Specialist untuk mengelola kampanye pertumbuhan digital.
Tanggung Jawab:
- Merencanakan strategi digital marketing, SEO, SEM, dan social media campaign.
- Menganalisis performa kampanye memakai Google Analytics dan Excel.
- Menulis copywriting yang menarik untuk landing page dan content marketing.
Kualifikasi:
- Paham digital marketing, SEO, SEM, copywriting, Google Analytics, dan social media.`,
  },
];
