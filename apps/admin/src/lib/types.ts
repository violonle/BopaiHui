export interface AdminMe {
  id: string;
  name: string;
  jobTitle?: string;
  phone: string;
  email?: string;
  superAdmin: boolean;
  permissions: string[];
  adminRoles: Array<{ id: string; code: string; name: string }>;
}

export interface Overview {
  metrics: {
    users: number; activeUsers: number; newUsers: number; companies: number;
    opportunities: number; activeOpportunities: number; projects: number;
    activeProjects: number; administrators: number;
  };
  pending: { companies: number; verifications: number; reports: number; total: number };
  growth: Array<{ date: string; users: number; opportunities: number }>;
  integrations: Array<{ type: string; name: string; enabled: boolean; health: string; lastCheckedAt?: string }>;
  recentAudits: Array<{ id: string; actorName: string; action: string; resource: string; createdAt: string }>;
}

export interface Collection<T = Record<string, unknown>> { items: T[] }
