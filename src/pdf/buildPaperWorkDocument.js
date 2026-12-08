import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image, Font } from '@react-pdf/renderer';

const h = React.createElement;

let fontsRegistered = false;

export const registerPaperWorkFonts = ({ arialFontSrc, arialBoldFontSrc }) => {
  if (fontsRegistered) return;
  Font.register({
    family: 'Arial',
    fonts: [
      {
        src: arialFontSrc,
        fontWeight: 'normal',
      },
      {
        src: arialBoldFontSrc,
        fontWeight: 'bold',
      }
    ]
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
};

const sanitizeName = (name) => {
  if (!name) return '';
  return name.replace(/\b(bin|binti|b\.|bt\.)\b/gi, '').replace(/\s+/g, ' ').trim();
};

const sanitizeCoverMeta = (text) => {
  if (!text) return '';
  return text
    .replace(/\bUSIM\b/gi, '')
    .replace(/\bSesi\s+Akademik\b/gi, '')
    .replace(/\s*\([a-zA-Z0-9]+\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const formatDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr) return '';

  const months = [
    'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
    'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'
  ];

  const parseDate = (dateStr) => {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return {
          day: parseInt(parts[2], 10),
          month: parseInt(parts[1], 10) - 1,
          year: parseInt(parts[0], 10)
        };
      }
      return null;
    }
    return {
      day: date.getDate(),
      month: date.getMonth(),
      year: date.getFullYear()
    };
  };

  const start = parseDate(startDateStr);
  if (!start) return startDateStr.toUpperCase();

  if (!endDateStr) {
    return `${start.day} ${months[start.month]} ${start.year}`;
  }

  const end = parseDate(endDateStr);
  if (!end) return `${start.day} ${months[start.month]} ${start.year}`;

  if (start.year === end.year) {
    if (start.month === end.month) {
      if (start.day === end.day) {
        return `${start.day} ${months[start.month]} ${start.year}`;
      }
      return `${start.day} – ${end.day} ${months[start.month]} ${start.year}`;
    }
    return `${start.day} ${months[start.month]} – ${end.day} ${months[end.month]} ${start.year}`;
  }
  return `${start.day} ${months[start.month]} ${start.year} HINGGA ${end.day} ${months[end.month]} ${end.year}`;
};

const formatItineraryTime = (timeStr) => {
  if (!timeStr) return '';

  const cleanStr = timeStr.toLowerCase().trim();
  if (cleanStr.includes('pagi') || cleanStr.includes('tengah') || cleanStr.includes('petang') || cleanStr.includes('malam')) {
    return timeStr.replace(':', '.');
  }

  let hours;
  let minutes;
  const matchColon = timeStr.match(/^(\d{1,2})[:.](\d{2})$/);
  const matchFourDigits = timeStr.match(/^(\d{2})(\d{2})$/);
  const matchSingleHour = timeStr.match(/^(\d{1,2})$/);

  if (matchColon) {
    hours = parseInt(matchColon[1], 10);
    minutes = parseInt(matchColon[2], 10);
  } else if (matchFourDigits) {
    hours = parseInt(matchFourDigits[1], 10);
    minutes = parseInt(matchFourDigits[2], 10);
  } else if (matchSingleHour) {
    hours = parseInt(matchSingleHour[1], 10);
    minutes = 0;
  } else {
    return timeStr;
  }

  let period = 'pagi';
  let displayHours = hours;

  if (hours === 12) {
    period = 'tengah hari';
  } else if (hours > 12 && hours < 19) {
    displayHours = hours - 12;
    period = 'petang';
  } else if (hours >= 19) {
    displayHours = hours - 12;
    period = 'malam';
  } else if (hours === 0) {
    displayHours = 12;
    period = 'tengah malam';
  }

  const minStr = minutes === 0 ? '00' : (minutes < 10 ? '0' + minutes : minutes);
  return `${displayHours}.${minStr} ${period}`;
};

const styles = StyleSheet.create({
  coverPage: {
    fontFamily: 'Arial',
    fontSize: 14,
    lineHeight: 1.15,
    paddingHorizontal: 72,
    paddingVertical: 72,
    alignItems: 'center',
    textAlign: 'center',
    color: '#000000',
  },
  coverTitle: {
    fontSize: 15,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    marginBottom: 50,
    textAlign: 'center',
    textTransform: 'uppercase',
    color: '#000000',
  },
  coverLabel: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 35,
    textTransform: 'uppercase',
    color: '#000000',
  },
  coverLabelCollaborator: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 15,
    textTransform: 'uppercase',
    color: '#000000',
  },
  coverValue: {
    fontSize: 14,
    marginBottom: 10,
    textTransform: 'uppercase',
    color: '#000000',
  },
  bodyPage: {
    fontFamily: 'Arial',
    fontSize: 11,
    lineHeight: 1.15,
    paddingHorizontal: 72,
    paddingVertical: 54,
    textAlign: 'justify',
    color: '#000000',
  },
  bold: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 12,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    marginBottom: 0,
    textAlign: 'center',
    textTransform: 'uppercase',
    color: '#000000',
  },
  horizontalRule: {
    borderBottomWidth: 1.5,
    borderColor: '#000000',
    marginTop: 4,
    marginBottom: 12,
    width: '100%',
  },
  sectionHeader: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 11,
    marginTop: 12,
    marginBottom: 6,
    textTransform: 'uppercase',
    color: '#000000',
  },
  subSectionHeader: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 11,
    marginTop: 10,
    marginBottom: 4,
    color: '#000000',
  },
  paragraph: {
    marginBottom: 8,
    lineHeight: 1.15,
    color: '#000000',
  },
  indent1Body: {
    paddingLeft: 30,
    marginBottom: 6,
    textAlign: 'justify',
    lineHeight: 1.15,
    color: '#000000',
  },
  indent1: {
    paddingLeft: 30,
  },
  indent2: {
    paddingLeft: 60,
  },
  rowContainer: {
    flexDirection: 'row',
    marginBottom: 5,
  },
  bulletCell: {
    width: 32,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    color: '#000000',
  },
  contentCell: {
    flex: 1,
    textAlign: 'justify',
    lineHeight: 1.15,
    color: '#000000',
  },
  colonRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  colonLabel: {
    width: 65,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    color: '#000000',
  },
  colonSeparator: {
    width: 15,
    fontFamily: 'Arial',
    fontWeight: 'bold',
    color: '#000000',
  },
  colonValue: {
    flex: 1,
    color: '#000000',
  },
  table: {
    width: '100%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#000000',
    marginTop: 8,
    marginBottom: 15,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  tableRowLast: {
    flexDirection: 'row',
  },
  tableHeader: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    backgroundColor: '#F2F2F2',
  },
  tableCell: {
    padding: 6,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    fontSize: 10,
    color: '#000000',
  },
  tableCellLast: {
    padding: 6,
    fontSize: 10,
    color: '#000000',
  },
  signatureContainer: {
    marginTop: 20,
    flexDirection: 'column',
  },
  signatureBlock: {
    width: '100%',
    marginBottom: 18,
  },
  signatureLine: {
    marginTop: 45,
    borderTopWidth: 1,
    borderColor: '#000000',
    marginBottom: 4,
    width: '45%',
  },
  centeredContainer: {
    alignItems: 'center',
    textAlign: 'center',
    width: '100%',
  },
  centeredText: {
    textAlign: 'center',
    color: '#000000',
    lineHeight: 1.15,
    fontSize: 11,
  },
  centeredBoldText: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000000',
    lineHeight: 1.15,
    fontSize: 11,
  },
  appendixLabel: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 11,
    alignSelf: 'flex-end',
    marginBottom: 15,
    color: '#000000',
  },
  appendixTitle: {
    fontFamily: 'Arial',
    fontWeight: 'bold',
    fontSize: 12,
    color: '#000000',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});

export const buildPaperWorkDocument = ({ data, usimLogoSrc }) => {
  const totalIncome = data.financials.income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const totalExpenses = data.financials.expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  const itineraryDays = Array.isArray(data.itinerary)
    ? data.itinerary
    : (data.itinerary ? [data.itinerary] : []);

  const uniqueTimeRanges = [...new Set(itineraryDays.map((day) => day?.timeRange?.trim()).filter(Boolean))];
  const summaryTimeRange = uniqueTimeRanges.length === 1 ? uniqueTimeRanges[0] : 'Rujuk Lampiran B';

  const colonRow = (label, value, boldValue = false) =>
    h(
      View,
      { style: styles.colonRow },
      h(Text, { style: styles.colonLabel }, label),
      h(Text, { style: styles.colonSeparator }, ':'),
      h(Text, { style: boldValue ? [styles.colonValue, styles.bold] : styles.colonValue }, value)
    );

  return h(
    Document,
    null,
    // Cover Page
    h(
      Page,
      { size: 'A4', style: styles.coverPage },
      usimLogoSrc ? h(Image, { src: usimLogoSrc, style: { width: 380, alignSelf: 'center' } }) : null,
      h(
        View,
        { style: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' } },
        h(Text, { style: styles.coverTitle }, sanitizeCoverMeta(data.eventMeta.programName)),
        h(Text, { style: styles.coverLabel }, 'TARIKH:'),
        h(Text, { style: styles.coverValue }, formatDateRange(data.eventMeta.startDate, data.eventMeta.endDate).toUpperCase()),
        h(Text, { style: styles.coverLabel }, 'TEMPAT:'),
        h(Text, { style: styles.coverValue }, data.eventMeta.venue),
        h(Text, { style: styles.coverLabel }, 'ANJURAN:'),
        h(Text, { style: styles.coverValue }, sanitizeCoverMeta(data.eventMeta.organizer)),
        data.eventMeta.collaborator
          ? [
              h(Text, { key: 'collab-lbl', style: styles.coverLabelCollaborator }, 'DENGAN KERJASAMA:'),
              h(Text, { key: 'collab-val', style: styles.coverValue }, sanitizeCoverMeta(data.eventMeta.collaborator))
            ]
          : null
      )
    ),

    // Main Document Body
    h(
      Page,
      { size: 'A4', style: styles.bodyPage },
      h(Text, { style: styles.title }, 'KERTAS CADANGAN'),
      h(Text, { style: styles.title }, data.eventMeta.programName),
      h(View, { style: styles.horizontalRule }),

      h(
        View,
        { wrap: false },
        h(Text, { style: styles.sectionHeader }, '1. TUJUAN'),
        h(
          Text,
          { style: styles.indent1Body },
          `Kertas cadangan ini dikemukakan kepada Jawatankuasa Pengurusan Aktiviti MPP untuk perakuan dan kelulusan bagi menganjurkan ${data.eventMeta.programName}.`
        )
      ),

      h(Text, { style: styles.sectionHeader }, '2. LATAR BELAKANG'),
      h(
        View,
        { wrap: false, style: [styles.rowContainer, styles.indent1] },
        h(Text, { style: styles.bulletCell }, '2.1'),
        h(Text, { style: styles.contentCell }, data.proposalDetails.synopsis)
      ),
      ...data.proposalDetails.background.map((bg, idx) =>
        h(
          View,
          { key: `bg-${idx}`, wrap: false, style: [styles.rowContainer, styles.indent1] },
          h(Text, { style: styles.bulletCell }, `2.${idx + 2}`),
          h(Text, { style: styles.contentCell }, bg)
        )
      ),

      h(Text, { style: styles.sectionHeader }, '3. ULASAN PENTADBIRAN'),

      // 3.1 Objectives
      h(
        View,
        { wrap: false },
        h(Text, { style: [styles.subSectionHeader, styles.indent1] }, '3.1 Objektif'),
        data.objectives.length > 0
          ? h(
              View,
              { style: [styles.rowContainer, styles.indent2] },
              h(Text, { style: styles.bulletCell }, '3.1.1'),
              h(Text, { style: styles.contentCell }, data.objectives[0].description || '')
            )
          : null
      ),
      ...data.objectives.slice(1).map((obj, idx) =>
        h(
          View,
          { key: `obj-${idx + 1}`, wrap: false, style: [styles.rowContainer, styles.indent2] },
          h(Text, { style: styles.bulletCell }, `3.1.${idx + 2}`),
          h(Text, { style: styles.contentCell }, obj.description || '')
        )
      ),

      // 3.2 Program Details
      h(
        View,
        { wrap: false },
        h(Text, { style: [styles.subSectionHeader, styles.indent1] }, '3.2 Butiran Program'),
        h(
          View,
          { style: [styles.rowContainer, styles.indent2] },
          h(Text, { style: styles.bulletCell }, '3.2.1'),
          h(
            View,
            { style: { flex: 1 } },
            colonRow('Tarikh', formatDateRange(data.eventMeta.startDate, data.eventMeta.endDate)),
            colonRow('Tempat', data.eventMeta.venue),
            colonRow('Masa', summaryTimeRange),
            colonRow('Peserta', data.eventMeta.pax)
          )
        )
      ),

      // 3.3 Committees
      h(
        View,
        { wrap: false },
        h(Text, { style: [styles.subSectionHeader, styles.indent1] }, '3.3 Jawatankuasa Pelaksana'),
        h(
          View,
          { style: [styles.rowContainer, styles.indent2] },
          h(Text, { style: styles.bulletCell }, '3.3.1'),
          h(Text, { style: styles.contentCell }, 'Sila rujuk Lampiran A.')
        )
      ),

      // 3.4 Itinerary
      h(
        View,
        { wrap: false },
        h(Text, { style: [styles.subSectionHeader, styles.indent1] }, '3.4 Atur Cara'),
        h(
          View,
          { style: [styles.rowContainer, styles.indent2] },
          h(Text, { style: styles.bulletCell }, '3.4.1'),
          h(Text, { style: styles.contentCell }, 'Sila rujuk Lampiran B.')
        )
      ),

      // 3.5 Financials
      h(
        View,
        { wrap: false },
        h(Text, { style: [styles.subSectionHeader, styles.indent1] }, '3.5 Implikasi Kewangan'),
        h(
          View,
          { style: [styles.rowContainer, styles.indent2] },
          h(Text, { style: styles.bulletCell }, '3.5.1'),
          h(Text, { style: styles.contentCell }, 'Sila rujuk Lampiran C.')
        )
      ),

      h(
        View,
        { wrap: false },
        h(Text, { style: styles.sectionHeader }, '4. PERAKUAN'),
        h(
          Text,
          { style: styles.indent1Body },
          `Jawatankuasa Pengurusan Aktiviti MPP dengan hormatnya diminta meneliti kertas kerja ini dan jika dipersetujui meluluskan cadangan menganjurkan ${data.eventMeta.programName} sebagaimana yang dikemukakan.`
        )
      ),

      // Signatures
      h(
        View,
        { wrap: false, style: styles.signatureContainer },
        h(
          View,
          { wrap: false, style: styles.signatureBlock },
          h(Text, { style: styles.bold }, 'Disediakan oleh,'),
          h(View, { style: styles.signatureLine }),
          h(Text, { style: styles.bold }, `(${sanitizeName(data.signatures.preparedBy.name).toUpperCase()})`),
          h(Text, null, data.signatures.preparedBy.role),
          h(Text, null, data.eventMeta.programName),
          h(Text, null, 'Tarikh:')
        ),
        h(
          View,
          { wrap: false, style: styles.signatureBlock },
          h(Text, { style: styles.bold }, 'Disemak oleh,'),
          h(View, { style: styles.signatureLine }),
          h(Text, { style: styles.bold }, `(${sanitizeName(data.signatures.reviewedBy.name).toUpperCase()})`),
          h(Text, null, data.signatures.reviewedBy.role),
          h(Text, null, data.eventMeta.organizer),
          h(Text, null, 'Tarikh:')
        )
      )
    ),

    // Lampiran A - Jawatankuasa
    h(
      Page,
      { size: 'A4', style: styles.bodyPage },
      h(Text, { style: styles.appendixLabel }, 'LAMPIRAN A'),
      h(Text, { style: styles.appendixTitle }, 'JAWATANKUASA PELAKSANA'),
      h(Text, { style: styles.appendixTitle }, data.eventMeta.programName),
      h(View, { style: styles.horizontalRule }),

      h(
        View,
        { style: styles.centeredContainer },
        h(
          View,
          { wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
          h(Text, { style: styles.centeredBoldText }, 'PENAUNG'),
          h(Text, { style: styles.centeredText }, sanitizeName(data.committee.patron.name)),
          h(Text, { style: styles.centeredText }, data.committee.patron.role)
        ),
        h(
          View,
          { wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
          h(Text, { style: styles.centeredBoldText }, 'PENASIHAT'),
          h(Text, { style: styles.centeredText }, sanitizeName(data.committee.advisor.name)),
          h(Text, { style: styles.centeredText }, data.committee.advisor.role),
          data.committee.advisor.pejabat
            ? h(Text, { style: styles.centeredText }, data.committee.advisor.pejabat)
            : null
        ),
        h(
          View,
          { wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
          h(Text, { style: styles.centeredBoldText }, 'PENYELARAS'),
          h(Text, { style: styles.centeredText }, sanitizeName(data.committee.coordinator.name)),
          h(Text, { style: styles.centeredText }, data.committee.coordinator.role),
          data.committee.coordinator.pejabat
            ? h(Text, { style: styles.centeredText }, data.committee.coordinator.pejabat)
            : null
        ),
        h(
          View,
          { wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
          h(Text, { style: styles.centeredBoldText }, 'PENGARAH'),
          h(Text, { style: styles.centeredText }, `${sanitizeName(data.committee.director.name)} (${data.committee.director.matric})`)
        ),
        data.committee.deputyDirector?.name
          ? h(
              View,
              { wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
              h(Text, { style: styles.centeredBoldText }, 'TIMBALAN PENGARAH'),
              h(Text, { style: styles.centeredText }, `${sanitizeName(data.committee.deputyDirector.name)} (${data.committee.deputyDirector.matric})`)
            )
          : null,
        h(
          View,
          { wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
          h(Text, { style: styles.centeredBoldText }, 'SETIAUSAHA'),
          h(Text, { style: styles.centeredText }, `${sanitizeName(data.committee.secretary.name)} (${data.committee.secretary.matric})`)
        ),
        data.committee.treasurer?.name
          ? h(
              View,
              { wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
              h(Text, { style: styles.centeredBoldText }, 'BENDAHARI'),
              h(Text, { style: styles.centeredText }, `${sanitizeName(data.committee.treasurer.name)} (${data.committee.treasurer.matric})`)
            )
          : null,
        ...data.committee.subCommittees.map((sub, idx) =>
          h(
            View,
            { key: `sub-${idx}`, wrap: false, style: { marginBottom: 15, alignItems: 'center' } },
            h(Text, { style: styles.centeredBoldText }, (sub.roleName || '').toUpperCase()),
            ...(sub.members || []).map((m, midx) =>
              h(Text, { key: `m-${midx}`, style: styles.centeredText }, `${sanitizeName(m.name)} (${m.matric})`)
            )
          )
        )
      )
    ),

    // Lampiran B - Tentatif
    h(
      Page,
      { size: 'A4', style: styles.bodyPage },
      h(Text, { style: styles.appendixLabel }, 'LAMPIRAN B'),
      h(Text, { style: styles.appendixTitle }, 'ATUR CARA'),
      h(Text, { style: styles.appendixTitle }, data.eventMeta.programName),
      h(View, { style: styles.horizontalRule }),

      ...itineraryDays.map((day, dayIdx) => {
        const activities = day.activities || [];
        const shouldWrapDay = activities.length > 18;
        return h(
          View,
          {
            key: `day-${dayIdx}`,
            wrap: shouldWrapDay,
            style: dayIdx > 0 ? { marginTop: 15 } : undefined
          },
          h(
            View,
            { wrap: false, minPresenceAhead: 160, style: { marginBottom: 15 } },
            colonRow('TARIKH', (day.date || '').toUpperCase(), true),
            colonRow('MASA', (day.timeRange || '').toUpperCase(), true),
            colonRow('TEMPAT', (day.venue || '').toUpperCase(), true)
          ),
          h(
            View,
            { style: styles.table },
            h(
              View,
              { wrap: false, style: [styles.tableRow, styles.tableHeader] },
              h(Text, { style: [styles.tableCell, styles.bold, { width: '30%', textAlign: 'center' }] }, 'MASA'),
              h(Text, { style: [styles.tableCellLast, styles.bold, { width: '70%', textAlign: 'center' }] }, 'AKTIVITI')
            ),
            ...activities.map((act, idx) =>
              h(
                View,
                {
                  key: `act-${idx}`,
                  wrap: false,
                  style: idx === activities.length - 1 ? styles.tableRowLast : styles.tableRow
                },
                h(Text, { style: [styles.tableCell, { width: '30%', textAlign: 'center' }] }, formatItineraryTime(act.time)),
                h(Text, { style: [styles.tableCellLast, { width: '70%', paddingLeft: 10 }] }, act.activity)
              )
            )
          )
        );
      })
    ),

    // Lampiran C - Kewangan
    h(
      Page,
      { size: 'A4', style: styles.bodyPage },
      h(Text, { style: styles.appendixLabel }, 'LAMPIRAN C'),
      h(Text, { style: styles.appendixTitle }, 'IMPLIKASI KEWANGAN'),
      h(Text, { style: styles.appendixTitle }, data.eventMeta.programName),
      h(View, { style: styles.horizontalRule }),

      h(Text, { style: styles.bold }, '1. Sumber Pendapatan'),
      h(
        View,
        { style: styles.table },
        h(
          View,
          { wrap: false, style: [styles.tableRow, styles.tableHeader] },
          h(Text, { style: [styles.tableCell, styles.bold, { width: '10%', textAlign: 'center' }] }, 'BIL.'),
          h(Text, { style: [styles.tableCell, styles.bold, { width: '60%', textAlign: 'center' }] }, 'SUMBER'),
          h(Text, { style: [styles.tableCellLast, styles.bold, { width: '30%', textAlign: 'center' }] }, 'JUMLAH (RM)')
        ),
        ...data.financials.income.map((inc, idx) =>
          h(
            View,
            { key: `inc-${idx}`, wrap: false, style: styles.tableRow },
            h(Text, { style: [styles.tableCell, { width: '10%', textAlign: 'center' }] }, String(idx + 1)),
            h(Text, { style: [styles.tableCell, { width: '60%' }] }, inc.source),
            h(Text, { style: [styles.tableCellLast, { width: '30%', textAlign: 'right' }] }, (parseFloat(inc.amount) || 0).toFixed(2))
          )
        ),
        h(
          View,
          { wrap: false, style: [styles.tableRowLast, styles.tableHeader] },
          h(Text, { style: [styles.tableCell, styles.bold, { width: '70%', textAlign: 'right' }] }, 'JUMLAH KESELURUHAN'),
          h(Text, { style: [styles.tableCellLast, styles.bold, { width: '30%', textAlign: 'right' }] }, totalIncome.toFixed(2))
        )
      ),

      h(Text, { style: [styles.bold, { marginTop: 15 }] }, '2. Anggaran Perbelanjaan'),
      h(
        View,
        { style: styles.table },
        h(
          View,
          { wrap: false, style: [styles.tableRow, styles.tableHeader] },
          h(Text, { style: [styles.tableCell, styles.bold, { width: '8%', textAlign: 'center' }] }, 'BIL.'),
          h(Text, { style: [styles.tableCell, styles.bold, { width: '27%', textAlign: 'center' }] }, 'PERKARA'),
          h(Text, { style: [styles.tableCell, styles.bold, { width: '30%', textAlign: 'center' }] }, 'PENGIRAAN'),
          h(Text, { style: [styles.tableCell, styles.bold, { width: '15%', textAlign: 'center' }] }, 'JUMLAH (RM)'),
          h(Text, { style: [styles.tableCellLast, styles.bold, { width: '20%', textAlign: 'center' }] }, 'SUMBER')
        ),
        ...data.financials.expenses.map((exp, idx) =>
          h(
            View,
            {
              key: `exp-${idx}`,
              wrap: false,
              style: idx === data.financials.expenses.length - 1 ? styles.tableRowLast : styles.tableRow
            },
            h(Text, { style: [styles.tableCell, { width: '8%', textAlign: 'center' }] }, String(idx + 1)),
            h(Text, { style: [styles.tableCell, { width: '27%' }] }, `${exp.item} (${exp.category})`),
            h(Text, { style: [styles.tableCell, { width: '30%' }] }, exp.calculation),
            h(Text, { style: [styles.tableCell, { width: '15%', textAlign: 'right' }] }, (parseFloat(exp.amount) || 0).toFixed(2)),
            h(Text, { style: [styles.tableCellLast, { width: '20%' }] }, exp.fundSource || 'Peruntukan Mengurus')
          )
        ),
        h(
          View,
          { wrap: false, style: [styles.tableRowLast, styles.tableHeader] },
          h(Text, { style: [styles.tableCell, styles.bold, { width: '65%', textAlign: 'right' }] }, 'JUMLAH KESELURUHAN'),
          h(Text, { style: [styles.tableCellLast, styles.bold, { width: '15%', textAlign: 'right' }] }, totalExpenses.toFixed(2)),
          h(Text, { style: [styles.tableCellLast, { width: '20%', backgroundColor: '#F2F2F2' }] }, '')
        )
      )
    )
  );
};
