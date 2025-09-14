'use client';

import type { Job, JobCluster } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Loader, Sparkles, X, Trash2 } from 'lucide-react';
import { Badge } from './ui/badge';

interface ClusterPanelProps {
  cluster: JobCluster;
  jobs: Job[];
  onClear: () => void;
  onRecommendTechnician: () => void;
  isLoading: boolean;
  assignedTechnicianId: string | null;
  onUnassign: () => void;
}

export default function ClusterPanel({
  cluster,
  jobs,
  onClear,
  onRecommendTechnician,
  isLoading,
  assignedTechnicianId,
  onUnassign,
}: ClusterPanelProps) {
  const clusterJobs = jobs.filter(job => cluster.jobIds.includes(job.id));
  const hasRecommendation = !!cluster.technicianId;
  
  return (
    <Card className="shadow-2xl">
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                <CardTitle>Job Cluster</CardTitle>
                <CardDescription>{cluster.jobIds.length} jobs selected</CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={onClear}>
                <X className="h-4 w-4" />
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-32">
          <div className="space-y-2 pr-4">
            {clusterJobs.map(job => (
              <div key={job.id} className="flex justify-between items-center text-sm p-2 rounded-md bg-muted/50">
                <div>
                  <p className="font-medium">{job.customerName}</p>
                  <p className="text-xs text-muted-foreground">{job.address}</p>
                </div>
                <Badge variant={job.status === 'Assigned' ? 'default' : 'outline'}>{job.status}</Badge>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
      <CardFooter className="gap-2">
        {assignedTechnicianId ? (
            <Button variant="destructive" className="w-full" onClick={onUnassign}>
                <Trash2 />
                Unassign Cluster
            </Button>
        ) : (
            <Button className="w-full" onClick={onRecommendTechnician} disabled={isLoading || !hasRecommendation}>
                {isLoading ? <Loader className="animate-spin" /> : <Sparkles />}
                Show Recommendation
            </Button>
        )}
      </CardFooter>
    </Card>
  );
}
