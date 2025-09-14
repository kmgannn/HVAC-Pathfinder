'use client';

import * as React from 'react';
import type { Job, Technician, JobCluster, Skill } from '@/lib/types';
import { getOptimalAssignments } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
} from '@/components/ui/sidebar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from './ui/button';
import { DashboardIcon } from './dashboard-icon';
import { MapView } from './map-view';
import JobList from './job-list';
import TechnicianList from './technician-list';
import ClusterPanel from './cluster-panel';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Loader, Sparkles } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';

type LoadingStates = 'idle' | 'suggestingClusters' | 'recommendingTechnician';

interface HvacAppProps {
  jobs: Job[];
  technicians: Technician[];
}

export default function HvacApp({ jobs: initialJobs, technicians: initialTechs }: HvacAppProps) {
  const [jobs, setJobs] = React.useState<Job[]>(initialJobs);
  const [technicians, setTechnicians] = React.useState<Technician[]>(initialTechs);
  const [selectedJobIds, setSelectedJobIds] = React.useState<Set<string>>(new Set());
  const [suggestedClusters, setSuggestedClusters] = React.useState<JobCluster[]>([]);
  const [activeCluster, setActiveCluster] = React.useState<JobCluster | null>(null);
  const [recommendedTechnicianId, setRecommendedTechnicianId] = React.useState<string | null>(null);
  const [assignedTechnicianId, setAssignedTechnicianId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState<LoadingStates>('idle');
  const [reasoning, setReasoning] = React.useState<string | null>(null);
  const [selectedTechnician, setSelectedTechnician] = React.useState<Technician | null>(null);


  const { toast } = useToast();
  
  const updateActiveCluster = (jobIds: Set<string>) => {
    if (jobIds.size === 0) {
      setActiveCluster(null);
      setAssignedTechnicianId(null);
      setRecommendedTechnicianId(null);
      return;
    }
    
    const clusterJobIds = Array.from(jobIds);
    const firstJobInCluster = jobs.find(j => j.id === clusterJobIds[0]);
    const technicianId = firstJobInCluster?.technicianId;

    const isConsistentAssignment = clusterJobIds.every(jobId => {
      const job = jobs.find(j => j.id === jobId);
      return job?.technicianId === technicianId && job.status === (technicianId ? 'Assigned' : 'Unassigned');
    });

    if (isConsistentAssignment) {
      setAssignedTechnicianId(technicianId || null);
    } else {
      setAssignedTechnicianId(null);
    }
    
    const currentCluster = suggestedClusters.find(c => c.jobIds.every(id => jobIds.has(id)) && c.jobIds.length === jobIds.size);

    setActiveCluster({ 
      id: currentCluster?.id || 'manual', 
      jobIds: clusterJobIds,
      technicianId: currentCluster?.technicianId
    });
  };

  const handleJobSelect = (jobId: string, isSelected: boolean) => {
    const newSet = new Set(selectedJobIds);
    if (isSelected) {
      newSet.add(jobId);
    } else {
      newSet.delete(jobId);
    }
    setSelectedJobIds(newSet);
    setSuggestedClusters([]); // Clear AI suggestions when manual selection changes
    updateActiveCluster(newSet);
  };

  const handleClusterSelect = (cluster: JobCluster) => {
    const jobIds = new Set(cluster.jobIds);
    setSelectedJobIds(jobIds);
    setActiveCluster(cluster);
    setRecommendedTechnicianId(cluster.technicianId || null);
    updateActiveCluster(jobIds);
  };
  
  const clearSelection = () => {
    setSelectedJobIds(new Set());
    setActiveCluster(null);
    setSuggestedClusters([]);
    setRecommendedTechnicianId(null);
    setAssignedTechnicianId(null);
  };

  const handleSuggestClusters = async () => {
    setLoading('suggestingClusters');
    clearSelection();
    
    const unassignedJobs = jobs.filter(j => j.status === 'Unassigned');

    const input = {
      jobs: unassignedJobs,
      technicians: technicians,
      preferredClusterCount: 4, // Adjust as needed
    };

    const result = await getOptimalAssignments(input);

    if (result.success && result.data) {
      const newClusters: JobCluster[] = [];
      result.data.assignments.forEach(a => {
        newClusters.push({
          id: `cluster-${a.clusterId}`,
          jobIds: a.jobIds,
          technicianId: a.technicianId,
        });
      });
      result.data.unassignedClusters.forEach(c => {
         newClusters.push({
          id: `cluster-${c.clusterId}`,
          jobIds: c.jobIds,
         })
      });
      
      setSuggestedClusters(newClusters);
      setReasoning(result.data.reasoning);
      toast({
        title: "Assignment Suggestions",
        description: "New job clusters have been suggested.",
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.error,
      });
    }
    setLoading('idle');
  };

  // This function is no longer needed with the new orchestrator
  const handleRecommendTechnician = async () => {
    if (!activeCluster || !activeCluster.technicianId) return;
    setRecommendedTechnicianId(activeCluster.technicianId);
    const techName = technicians.find(t => t.id === activeCluster.technicianId)?.name;
    toast({
        title: "AI Recommendation",
        description: `Technician ${techName} is recommended for this cluster.`,
    });
  };
  
  const handleAssignCluster = (technicianId: string) => {
    if (!activeCluster) return;

    const clusterSize = activeCluster.jobIds.length;

    setJobs(prevJobs =>
      prevJobs.map(job =>
        activeCluster.jobIds.includes(job.id)
          ? { ...job, status: 'Assigned', technicianId }
          : job
      )
    );

    setTechnicians(prevTechs =>
      prevTechs.map(tech =>
        tech.id === technicianId
          ? { ...tech, workload: tech.workload + clusterSize }
          : tech
      )
    );

    toast({
      title: 'Cluster Assigned!',
      description: `Assigned ${clusterSize} jobs to ${technicians.find(t=>t.id === technicianId)?.name}.`,
    });
    
    setAssignedTechnicianId(technicianId);
    setRecommendedTechnicianId(null);
  };

  const handleUnassignCluster = () => {
    if (!activeCluster || !assignedTechnicianId) return;

    const clusterSize = activeCluster.jobIds.length;

    setJobs(prevJobs => 
      prevJobs.map(job => 
        activeCluster.jobIds.includes(job.id)
          ? { ...job, status: 'Unassigned', technicianId: undefined }
          : job
      )
    );
    
    setTechnicians(prevTechs => 
      prevTechs.map(tech => 
        tech.id === assignedTechnicianId
          ? { ...tech, workload: Math.max(0, tech.workload - clusterSize) }
          : tech
      )
    );

    toast({
      title: 'Cluster Unassigned!',
      description: `Unassigned ${clusterSize} jobs.`,
    });
    
    setAssignedTechnicianId(null);
  };

  const handleTechnicianClick = (technicianId: string) => {
    const technician = technicians.find(t => t.id === technicianId);
    if (technician) {
      setSelectedTechnician(technician);
    }
  };
  
  const allJobs = jobs; 

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-background">
        <Sidebar>
          <SidebarHeader>
            <div className="flex items-center gap-2 font-headline font-semibold text-lg p-2">
              <DashboardIcon className="text-primary size-7" />
              <span>HVAC Pathfinder</span>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <Tabs defaultValue="jobs" className="flex flex-col h-full p-2">
              <TabsList className="w-full">
                <TabsTrigger value="jobs" className="flex-1">Jobs</TabsTrigger>
                <TabsTrigger value="technicians" className="flex-1">Techs</TabsTrigger>
              </TabsList>
              <TabsContent value="jobs" className="flex-1 overflow-auto mt-2">
                <JobList
                  jobs={allJobs}
                  selectedJobIds={selectedJobIds}
                  onJobSelect={handleJobSelect}
                />
              </TabsContent>
              <TabsContent value="technicians" className="flex-1 overflow-auto mt-2">
                <TechnicianList
                    technicians={technicians}
                    activeCluster={activeCluster}
                    recommendedTechnicianId={recommendedTechnicianId}
                    assignedTechnicianId={assignedTechnicianId}
                    onAssignCluster={handleAssignCluster}
                />
              </TabsContent>
            </Tabs>
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-1 flex-col min-w-0">
          <header className="flex items-center justify-end border-b p-2 h-14 flex-shrink-0">
            <div className="flex items-center gap-2">
               <Button variant="outline" onClick={handleSuggestClusters} disabled={loading !== 'idle'}>
                {loading === 'suggestingClusters' ? <Loader className="animate-spin" /> : <Sparkles />}
                Suggest Assignments (AI)
              </Button>
            </div>
          </header>
          <main className="relative flex-1">
            <MapView
              jobs={jobs}
              technicians={technicians}
              selectedJobIds={selectedJobIds}
              suggestedClusters={suggestedClusters}
              activeCluster={activeCluster}
              assignedTechnicianId={assignedTechnicianId}
              onJobClick={(jobId) => handleJobSelect(jobId, !selectedJobIds.has(jobId))}
              onClusterClick={handleClusterSelect}
              onTechnicianClick={handleTechnicianClick}
            />
            
            {activeCluster && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-2xl">
                 <ClusterPanel 
                    cluster={activeCluster} 
                    jobs={jobs}
                    onClear={clearSelection}
                    onRecommendTechnician={handleRecommendTechnician}
                    isLoading={loading === 'recommendingTechnician'}
                    assignedTechnicianId={assignedTechnicianId}
                    onUnassign={handleUnassignCluster}
                 />
              </div>
            )}
          </main>
        </div>
      </div>
      <Dialog open={!!reasoning} onOpenChange={(open) => !open && setReasoning(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Sparkles className="text-primary"/> AI Reasoning</DialogTitle>
            <DialogDescription asChild>
                <div className="pt-4 text-foreground prose" dangerouslySetInnerHTML={{ __html: reasoning?.replace(/\n/g, '<br />') || '' }} />
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Dialog open={!!selectedTechnician} onOpenChange={(open) => !open && setSelectedTechnician(null)}>
        <DialogContent>
          {selectedTechnician && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={selectedTechnician.avatarUrl} alt={selectedTechnician.name} />
                    <AvatarFallback>{selectedTechnician.name.slice(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <DialogTitle className="text-2xl">{selectedTechnician.name}</DialogTitle>
                    <DialogDescription>
                      Workload: {selectedTechnician.workload} jobs
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              <div className="pt-4">
                <h3 className="font-semibold mb-2">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedTechnician.skills.map(skill => (
                    <Badge key={skill} variant="secondary">{skill}</Badge>
                  ))}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
