export type Skill = 'Installation' | 'Repair' | 'Maintenance' | 'Diagnostics' | 'Commercial HVAC' | 'Residential HVAC' | 'Refrigeration' | 'System Design';

export type Job = {
  id: string;
  customerName: string;
  address: string;
  location: {
    lat: number;
    lng: number;
  };
  jobType: 'Commercial' | 'Residential';
  requiredSkills: Skill[];
  priority: 'Low' | 'Medium' | 'High';
  status: 'Unassigned' | 'Assigned' | 'Completed';
  technicianId?: string;
};

export type Technician = {
  id: string;
  name: string;
  homeBase: {
    lat: number;
    lng: number;
  };
  skills: Skill[];
  workload: number; // Number of assigned jobs
  avatarUrl: string;
  avatarHint: string;
};

export type JobCluster = {
  id: string;
  jobIds: string[];
  technicianId?: string;
  reasoning?: string;
};
