

window.NeuraAdmin = {
  
  verifySession: () => typeof verifyAdminSessionToken === 'function' ? verifyAdminSessionToken() : false,
  logout: () => typeof logoutAdmin === 'function' ? logoutAdmin() : null,

  openNakesModal: () => typeof openNakesAdminModal === 'function' ? openNakesAdminModal() : null,
  closeNakesModal: () => typeof closeNakesAdminModal === 'function' ? closeNakesAdminModal() : null,

  startPolling: (totalEpochs, runId) => typeof startProgressPolling === 'function' ? startProgressPolling(totalEpochs, runId) : null,

  getLogs: () => typeof getAdminAuditLogs === 'function' ? getAdminAuditLogs() : [],
  recordAction: (type, desc) => typeof recordAdminAction === 'function' ? recordAdminAction(type, desc) : null,
};

console.log('[Neura Modular] Admin Role Module initialized.');
