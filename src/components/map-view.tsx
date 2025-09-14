'use client';

import * as React from 'react';
import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import type { Job, Technician, JobCluster } from '@/lib/types';
import { Wrench, User } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

// IMPORTANT: You must add your Google Maps API key as an environment variable
// named NEXT_PUBLIC_GOOGLE_MAPS_API_KEY for the map to work.
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

const mapOptions = {
  mapId: 'e8b3e3e23932789',
};

const initialCenter = { lat: 39.7392, lng: -104.9903 }; // Denver, CO
const initialZoom = 12;

interface MapViewProps {
  jobs: Job[];
  technicians: Technician[];
  selectedJobIds: Set<string>;
  suggestedClusters: JobCluster[];
  activeCluster: JobCluster | null;
  assignedTechnicianId: string | null;
  onJobClick: (jobId: string) => void;
  onClusterClick: (cluster: JobCluster) => void;
  onTechnicianClick: (technicianId: string) => void;
}

export function MapView({
  jobs,
  technicians,
  selectedJobIds,
  suggestedClusters,
  activeCluster,
  assignedTechnicianId,
  onJobClick,
  onClusterClick,
  onTechnicianClick,
}: MapViewProps) {
    const isMobile = useIsMobile();
    const [center, setCenter] = React.useState(initialCenter);
    const [zoom, setZoom] = React.useState(initialZoom);

  if (!API_KEY) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        <div className="text-center">
          <h2 className="text-lg font-semibold">Map Unavailable</h2>
          <p className="text-muted-foreground">
            Please provide a Google Maps API key in your environment variables.
          </p>
        </div>
      </div>
    );
  }

  const getJobPinProps = (job: Job) => {
    const isSelected = selectedJobIds.has(job.id);
    const inActiveCluster = activeCluster?.jobIds.includes(job.id);

    if (isSelected && inActiveCluster) {
      return { background: 'hsl(var(--primary))', glyphColor: '#fff', borderColor: 'hsl(var(--primary))' };
    }
    if (job.status === 'Assigned') {
      const techColor = technicians.find(t => t.id === job.technicianId) ? 'hsl(var(--primary))' : '#9ca3af';
      return { background: techColor, glyphColor: '#fff', borderColor: techColor, scale: 1.1 };
    }
    if (suggestedClusters.some(c => c.jobIds.includes(job.id))) {
      return { background: 'hsl(var(--accent))', glyphColor: 'hsl(var(--accent-foreground))', borderColor: 'hsl(var(--accent))' };
    }
    return { background: '#fff', glyphColor: '#000', borderColor: '#000' };
  };
  
  const getTechPinProps = (tech: Technician) => {
    if (tech.id === assignedTechnicianId) {
        return { background: 'hsl(var(--primary))', glyphColor: '#fff', borderColor: 'hsl(var(--primary))', scale: 1.2 };
    }
    if (tech.workload === 0) {
        // Green for available
        return { background: 'hsl(142.1 76.2% 36.3%)', glyphColor: '#fff', borderColor: 'hsl(142.1 76.2% 36.3%)' };
    }
    // Black for busy
    return { background: '#000', glyphColor: '#fff', borderColor: '#000' };
  };

  const handleCameraChange = (ev: { detail: { center: any; zoom: any; } }) => {
    setCenter(ev.detail.center);
    setZoom(ev.detail.zoom);
  }

  return (
    <APIProvider apiKey={API_KEY}>
      <Map 
        {...mapOptions}
        center={center}
        zoom={zoom}
        onCameraChanged={handleCameraChange}
        gestureHandling={'cooperative'}
      >
        {jobs.filter(j => j.status !== 'Completed').map(job => (
          <AdvancedMarker key={job.id} position={job.location} onClick={() => onJobClick(job.id)}>
            <Pin {...getJobPinProps(job)}>
              <Wrench size={16} />
            </Pin>
          </AdvancedMarker>
        ))}

        {technicians.map(tech => (
          <AdvancedMarker key={tech.id} position={tech.homeBase} onClick={() => onTechnicianClick(tech.id)}>
            <Pin {...getTechPinProps(tech)}>
              <User size={16} />
            </Pin>
          </AdvancedMarker>
        ))}

        {suggestedClusters.map(cluster => {
          const clusterJobs = jobs.filter(j => cluster.jobIds.includes(j.id));
          const center = {
            lat: clusterJobs.reduce((sum, j) => sum + j.location.lat, 0) / clusterJobs.length,
            lng: clusterJobs.reduce((sum, j) => sum + j.location.lng, 0) / clusterJobs.length,
          };
          
          if (!clusterJobs.length) return null;

          return (
            <AdvancedMarker key={cluster.id} position={center} onClick={() => onClusterClick(cluster)}>
                <div className="rounded-full bg-accent/80 border-2 border-accent text-accent-foreground w-8 h-8 flex items-center justify-center font-bold cursor-pointer hover:scale-110 transition-transform">
                  {cluster.jobIds.length}
                </div>
            </AdvancedMarker>
          );
        })}
      </Map>
    </APIProvider>
  );
}
