'use server';
/**
 * @fileOverview AI agent that suggests optimal job groupings based on proximity and technician availability.
 *
 * - suggestOptimalJobClusters - A function that suggests optimal job clusters.
 * - SuggestOptimalJobClustersInput - The input type for the suggestOptimalJobClusters function.
 * - SuggestOptimalJobClustersOutput - The return type for the suggestOptimalJobClusters function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestOptimalJobClustersInputSchema = z.object({
  jobLocations: z
    .array(z.object({
      jobId: z.string().describe('The unique identifier for the job.'),
      latitude: z.number().describe('The latitude of the job location.'),
      longitude: z.number().describe('The longitude of the job location.'),
    }))
    .describe('An array of job locations, including their IDs and coordinates.'),
  technicianAvailability: z
    .array(z.object({
      technicianId: z.string().describe('The unique identifier for the technician.'),
      latitude: z.number().describe('The latitude of the technician location.'),
      longitude: z.number().describe('The longitude of the technician location.'),
      availableUntil: z.string().describe('ISO timestamp indicating when the technician is available until.'),
      skills: z.array(z.string()).describe('Skills that the technician possesses'),
      workload: z.number().int().describe('The current number of jobs assigned to the technician.'),
    }))
    .describe('An array of technician availability, including their IDs, location, and availability.'),
  preferredClusterCount: z.number().int().min(1).describe('The number of clusters preferred by the dispatcher.'),
});
export type SuggestOptimalJobClustersInput = z.infer<typeof SuggestOptimalJobClustersInputSchema>;

const SuggestOptimalJobClustersOutputSchema = z.object({
  clusters: z
    .array(z.object({
      jobIds: z.array(z.string()).describe('An array of job IDs belonging to this cluster.'),
      technicianId: z
        .string()        
        .optional()
        .describe('The technician ID best suited for this cluster, if applicable.'),
    }))
    .describe('An array of job clusters, each containing job IDs.'),
  reasoning: z.string().describe('A summary of the reasoning behind the clustering.'),
});
export type SuggestOptimalJobClustersOutput = z.infer<typeof SuggestOptimalJobClustersOutputSchema>;

export async function suggestOptimalJobClusters(
  input: SuggestOptimalJobClustersInput
): Promise<SuggestOptimalJobClustersOutput> {
  return suggestOptimalJobClustersFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestOptimalJobClustersPrompt',
  input: {schema: SuggestOptimalJobClustersInputSchema},
  output: {schema: SuggestOptimalJobClustersOutputSchema},
  prompt: `You are an expert in optimizing job assignments for field service teams. Your goal is to suggest optimal job groupings (clusters) that minimize driving time and maximize efficiency.

Consider these factors in this order of priority:
1.  **Skills Match:** Ensure the assigned technician has ALL skills required for the jobs in the cluster. This is mandatory.
2.  **Proximity:** Group jobs that are geographically close to each other and near an available technician.
3.  **Workload Balance:** Distribute the clusters as evenly as possible among qualified technicians, considering their current workload. Avoid overloading any single technician if others are available.

It is better to leave some clusters unassigned than to make a poor assignment. If no technician is a good fit for a cluster, omit the technicianId.

Job Locations:
{{#each jobLocations}}
  - Job ID: {{jobId}}, Latitude: {{latitude}}, Longitude: {{longitude}}
{{/each}}

Technician Availability:
{{#each technicianAvailability}}
  - Technician ID: {{technicianId}}, Current Workload: {{workload}}, Location: {{latitude}}, {{longitude}}, Skills: {{skills}}
{{/each}}

Preferred Number of Clusters: {{preferredClusterCount}}

Based on this information, suggest the optimal job clusters. 
For your reasoning, provide a very concise summary in a list format, like this:
- Cluster 1 (West): Technician A
- Cluster 2 (Downtown): Technician B
- Cluster 3 (South): Unassigned`, 
});

const suggestOptimalJobClustersFlow = ai.defineFlow(
  {
    name: 'suggestOptimalJobClustersFlow',
    inputSchema: SuggestOptimalJobClustersInputSchema,
    outputSchema: SuggestOptimalJobClustersOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error("The AI model did not return a valid output.");
    }
    return output;
  }
);
