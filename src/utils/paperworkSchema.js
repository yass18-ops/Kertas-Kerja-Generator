export const PAPERWORK_SCHEMA_VERSION = 1;

export const createDefaultPaperworkData = () => ({
  eventMeta: {
    programName: '',
    startDate: '',
    endDate: '',
    venue: '',
    organizer: '',
    collaborator: '',
    pax: ''
  },
  proposalDetails: {
    purpose: '',
    synopsis: '',
    background: ['']
  },
  objectives: [{ description: '' }],
  committee: {
    patron: { name: '', role: 'Naib Canselor' },
    advisor: { name: '', role: 'Dekan', pejabat: '' },
    coordinator: { name: '', role: 'Penasihat Kelab', pejabat: '' },
    director: { name: '', matric: '' },
    deputyDirector: { name: '', matric: '' },
    secretary: { name: '', matric: '' },
    treasurer: { name: '', matric: '' },
    subCommittees: [{ roleName: 'AJK Publisiti', members: [{ name: '', matric: '' }] }]
  },
  itinerary: [
    {
      date: '',
      timeRange: '',
      venue: '',
      activities: [{ time: '', activity: '' }]
    }
  ],
  financials: {
    income: [{ source: '', amount: 0 }],
    expenses: [{ category: 'Breakfast', item: '', calculation: '', amount: 0, fundSource: '' }]
  },
  signatures: {
    preparedBy: { name: '', role: 'Pengarah Program' },
    reviewedBy: { name: '', role: 'Penasihat Program' }
  }
});

const asString = (value, fallback = '') => {
  if (value === null || value === undefined) return fallback;
  return String(value);
};

const asNumber = (value, fallback = 0) => {
  const num = parseFloat(value);
  return Number.isFinite(num) ? num : fallback;
};

/**
 * Normalizes raw JSON input (either direct form data or wrapped `{ schemaVersion, data }` export)
 * into the exact shape expected by the web form and PDF generator.
 */
export const normalizePaperworkData = (rawInput) => {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new Error('Format JSON tidak sah. Data mestilah berbentuk objek JSON.');
  }

  const source =
    rawInput.data && typeof rawInput.data === 'object' && !Array.isArray(rawInput.data) && rawInput.data.eventMeta
      ? rawInput.data
      : rawInput;

  const defaults = createDefaultPaperworkData();

  const rawEventMeta = source.eventMeta && typeof source.eventMeta === 'object' ? source.eventMeta : {};
  const rawProposal = source.proposalDetails && typeof source.proposalDetails === 'object' ? source.proposalDetails : {};
  const rawCommittee = source.committee && typeof source.committee === 'object' ? source.committee : {};
  const rawFinancials = source.financials && typeof source.financials === 'object' ? source.financials : {};
  const rawSignatures = source.signatures && typeof source.signatures === 'object' ? source.signatures : {};

  const background = Array.isArray(rawProposal.background) && rawProposal.background.length > 0
    ? rawProposal.background.map((item) => asString(item))
    : [''];

  const objectives = Array.isArray(source.objectives) && source.objectives.length > 0
    ? source.objectives.map((item) => ({
        description: typeof item === 'string' ? item : asString(item?.description)
      }))
    : [{ description: '' }];

  const subCommittees = Array.isArray(rawCommittee.subCommittees) && rawCommittee.subCommittees.length > 0
    ? rawCommittee.subCommittees.map((sub) => ({
        roleName: asString(sub?.roleName),
        members:
          Array.isArray(sub?.members) && sub.members.length > 0
            ? sub.members.map((m) => ({
                name: asString(m?.name),
                matric: asString(m?.matric)
              }))
            : [{ name: '', matric: '' }]
      }))
    : defaults.committee.subCommittees;

  // Support both multi-day array and legacy single-object itinerary
  const rawItineraryList = Array.isArray(source.itinerary)
    ? source.itinerary
    : source.itinerary && typeof source.itinerary === 'object'
      ? [source.itinerary]
      : [];

  const itinerary = rawItineraryList.length > 0
    ? rawItineraryList.map((day) => ({
        date: asString(day?.date),
        timeRange: asString(day?.timeRange),
        venue: asString(day?.venue),
        activities:
          Array.isArray(day?.activities) && day.activities.length > 0
            ? day.activities.map((act) => ({
                time: asString(act?.time),
                activity: asString(act?.activity)
              }))
            : [{ time: '', activity: '' }]
      }))
    : defaults.itinerary;

  const income = Array.isArray(rawFinancials.income) && rawFinancials.income.length > 0
    ? rawFinancials.income.map((inc) => ({
        source: asString(inc?.source),
        amount: asNumber(inc?.amount, 0)
      }))
    : defaults.financials.income;

  const expenses = Array.isArray(rawFinancials.expenses) && rawFinancials.expenses.length > 0
    ? rawFinancials.expenses.map((exp) => ({
        category: asString(exp?.category, 'Lain-lain') || 'Lain-lain',
        item: asString(exp?.item),
        calculation: asString(exp?.calculation),
        amount: asNumber(exp?.amount, 0),
        fundSource: asString(exp?.fundSource)
      }))
    : defaults.financials.expenses;

  return {
    eventMeta: {
      programName: asString(rawEventMeta.programName),
      startDate: asString(rawEventMeta.startDate),
      endDate: asString(rawEventMeta.endDate),
      venue: asString(rawEventMeta.venue),
      organizer: asString(rawEventMeta.organizer),
      collaborator: asString(rawEventMeta.collaborator),
      pax: asString(rawEventMeta.pax)
    },
    proposalDetails: {
      purpose: asString(rawProposal.purpose),
      synopsis: asString(rawProposal.synopsis),
      background
    },
    objectives,
    committee: {
      patron: {
        name: asString(rawCommittee.patron?.name),
        role: asString(rawCommittee.patron?.role, defaults.committee.patron.role)
      },
      advisor: {
        name: asString(rawCommittee.advisor?.name),
        role: asString(rawCommittee.advisor?.role, defaults.committee.advisor.role),
        pejabat: asString(rawCommittee.advisor?.pejabat)
      },
      coordinator: {
        name: asString(rawCommittee.coordinator?.name),
        role: asString(rawCommittee.coordinator?.role, defaults.committee.coordinator.role),
        pejabat: asString(rawCommittee.coordinator?.pejabat)
      },
      director: {
        name: asString(rawCommittee.director?.name),
        matric: asString(rawCommittee.director?.matric)
      },
      deputyDirector: {
        name: asString(rawCommittee.deputyDirector?.name),
        matric: asString(rawCommittee.deputyDirector?.matric)
      },
      secretary: {
        name: asString(rawCommittee.secretary?.name),
        matric: asString(rawCommittee.secretary?.matric)
      },
      treasurer: {
        name: asString(rawCommittee.treasurer?.name),
        matric: asString(rawCommittee.treasurer?.matric)
      },
      subCommittees
    },
    itinerary,
    financials: {
      income,
      expenses
    },
    signatures: {
      preparedBy: {
        name: asString(rawSignatures.preparedBy?.name),
        role: asString(rawSignatures.preparedBy?.role, defaults.signatures.preparedBy.role)
      },
      reviewedBy: {
        name: asString(rawSignatures.reviewedBy?.name),
        role: asString(rawSignatures.reviewedBy?.role, defaults.signatures.reviewedBy.role)
      }
    }
  };
};

/**
 * Validates normalized paperwork data against all required form fields.
 * Note: There is intentionally NO per-pax cap on food expenses.
 */
export const validatePaperworkData = (rawInput) => {
  const data = normalizePaperworkData(rawInput);
  const errors = [];

  const requireNonEmpty = (value, label) => {
    if (!value || !String(value).trim()) {
      errors.push(`${label} wajib diisi.`);
    }
  };

  // 1. Event Meta
  requireNonEmpty(data.eventMeta.programName, 'eventMeta.programName (Nama Program)');
  requireNonEmpty(data.eventMeta.startDate, 'eventMeta.startDate (Tarikh Mula)');
  requireNonEmpty(data.eventMeta.endDate, 'eventMeta.endDate (Tarikh Tamat)');
  requireNonEmpty(data.eventMeta.venue, 'eventMeta.venue (Tempat)');
  requireNonEmpty(data.eventMeta.organizer, 'eventMeta.organizer (Anjuran)');
  requireNonEmpty(data.eventMeta.pax, 'eventMeta.pax (Bilangan & Kumpulan Peserta)');

  // 2. Proposal Details
  requireNonEmpty(data.proposalDetails.purpose, 'proposalDetails.purpose (Tujuan)');
  requireNonEmpty(data.proposalDetails.synopsis, 'proposalDetails.synopsis (Sinopsis)');

  // 3. Objectives
  if (!data.objectives.length) {
    errors.push('objectives mesti mengandungi sekurang-kurangnya 1 objektif.');
  } else {
    data.objectives.forEach((obj, i) => {
      requireNonEmpty(obj.description, `objectives[${i}].description`);
    });
  }

  // 4. Committee
  requireNonEmpty(data.committee.patron.name, 'committee.patron.name (Penaung)');
  requireNonEmpty(data.committee.patron.role, 'committee.patron.role');
  requireNonEmpty(data.committee.advisor.name, 'committee.advisor.name (Penasihat)');
  requireNonEmpty(data.committee.advisor.role, 'committee.advisor.role');
  requireNonEmpty(data.committee.advisor.pejabat, 'committee.advisor.pejabat');
  requireNonEmpty(data.committee.coordinator.name, 'committee.coordinator.name (Penyelaras)');
  requireNonEmpty(data.committee.coordinator.role, 'committee.coordinator.role');
  requireNonEmpty(data.committee.coordinator.pejabat, 'committee.coordinator.pejabat');

  // Obligatory 4 core student committee roles in order
  const coreRoles = [
    ['director', 'Pengarah'],
    ['deputyDirector', 'Timbalan Pengarah'],
    ['secretary', 'Setiausaha'],
    ['treasurer', 'Bendahari']
  ];
  coreRoles.forEach(([key, label]) => {
    requireNonEmpty(data.committee[key]?.name, `committee.${key}.name (${label})`);
    requireNonEmpty(data.committee[key]?.matric, `committee.${key}.matric (${label})`);
  });

  data.committee.subCommittees.forEach((sub, i) => {
    requireNonEmpty(sub.roleName, `committee.subCommittees[${i}].roleName`);
    sub.members.forEach((m, j) => {
      requireNonEmpty(m.name, `committee.subCommittees[${i}].members[${j}].name`);
      requireNonEmpty(m.matric, `committee.subCommittees[${i}].members[${j}].matric`);
    });
  });

  // 5. Itinerary (Multi-day)
  if (!data.itinerary.length) {
    errors.push('itinerary mesti mengandungi sekurang-kurangnya 1 hari.');
  } else {
    data.itinerary.forEach((day, dIdx) => {
      requireNonEmpty(day.date, `itinerary[${dIdx}].date (Hari ${dIdx + 1})`);
      requireNonEmpty(day.timeRange, `itinerary[${dIdx}].timeRange (Hari ${dIdx + 1})`);
      requireNonEmpty(day.venue, `itinerary[${dIdx}].venue (Hari ${dIdx + 1})`);
      if (!day.activities.length) {
        errors.push(`itinerary[${dIdx}].activities mesti mengandungi sekurang-kurangnya 1 aktiviti.`);
      } else {
        day.activities.forEach((act, aIdx) => {
          requireNonEmpty(act.time, `itinerary[${dIdx}].activities[${aIdx}].time`);
          requireNonEmpty(act.activity, `itinerary[${dIdx}].activities[${aIdx}].activity`);
        });
      }
    });
  }

  // 6. Financials
  data.financials.income.forEach((inc, i) => {
    requireNonEmpty(inc.source, `financials.income[${i}].source`);
    if (!Number.isFinite(parseFloat(inc.amount)) || parseFloat(inc.amount) < 0) {
      errors.push(`financials.income[${i}].amount mestilah nombor sah (>= 0).`);
    }
  });
  data.financials.expenses.forEach((exp, i) => {
    requireNonEmpty(exp.category, `financials.expenses[${i}].category`);
    requireNonEmpty(exp.item, `financials.expenses[${i}].item`);
    requireNonEmpty(exp.calculation, `financials.expenses[${i}].calculation`);
    requireNonEmpty(exp.fundSource, `financials.expenses[${i}].fundSource`);
    if (!Number.isFinite(parseFloat(exp.amount)) || parseFloat(exp.amount) < 0) {
      errors.push(`financials.expenses[${i}].amount mestilah nombor sah (>= 0).`);
    }
  });

  // 7. Signatures
  requireNonEmpty(data.signatures.preparedBy.name, 'signatures.preparedBy.name');
  requireNonEmpty(data.signatures.preparedBy.role, 'signatures.preparedBy.role');
  requireNonEmpty(data.signatures.reviewedBy.name, 'signatures.reviewedBy.name');
  requireNonEmpty(data.signatures.reviewedBy.role, 'signatures.reviewedBy.role');

  const totalIncome = data.financials.income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const totalExpenses = data.financials.expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  return {
    valid: errors.length === 0,
    errors,
    data,
    summary: {
      dayCount: data.itinerary.length,
      totalIncome: Number(totalIncome.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      balance: Number((totalIncome - totalExpenses).toFixed(2))
    }
  };
};

export const buildExportPayload = (formValues) => {
  const normalized = normalizePaperworkData(formValues);
  return {
    schemaVersion: PAPERWORK_SCHEMA_VERSION,
    app: 'kertas-kerja-generator',
    exportedAt: new Date().toISOString(),
    data: normalized
  };
};
