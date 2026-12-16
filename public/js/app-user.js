

window.NeuraUser = {
  
  getProfile: () => typeof getUserProfile === 'function' ? getUserProfile() : null,
  saveProfile: (p) => typeof saveUserProfile === 'function' ? saveUserProfile(p) : null,
  renderProfileCard: (opts) => typeof renderProfileSlideCard === 'function' ? renderProfileSlideCard(opts) : null,

  renderPrediction: (data) => typeof renderPredictionOutput === 'function' ? renderPredictionOutput(data) : null,

  renderDocument: (doc) => typeof renderConsultationDocument === 'function' ? renderConsultationDocument(doc) : null,
  copyNakesCode: (code) => typeof copyNakesCode === 'function' ? copyNakesCode(code) : null,

  getHistory: () => typeof getUserScreeningHistory === 'function' ? getUserScreeningHistory() : [],
};

console.log('[Neura Modular] User Role Module initialized.');
