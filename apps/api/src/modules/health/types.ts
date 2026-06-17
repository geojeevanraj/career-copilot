export interface HealthStatus {
  status: "UP" | "DOWN";
  timestamp: string;
}

export interface LivenessReport extends HealthStatus {
  uptime: number;
}

export interface ReadinessReport extends HealthStatus {
  version: string;
  uptime: number;
  checks: {
    database: {
      status: "UP" | "DOWN";
      latencyMs?: number;
      error?: string;
    };
    redis: {
      status: "UP" | "DOWN";
      error?: string;
    };
    configuration: {
      status: "UP" | "DOWN";
    };
  };
}
