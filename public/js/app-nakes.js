

window.NeuraNakes = {
  
  getSession: () => typeof getNakesSession === 'function' ? getNakesSession() : null,
  isLoggedIn: () => typeof isNakesLoggedIn === 'function' ? isNakesLoggedIn() : false,

  getActivePatient: () => typeof getActivePatientDoc === 'function' ? getActivePatientDoc() : null,
  setActivePatient: (doc) => typeof setActivePatientDoc === 'function' ? setActivePatientDoc(doc) : null,
  clearActivePatient: () => typeof clearActivePatientDoc === 'function' ? clearActivePatientDoc() : null,

  lookupPatient: (code) => typeof lookupAndRenderPatientDocument === 'function' ? lookupAndRenderPatientDocument(code) : null,
  openValidationModal: (code) => typeof openConsultationValidationModal === 'function' ? openConsultationValidationModal(code) : null,

  printDossier: () => typeof printPatientDossier === 'function' ? printPatientDossier() : null,
  downloadDossier: () => typeof downloadPatientDossierJson === 'function' ? downloadPatientDossierJson() : null,
};

console.log('[Neura Modular] Nakes Role Module initialized.');
