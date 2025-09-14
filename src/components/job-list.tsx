'use client';

import type { Job } from '@/lib/types';
import { Checkbox } from './ui/checkbox';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface JobListProps {
  jobs: Job[];
  selectedJobIds: Set<string>;
  onJobSelect: (jobId: string, isSelected: boolean) => void;
}

const priorityClasses = {
  High: 'border-red-500/50 bg-red-500/10',
  Medium: 'border-yellow-500/50 bg-yellow-500/10',
  Low: 'border-blue-500/50 bg-blue-500/10',
};

export default function JobList({ jobs, selectedJobIds, onJobSelect }: JobListProps) {
  return (
    <ScrollArea className="h-full">
      <div className="space-y-2 pr-2">
        {jobs.length > 0 ? jobs.map(job => (
          <div
            key={job.id}
            className={cn(
                "flex items-start gap-3 rounded-lg border p-3 text-sm cursor-pointer transition-colors hover:bg-card/80",
                selectedJobIds.has(job.id) && "bg-accent/20 border-accent",
                priorityClasses[job.priority]
            )}
            onClick={() => onJobSelect(job.id, !selectedJobIds.has(job.id))}
          >
            <Checkbox
              checked={selectedJobIds.has(job.id)}
              onCheckedChange={(checked) => onJobSelect(job.id, !!checked)}
              onClick={(e) => e.stopPropagation()}
              className="mt-1"
              aria-label={`Select job ${job.id}`}
            />
            <div className="grid gap-1">
              <div className="font-semibold">{job.customerName}</div>
              <p className="text-xs text-muted-foreground">{job.address}</p>
              <div className="flex flex-wrap gap-1 mt-1">
                <Badge variant="outline" className="text-xs">{job.jobType}</Badge>
                {job.requiredSkills.map(skill => (
                  <Badge key={skill} variant="secondary" className="text-xs">{skill}</Badge>
                ))}
              </div>
            </div>
          </div>
        )) : (
            <Card className="text-center p-8 border-dashed">
                <CardHeader>
                    <CardTitle>All Jobs Assigned!</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">No unassigned jobs remaining.</p>
                </CardContent>
            </Card>
        )}
      </div>
    </ScrollArea>
  );
}
