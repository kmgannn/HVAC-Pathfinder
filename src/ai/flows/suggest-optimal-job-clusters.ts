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
  prompt: `You are an expert in optimizing job assignments for field service teams. Given a set of job locations and technician availabilities, your goal is to suggest optimal job groupings (clusters) that minimize driving time and maximize efficiency.

Consider these factors when creating clusters:

*   **Proximity:** Group jobs that are geographically close to each other.
*   **Technician Availability:** Consider the location and availability of technicians. Assign clusters to technicians who are nearby and have the necessary skills. Be conservative in the number of jobs assigned to any one technician. It is better to leave some clusters unassigned than over-assign technicians.
*   **Skills Match:** If you know the skills required for each job, try to match clusters to technicians with the appropriate skills.  However, this information is not currently available.

Here's the input data:

Job Locations:
{{#each jobLocations}}
  - Job ID: {{jobId}}, Latitude: {{latitude}}, Longitude: {{longitude}}
{{/each}}

Technician Availability:
{{#each technicianAvailability}}
  - Technician ID: {{technicianId}}, Latitude: {{latitude}}, Longitude: {{longitude}}, Available Until: {{availableUntil}}, Skills: {{skills}}
{{/each}}

Preferred Number of Clusters: {{preferredClusterCount}}

Based on this information, suggest the optimal job clusters. In addition to the jobIds in each cluster, also include the technicianId of the technician best suited for each cluster, if applicable.  If no technician is obviously best suited, then omit the technicianId.
Also, include a brief summary of your reasoning.`, 
});

const suggestOptimalJobClustersFlow = ai.defineFlow(
  {
    name: 'suggestOptimalJobClustersFlow',
    inputSchema: SuggestOptimalJobClustersInputSchema,
    outputSchema: SuggestOptimalJobClustersOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
