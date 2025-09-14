'use client';

import * as React from 'react';
import type { Job, Technician, JobCluster, Skill } from '@/lib/types';
import { getClusterSuggestions, getTechnicianRecommendation } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarInset,
  SidebarTrigger,
  SidebarGroup,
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
  const [loading, setLoading] = React.useState<LoadingStates>('idle');
  const [reasoning, setReasoning] = React.useState<string | null>(null);

  const { toast } = useToast();

  const handleJobSelect = (jobId: string, isSelected: boolean) => {
    setSelectedJobIds(prev => {
      const newSet = new Set(prev);
      if (isSelected) {
        newSet.add(jobId);
      } else {
        newSet.delete(jobId);
      }
      // When manual selection changes, clear AI-suggested clusters
      setSuggestedClusters([]);
      setRecommendedTechnicianId(null);
      // Update active cluster based on manual selection
      if (newSet.size > 0) {
        setActiveCluster({ id: 'manual', jobIds: Array.from(newSet) });
      } else {
        setActiveCluster(null);
      }
      return newSet;
    });
  };

  const handleClusterSelect = (cluster: JobCluster) => {
    setSelectedJobIds(new Set(cluster.jobIds));
    setActiveCluster(cluster);
    setRecommendedTechnicianId(cluster.technicianId || null);
  };
  
  const clearSelection = () => {
    setSelectedJobIds(new Set());
    setActiveCluster(null);
    setSuggestedClusters([]);
    setRecommendedTechnicianId(null);
  };

  const handleSuggestClusters = async () => {
    setLoading('suggestingClusters');
    clearSelection();
    
    const unassignedJobs = jobs.filter(j => j.status === 'Unassigned');

    const input = {
      jobLocations: unassignedJobs.map(job => ({
        jobId: job.id,
        latitude: job.location.lat,
        longitude: job.location.lng,
      })),
      technicianAvailability: technicians.map(tech => ({
        technicianId: tech.id,
        latitude: tech.homeBase.lat,
        longitude: tech.homeBase.lng,
        availableUntil: '2024-12-31T23:59:59Z',
        skills: tech.skills,
      })),
      preferredClusterCount: 3,
    };

    const result = await getClusterSuggestions(input);
    if (result.success && result.data) {
      const newClusters = result.data.clusters.map((c, i) => ({
        id: `ai-cluster-${i + 1}`,
        jobIds: c.jobIds,
        technicianId: c.technicianId,
      }));
      setSuggestedClusters(newClusters);
      setReasoning(result.data.reasoning);
      toast({
        title: "AI Cluster Suggestions",
        description: "New job clusters have been suggested on the map.",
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

  const handleRecommendTechnician = async () => {
    if (!activeCluster) return;
    setLoading('recommendingTechnician');

    const clusterJobs = jobs.filter(job => activeCluster.jobIds.includes(job.id));
    
    const input = {
      jobCluster: clusterJobs.map(job => ({
        jobId: job.id,
        latitude: job.location.lat,
        longitude: job.location.lng,
        requiredSkills: job.requiredSkills,
      })),
      availableTechnicians: technicians.map(tech => ({
        technicianId: tech.id,
        latitude: tech.homeBase.lat,
        longitude: tech.homeBase.lng,
        skills: tech.skills,
        currentWorkload: tech.workload,
      })),
    };

    const result = await getTechnicianRecommendation(input);
    if (result.success && result.data) {
      setRecommendedTechnicianId(result.data.technicianId);
      setReasoning(result.data.reason);
      toast({
        title: "AI Recommendation",
        description: `Technician ${technicians.find(t => t.id === result.data?.technicianId)?.name} recommended.`,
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
  
  const handleAssignCluster = (technicianId: string) => {
    if (!activeCluster) return;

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
          ? { ...tech, workload: tech.workload + activeCluster.jobIds.length }
          : tech
      )
    );

    toast({
      title: 'Cluster Assigned!',
      description: `Assigned ${activeCluster.jobIds.length} jobs to ${technicians.find(t=>t.id === technicianId)?.name}.`,
    });
    
    clearSelection();
  };
  
  const unassignedJobs = jobs.filter(job => job.status === 'Unassigned');

  return (
    <SidebarProvider>
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] min-h-screen">
        <Sidebar collapsible="icon" variant="sidebar" side="left" className="border-r">
          <SidebarHeader>
             <div className="flex items-center gap-2 font-headline font-semibold text-lg p-2">
                <DashboardIcon className="text-primary size-7" />
                <span className="group-data-[collapsible=icon]:hidden">HVAC Pathfinder</span>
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
                  jobs={unassignedJobs}
                  selectedJobIds={selectedJobIds}
                  onJobSelect={handleJobSelect}
                />
              </TabsContent>
              <TabsContent value="technicians" className="flex-1 overflow-auto mt-2">
                <TechnicianList
                    technicians={technicians}
                    activeCluster={activeCluster}
                    recommendedTechnicianId={recommendedTechnicianId}
                    onAssignCluster={handleAssignCluster}
                />
              </TabsContent>
            </Tabs>
          </SidebarContent>
        </Sidebar>

        <div className="flex flex-col min-w-0">
          <header className="flex items-center justify-between border-b p-2 h-14">
            <SidebarTrigger />
            <div className="flex items-center gap-2">
               <Button variant="outline" onClick={handleSuggestClusters} disabled={loading !== 'idle'}>
                {loading === 'suggestingClusters' ? <Loader className="animate-spin" /> : <Sparkles />}
                Suggest Clusters (AI)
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
              onJobClick={(jobId) => handleJobSelect(jobId, !selectedJobIds.has(jobId))}
              onClusterClick={handleClusterSelect}
            />
            
            {activeCluster && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-2xl">
                 <ClusterPanel 
                    cluster={activeCluster} 
                    jobs={jobs}
                    onClear={clearSelection}
                    onRecommendTechnician={handleRecommendTechnician}
                    isLoading={loading === 'recommendingTechnician'}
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
            <DialogDescription className="pt-4 text-foreground">
              {reasoning}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
