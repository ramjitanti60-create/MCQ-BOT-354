
export interface BotConfig {
  id: string;
  url: string;
  name: string;
  isAutoPingEnabled: boolean;
  pingInterval: number; // in seconds
  password?: string; // Optional local access password for the panel config
  status: 'online' | 'offline' | 'error' | 'recovering';
  lastPing?: string;
  uptimeStartTime?: number;
  totalPings: number;
  failedPings: number;
}

export interface PingLog {
  botId: string;
  botName: string;
  timestamp: string;
  status: 'success' | 'error' | 'recovery';
  message: string;
}
