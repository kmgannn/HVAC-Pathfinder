'use client';

import type { Technician, JobCluster } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';
import { Star } from 'lucide-react';

interface TechnicianListProps {
  technicians: Technician[];
  activeCluster: JobCluster | null;
  recommendedTechnicianId: string | null;
  assignedTechnicianId: string | null;
  onAssignCluster: (technicianId: string) => void;
}

export default function TechnicianList({
  technicians,
  activeCluster,
  recommendedTechnicianId,
  assignedTechnicianId,
  onAssignCluster,
}: TechnicianListProps) {
  return (
    <ScrollArea className="h-full">
      <div className="space-y-3 pr-2">
        {technicians.map(tech => {
          const isRecommended = tech.id === recommendedTechnicianId;
          const isAssigned = tech.id === assignedTechnicianId;
          return (
            <Card key={tech.id} className={cn("transition-all", (isRecommended || isAssigned) && "border-primary shadow-lg")}>
              <CardHeader className="flex-row items-start gap-4 space-y-0">
                <Avatar>
                  <AvatarImage src={tech.avatarUrl} alt={tech.name} data-ai-hint={tech.avatarHint} />
                  <AvatarFallback>{tech.name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="grid gap-1">
                  <CardTitle className="flex items-center gap-2">
                    {tech.name}
                    {(isRecommended || isAssigned) && <Star className="size-4 text-primary fill-primary" />}
                  </CardTitle>
                  <CardDescription>Workload: {tech.workload} jobs</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1">
                {tech.skills.map(skill => (
                  <Badge key={skill} variant="secondary">{skill}</Badge>
                ))}
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  disabled={!activeCluster || !!assignedTechnicianId}
                  onClick={() => onAssignCluster(tech.id)}
                >
                  Assign Cluster
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </ScrollArea>
  );
}
