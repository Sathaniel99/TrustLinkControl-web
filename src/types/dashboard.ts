export type Tone = 'mint' | 'blue' | 'violet' | 'amber';

export type DashboardSection = 'home' | 'overview' | 'devices' | 'time' | 'web' | 'storage' | 'activity' | 'profile';
export type DashboardRouteId = DashboardSection | 'profile' | 'device';

export type SectionDetail = {
  title: string;
  subtitle: string;
  eyebrow: string;
  description: string;
  path: string;
};
