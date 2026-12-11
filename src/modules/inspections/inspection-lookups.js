const inspectionLookups = {
  functional_status: {
    FUNCTIONAL: 'Functional',
    NON_FUNCTIONAL: 'Non-functional',
    CLOSED: 'Closed',
    ENTRY_DENIED: 'Entry denied',
  },
  etp_status: {
    FUNCTIONAL: 'Functional',
    NON_FUNCTIONAL: 'Non-functional',
    DOES_NOT_EXIST: 'Does not exist',
  },
  production_unit: { TCP: 'TCP', TPD: 'TPD', KLD: 'KLD', OTHER: 'Others' },
};

module.exports = { inspectionLookups };
