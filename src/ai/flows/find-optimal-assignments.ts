'use server';
/**
 * @fileOverview Orchestrates job clustering and technician assignment using deterministic algorithms,
 *               and then uses AI to generate a human-readable explanation of the results.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import {
  clusterJobs,
  calculateCompatibilityMatrix,
  findOptimalAssignments,
} from '@/lib/assignment-logic';
import type { Job, Technician } from '@/lib/types';


// Define the input schema for the entire flow
const OptimalAssignmentInputSchema = z.object({
  jobs: z.array(z.any()),
  technicians: z.array(z.any()),
  preferredClusterCount: z.number().int().min(1),
});
export type OptimalAssignmentInput = z.infer<typeof OptimalAssignmentInputSchema>;


// Define the final output schema
const OptimalAssignmentOutputSchema = z.object({
  assignments: z.array(z.object({
    technicianId: z.string(),
    clusterId: z.number(),
    jobIds: z.array(z.string()),
  })),
  unassignedClusters: z.array(z.object({
    clusterId: z.number(),
    jobIds: z.array(z.string()),
  })),
  reasoning: z.string().describe('A human-readable explanation of why the assignments were made.'),
});
export type OptimalAssignmentOutput = z.infer<typeof OptimalAssignmentOutputSchema>;


// Define an AI prompt specifically for explaining the results of the algorithm
const explainerPrompt = ai.definePrompt({
  name: 'assignmentExplainerPrompt',
  output: { schema: z.object({reasoning: z.string()}) },
  prompt: `You are an expert logistics dispatcher. You have been given the results of an optimization algorithm. Your job is to provide a brief, human-readable summary explaining why these assignments are efficient.

Algorithm Assignments:
{{#each assignments}}
- Technician {{this.technicianId}} is assigned to Cluster {{this.clusterId}} ({{this.jobIds.length}} jobs).
{{/each}}
{{#if unassignedClusters}}
Unassigned Clusters:
{{#each unassignedClusters}}
- Cluster {{this.clusterId}} could not be assigned (likely due to no technician having the required skills, parts, or availability).
{{/each}}
{{/if}}

Please provide a concise, top-level summary in a list format. For example:
- Cluster 1 (West): Technician A
- Cluster 2 (Downtown): Technician B
- Cluster 3 (South): Unassigned
`,
});

export async function findOptimalAssignmentsFlow(
  input: OptimalAssignmentInput
): Promise<OptimalAssignmentOutput> {

  // Step 1: Cluster jobs using the deterministic algorithm
  const clusters = clusterJobs(input.jobs as Job[], input.preferredClusterCount);

  // Step 2: Create the compatibility matrix using the tiered scoring logic
  const matrix = calculateCompatibilityMatrix(input.technicians as Technician[], clusters);

  // Step 3: Run the Hungarian algorithm to get the optimal pairings
  const optimalPairs = findOptimalAssignments(matrix);

  // Step 4: Map the algorithm's output (indices) back to our actual data
  const assignments = optimalPairs.map(([techIndex, clusterIndex]) => ({
    technicianId: input.technicians[techIndex].id,
    clusterId: clusters[clusterIndex].clusterId,
    jobIds: clusters[clusterIndex].jobs.map(j => j.id),
  }));

  const assignedClusterIds = new Set(assignments.map(a => a.clusterId));
  const unassignedClusters = clusters
    .filter(c => !assignedClusterIds.has(c.clusterId))
    .map(c => ({
        clusterId: c.clusterId,
        jobIds: c.jobs.map(j => j.id),
    }));

  // Step 5 (The AI Part): Generate a human-readable explanation
  const { output } = await explainerPrompt({
    assignments: assignments,
    unassignedClusters: unassignedClusters,
  });

  if (!output) {
    throw new Error("The AI model did not return a valid explanation.");
  }
  
  return {
    assignments,
    unassignedClusters,
    reasoning: output.reasoning,
  };
}
