let _sessionId = null;
let _totalPages = 0;

export const setSession = (sessionId, totalPages) => {
  _sessionId = sessionId;
  _totalPages = totalPages;
};
export const getSessionId = () => _sessionId;
export const getTotalPages = () => _totalPages;