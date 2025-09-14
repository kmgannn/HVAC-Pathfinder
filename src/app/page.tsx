import HvacApp from '@/components/hvac-app';
import { initialJobs, initialTechnicians } from '@/lib/data';

export default function Home() {
  // In a real app, you'd fetch this data from a database.
  const jobs = initialJobs;
  const technicians = initialTechnicians;

  return <HvacApp jobs={jobs} technicians={technicians} />;
}

