import type { Job, Technician, Skill } from './types';

// Mock data centered around Denver, CO (lat: 39.7392, lng: -104.9903)

const skills: Skill[] = ['Installation', 'Repair', 'Maintenance', 'Diagnostics', 'Commercial HVAC', 'Residential HVAC', 'Refrigeration', 'System Design'];

function getRandomSubset<T>(arr: T[], num: number): T[] {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, Math.min(num, shuffled.length));
}

function getRandomElement<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

const customerNames = [
    'Downtown Brewery', 'Jane Smith', 'Capitol Hill Cafe', 'Highlands Apartments', 'Bob Johnson',
    'Cherry Creek Mall', 'Wash Park Home', 'Five Points Gallery', 'Mile High Stadium', 'Denver Art Museum',
    'Union Station', 'Larimer Square Bistro', 'City Park Residences', 'Baker Historic Homes', 'Sloan\'s Lake Flats',
    'The Oxford Hotel', 'Brown Palace', 'Molly Brown House', 'Botanic Gardens', 'Denver Zoo',
    'Greenwood Village Offices', 'Tech Center Solutions', 'DTC Eats', 'Inverness Hotel', 'Englewood Industrial',
    'Lakewood City Center', 'Belmar Shopping', 'Golden Foothills Home', 'Arvada Olde Town', 'Westminster Promenade',
    'Aurora Town Center', 'Southlands Mall', 'Stapleton Townhomes', 'Northfield Shops', 'Commerce City Logistics',
    'Thornton Premium Outlets', 'Broomfield Interlocken', 'Louisville Main St.', 'Superior Rock Creek', 'Lafayette Medical',
    'Boulder Pearl Street', '29th Street Mall', 'CU Boulder Campus', 'Table Mesa Labs', 'Gunbarrel Tech Park',
    'Longmont Digital', 'Firestone Residences', 'Erie Commons', 'Brighton Agriculture', 'Parker Mainstreet'
];

function generateRandomJob(id: number): Job {
    const lat = 39.7392 + (Math.random() - 0.5) * 0.5; // Approx 50km radius around Denver
    const lng = -104.9903 + (Math.random() - 0.5) * 0.8;
    const customer = customerNames[id % customerNames.length] || `Customer ${id}`;

    return {
        id: `job-${id + 1}`,
        customerName: `${customer} #${id+1}`,
        address: `Address for job ${id + 1}, Denver, CO`,
        location: { lat, lng },
        jobType: Math.random() > 0.4 ? 'Commercial' : 'Residential',
        requiredSkills: getRandomSubset(skills, Math.floor(Math.random() * 3) + 1),
        priority: getRandomElement(['Low', 'Medium', 'High']),
        status: 'Unassigned',
    };
}


export const initialJobs: Job[] = Array.from({ length: 50 }, (_, i) => generateRandomJob(i));

export const initialTechnicians: Technician[] = [
  {
    id: 'tech-1',
    name: 'Alex Ray',
    homeBase: { lat: 39.77, lng: -105.05 }, // Arvada/Wheat Ridge
    skills: ['Installation', 'Repair', 'Diagnostics', 'Residential HVAC'],
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech1/100/100',
    avatarHint: 'man portrait',
  },
  {
    id: 'tech-2',
    name: 'Maria Garcia',
    homeBase: { lat: 39.7, lng: -104.95 }, // Wash Park/Cherry Creek
    skills: ['Maintenance', 'Diagnostics', 'Commercial HVAC', 'Refrigeration'],
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech2/100/100',
    avatarHint: 'woman portrait',
  },
  {
    id: 'tech-3',
    name: 'Ben Carter',
    homeBase: { lat: 39.74, lng: -104.9 }, // Lowry/Aurora
    skills: ['Installation', 'Maintenance', 'System Design'],
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech3/100/100',
    avatarHint: 'man portrait',
  },
    {
    id: 'tech-4',
    name: 'Priya Sharma',
    homeBase: { lat: 39.68, lng: -105.02 }, // Littleton/Englewood
    skills: ['Repair', 'Diagnostics', 'Installation', 'Maintenance', 'Residential HVAC', 'Commercial HVAC'],
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech4/100/100',
    avatarHint: 'woman portrait',
  },
  {
    id: 'tech-5',
    name: 'Kenji Tanaka',
    homeBase: { lat: 39.8, lng: -104.99 }, // North Denver
    skills: ['Diagnostics', 'Refrigeration', 'Commercial HVAC'],
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech5/100/100',
    avatarHint: 'man portrait',
  },
  {
    id: 'tech-6',
    name: 'Chloe Kim',
    homeBase: { lat: 39.65, lng: -104.85 }, // Centennial/DTC
    skills: [...skills], // Master technician
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech6/100/100',
    avatarHint: 'woman portrait',
  },
  {
    id: 'tech-7',
    name: 'Leo Rodriguez',
    homeBase: { lat: 39.85, lng: -105.08 }, // Westminster/Broomfield
    skills: ['Installation', 'Residential HVAC', 'Repair'],
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech7/100/100',
    avatarHint: 'man portrait',
  },
  {
    id: 'tech-8',
    name: 'Sofia Chen',
    homeBase: { lat: 39.75, lng: -105.15 }, // Golden/Lakewood
    skills: ['System Design', 'Commercial HVAC', 'Maintenance'],
    workload: 0,
    avatarUrl: 'https://picsum.photos/seed/tech8/100/100',
    avatarHint: 'woman portrait',
  },
];
