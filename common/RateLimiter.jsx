import { useState, useCallback } from 'react';

const useRateLimit = () => {
  const [requests, setRequests] = useState(new Map());

  const checkLimit = useCallback((identifier, maxRequests = 10, windowMs = 60000) => {
    const now = Date.now();
    const userRequests = requests.get(identifier) || [];
    
    // Remover requests antigos
    const validRequests = userRequests.filter(time => now - time < windowMs);
    
    if (validRequests.length >= maxRequests) {
      throw new Error('Muitas tentativas. Tente novamente em alguns minutos.');
    }
    
    validRequests.push(now);
    setRequests(new Map(requests.set(identifier, validRequests)));
    
    return true;
  }, [requests]);

  const getRemainingAttempts = useCallback((identifier, maxRequests = 10, windowMs = 60000) => {
    const now = Date.now();
    const userRequests = requests.get(identifier) || [];
    const validRequests = userRequests.filter(time => now - time < windowMs);
    
    return Math.max(0, maxRequests - validRequests.length);
  }, [requests]);

  const getTimeUntilReset = useCallback((identifier, windowMs = 60000) => {
    const userRequests = requests.get(identifier) || [];
    if (userRequests.length === 0) return 0;
    
    const oldestRequest = Math.min(...userRequests);
    const resetTime = oldestRequest + windowMs;
    
    return Math.max(0, resetTime - Date.now());
  }, [requests]);

  return {
    checkLimit,
    getRemainingAttempts,
    getTimeUntilReset
  };
};

export default useRateLimit;