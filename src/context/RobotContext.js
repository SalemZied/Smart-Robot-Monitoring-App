import React, { createContext, useState, useContext, useCallback } from 'react';

const RobotContext = createContext();

export const ConnectionStatus = {
  OFFLINE: 'offline',      // Rouge - aucune réponse
  CHECKING: 'checking',    // Orange - tentative en cours
  ONLINE: 'online',        // Vert - connecté et données reçues
  ERROR: 'error'           // Rouge vif - erreur réseau
};

export function RobotProvider({ children }) {
  const [robotIP, setRobotIP] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState(ConnectionStatus.OFFLINE);
  const [lastSeen, setLastSeen] = useState(null);
  const [latency, setLatency] = useState(null);
  
  const updateStatus = useCallback((status, pingMs = null) => {
    setConnectionStatus(status);
    if (status === ConnectionStatus.ONLINE) {
      setLastSeen(new Date());
      if (pingMs) setLatency(pingMs);
    }
  }, []);

  return (
    <RobotContext.Provider value={{ 
      robotIP, setRobotIP,
      connectionStatus, updateStatus,
      lastSeen, latency,
      isOnline: connectionStatus === ConnectionStatus.ONLINE
    }}>
      {children}
    </RobotContext.Provider>
  );
}

