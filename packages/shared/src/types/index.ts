export interface ApiHealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
}

