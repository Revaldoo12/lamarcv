import React from 'react';
import { Document, Font, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { CVData, FontScale, TemplateId } from '../types/cv';

const fontBase =
  typeof window !== 'undefined'
    ? new URL('fonts/', window.location.href.replace(/#.*$/, '')).toString()
    : '/fonts/';

Font.register({
  family: 'PlusJakartaSans',
  fonts: [
    { src: `${fontBase}PlusJakartaSans-Regular.ttf`, fontWeight: 400, fontStyle: 'normal' },
    { src: `${fontBase}PlusJakartaSans-Bold.ttf`, fontWeight: 700, fontStyle: 'normal' },
    { src: `${fontBase}PlusJakartaSans-Italic.ttf`, fontWeight: 400, fontStyle: 'italic' },
  ],
});

Font.register({
  family: 'Lora',
  fonts: [
    { src: `${fontBase}Lora-Regular.ttf`, fontWeight: 400, fontStyle: 'normal' },
    { src: `${fontBase}Lora-Bold.ttf`, fontWeight: 700, fontStyle: 'normal' },
    { src: `${fontBase}Lora-Italic.ttf`, fontWeight: 400, fontStyle: 'italic' },
  ],
});

const LABELS = {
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

const createStyles = (template: TemplateId, fontScale: FontScale = 'standard') => {
  const isClassic = template === 'classic-ats';
  const isCompact = template === 'executive-compact' || fontScale === 'compact';
  const isRelaxed = fontScale === 'relaxed' && template !== 'executive-compact';

  const baseFontSize = isCompact ? 9.1 : isRelaxed ? 10.6 : 10;
  const baseLineHeight = isCompact ? 1.34 : isRelaxed ? 1.52 : 1.44;
  const family = isClassic ? 'Lora' : 'PlusJakartaSans';

  return StyleSheet.create({
    page: {
      paddingTop: isCompact ? 26 : isRelaxed ? 40 : 36,
      paddingBottom: isCompact ? 34 : 42,
      paddingHorizontal: isCompact ? 30 : 40,
      fontFamily: family,
      fontSize: baseFontSize,
      lineHeight: baseLineHeight,
      color: '#18181B',
    },
    header: {
      textAlign: isClassic ? 'center' : 'left',
      borderBottomWidth: isClassic ? 1 : 1.5,
      borderBottomColor: isClassic || isCompact ? '#18181B' : '#0F5132',
      paddingBottom: isCompact ? 6 : 8,
      marginBottom: isCompact ? 8 : 12,
    },
    photoHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      borderBottomWidth: 1.5,
      borderBottomColor: '#0F5132',
      paddingBottom: 10,
      marginBottom: 12,
    },
    photoHeaderInfo: {
      flex: 1,
      paddingRight: 14,
    },
    photoBox: {
      width: 60,
      height: 78,
      objectFit: 'cover',
      borderWidth: 0.75,
      borderColor: '#D4D4D8',
    },
    name: {
      fontSize: isCompact ? 15.5 : 18,
      fontWeight: 700,
      color: isClassic || isCompact ? '#111827' : '#0F5132',
      marginBottom: 2,
    },
    headline: {
      fontSize: isCompact ? 9.5 : 10,
      color: '#3F3F46',
      marginBottom: isCompact ? 2 : 4,
    },
    contact: {
      fontSize: isCompact ? 8.5 : 9,
      color: '#52525B',
    },
    section: {
      marginBottom: isCompact ? 8 : 11,
    },
    sectionTitle: {
      fontSize: isCompact ? 9.2 : 10,
      fontWeight: 700,
      color: isClassic || isCompact ? '#18181B' : '#0F5132',
      borderBottomWidth: isClassic || isCompact ? 0.6 : 0,
      borderBottomColor: isCompact ? '#18181B' : '#D4D4D8',
      paddingBottom: isClassic || isCompact ? 2 : 0,
      marginBottom: isCompact ? 4 : 5,
      letterSpacing: 0.6,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
    },
    bold: {
      fontWeight: 700,
    },
    italic: {
      fontStyle: 'italic',
      fontSize: isCompact ? 8.5 : 9,
      color: '#52525B',
    },
    muted: {
      fontSize: isCompact ? 8.5 : 9,
      color: '#52525B',
    },
    itemBlock: {
      marginBottom: isCompact ? 5 : 7,
    },
    bulletRow: {
      flexDirection: 'row',
      marginTop: isCompact ? 1.5 : 2,
      paddingLeft: 6,
    },
    bulletDot: {
      width: 10,
      fontSize: isCompact ? 9.2 : 10,
    },
    bulletText: {
      flex: 1,
    },
    watermark: {
      position: 'absolute',
      bottom: 16,
      left: 36,
      right: 36,
      textAlign: 'center',
      fontSize: 8,
      color: '#71717A',
      borderTopWidth: 0.5,
      borderTopColor: '#D4D4D8',
      paddingTop: 4,
    },
  });
};

export const CVPdfDocument: React.FC<{ cv: CVData; isPro: boolean }> = ({ cv, isPro }) => {
  const t = LABELS[cv.language];
  const styles = createStyles(cv.template, cv.fontScale || 'standard');

  const contactLine = [
    cv.personal.location,
    cv.personal.phone,
    cv.personal.email,
    cv.personal.linkedin,
    cv.personal.portfolio,
  ]
    .filter((v) => v && v.trim().length > 0)
    .join('  |  ');

  return (
    <Document title={`${cv.personal.fullName || 'CV'} - LamarCV`}>
      <Page size="A4" style={styles.page}>
        {cv.template === 'local-photo' ? (
          <View style={styles.photoHeaderRow}>
            <View style={styles.photoHeaderInfo}>
              <Text style={styles.name}>{cv.personal.fullName || 'Nama Lengkap Anda'}</Text>
              {cv.personal.headline ? <Text style={styles.headline}>{cv.personal.headline}</Text> : null}
              {contactLine ? <Text style={styles.contact}>{contactLine}</Text> : null}
            </View>
            {cv.personal.photoDataUrl ? (
              <Image src={cv.personal.photoDataUrl} style={styles.photoBox} />
            ) : null}
          </View>
        ) : (
          <View style={styles.header}>
            <Text style={styles.name}>{cv.personal.fullName || 'Nama Lengkap Anda'}</Text>
            {cv.personal.headline ? <Text style={styles.headline}>{cv.personal.headline}</Text> : null}
            {contactLine ? <Text style={styles.contact}>{contactLine}</Text> : null}
          </View>
        )}

        {cv.personal.summary.trim() ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.summary}</Text>
            <Text>{cv.personal.summary}</Text>
          </View>
        ) : null}

        {cv.experiences.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.experience}</Text>
            {cv.experiences.map((exp) => (
              <View key={exp.id} style={styles.itemBlock}>
                <View style={styles.rowBetween}>
                  <Text>
                    <Text style={styles.bold}>{exp.role}</Text>
                    {exp.company ? `, ${exp.company}` : ''}
                  </Text>
                  <Text style={styles.muted}>
                    {[exp.startDate, exp.endDate].filter(Boolean).join(' - ')}
                  </Text>
                </View>
                {exp.location ? <Text style={styles.italic}>{exp.location}</Text> : null}
                {exp.bullets
                  .filter((b) => b.trim())
                  .map((bullet, idx) => (
                    <View key={idx} style={styles.bulletRow}>
                      <Text style={styles.bulletDot}>•</Text>
                      <Text style={styles.bulletText}>{bullet}</Text>
                    </View>
                  ))}
              </View>
            ))}
          </View>
        ) : null}

        {cv.education.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.education}</Text>
            {cv.education.map((edu) => (
              <View key={edu.id} style={styles.itemBlock}>
                <View style={styles.rowBetween}>
                  <Text style={styles.bold}>{edu.institution}</Text>
                  <Text style={styles.muted}>
                    {[edu.startDate, edu.endDate].filter(Boolean).join(' - ')}
                  </Text>
                </View>
                <Text>
                  {edu.degree}
                  {edu.gpa ? ` (${t.gpa}: ${edu.gpa})` : ''}
                </Text>
                {edu.highlights ? <Text style={styles.muted}>{edu.highlights}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}

        {cv.projects.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.projects}</Text>
            {cv.projects.map((proj) => (
              <View key={proj.id} style={styles.itemBlock}>
                <View style={styles.rowBetween}>
                  <Text>
                    <Text style={styles.bold}>{proj.name}</Text>
                    {proj.role ? ` | ${proj.role}` : ''}
                  </Text>
                  <Text style={styles.muted}>{proj.period}</Text>
                </View>
                {proj.link ? <Text style={styles.muted}>{proj.link}</Text> : null}
                {proj.description ? <Text>{proj.description}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}

        {cv.skills.filter((s) => s.trim()).length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.skills}</Text>
            <Text>{cv.skills.filter((s) => s.trim()).join(', ')}</Text>
          </View>
        ) : null}

        {cv.certifications.filter((c) => c.trim()).length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.certifications}</Text>
            {cv.certifications
              .filter((c) => c.trim())
              .map((cert, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Text style={styles.bulletDot}>•</Text>
                  <Text style={styles.bulletText}>{cert}</Text>
                </View>
              ))}
          </View>
        ) : null}

        {!isPro ? (
          <Text style={styles.watermark}>
            Dibuat dengan LamarCV (Versi Gratis) - Upgrade ke Pro untuk ekspor PDF bebas watermark
          </Text>
        ) : null}
      </Page>
    </Document>
  );
};

const clStyles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 48,
    paddingHorizontal: 50,
    fontFamily: 'PlusJakartaSans',
    fontSize: 10.5,
    lineHeight: 1.6,
    color: '#18181B',
  },
  title: {
    fontSize: 15,
    fontWeight: 700,
    color: '#0F5132',
    marginBottom: 4,
  },
  meta: {
    fontSize: 9.5,
    color: '#52525B',
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E4E1D8',
  },
  paragraph: {
    marginBottom: 12,
  },
  watermark: {
    position: 'absolute',
    bottom: 20,
    left: 50,
    right: 50,
    textAlign: 'center',
    fontSize: 8,
    color: '#71717A',
  },
});

export const CoverLetterPdfDocument: React.FC<{
  fullName: string;
  contactLine: string;
  content: string;
  isPro: boolean;
}> = ({ fullName, contactLine, content, isPro }) => {
  const paragraphs = content.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <Document title={`Cover Letter - ${fullName || 'LamarCV'}`}>
      <Page size="A4" style={clStyles.page}>
        <Text style={clStyles.title}>{fullName || 'Cover Letter'}</Text>
        {contactLine ? <Text style={clStyles.meta}>{contactLine}</Text> : null}
        {paragraphs.map((p, idx) => (
          <Text key={idx} style={clStyles.paragraph}>
            {p}
          </Text>
        ))}
        {!isPro ? (
          <Text style={clStyles.watermark}>Dibuat dengan LamarCV (Versi Gratis)</Text>
        ) : null}
      </Page>
    </Document>
  );
};
