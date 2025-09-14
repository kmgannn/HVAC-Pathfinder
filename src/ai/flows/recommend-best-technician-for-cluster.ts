'use server';
/**
 * @fileOverview An AI agent that recommends the best technician for a job cluster.
 *
 * - recommendBestTechnicianForCluster - A function that recommends the best technician for a job cluster.
 * - RecommendBestTechnicianForClusterInput - The input type for the recommendBestTechnicianForCluster function.
 * - RecommendBestTechnicianForClusterOutput - The return type for the recommendBestTechnicianForCluster function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RecommendBestTechnicianForClusterInputSchema = z.object({
  jobCluster: z.array(z.object({
    jobId: z.string().describe('The ID of the job.'),
    latitude: z.number().describe('The latitude of the job location.'),
    longitude: z.number().describe('The longitude of the job location.'),
    requiredSkills: z.array(z.string()).describe('Skills required for the job'),
  })).describe('The cluster of jobs to be assigned.'),
  availableTechnicians: z.array(z.object({
    technicianId: z.string().describe('The ID of the technician.'),
    latitude: z.number().describe('The latitude of the technician location.'),
    longitude: z.number().describe('The longitude of the technician location.'),
    skills: z.array(z.string()).describe('The skills of the technician.'),
    currentWorkload: z.number().describe('The current workload of the technician (number of jobs).'),
  })).describe('The list of available technicians.'),
});
export type RecommendBestTechnicianForClusterInput = z.infer<typeof RecommendBestTechnicianForClusterInputSchema>;

const RecommendBestTechnicianForClusterOutputSchema = z.object({
  technicianId: z.string().describe('The ID of the recommended technician.'),
  reason: z.string().describe('The reason for recommending this technician.'),
});
export type RecommendBestTechnicianForClusterOutput = z.infer<typeof RecommendBestTechnicianForClusterOutputSchema>;

export async function recommendBestTechnicianForCluster(input: RecommendBestTechnicianForClusterInput): Promise<RecommendBestTechnicianForClusterOutput> {
  return recommendBestTechnicianForClusterFlow(input);
}

const prompt = ai.definePrompt({
  name: 'recommendBestTechnicianForClusterPrompt',
  input: {schema: RecommendBestTechnicianForClusterInputSchema},
  output: {schema: RecommendBestTechnicianForClusterOutputSchema},
  prompt: `You are an expert in logistics and workforce management. Given a cluster of jobs and a list of available technicians, you will recommend the best technician to assign to the job cluster.

Consider the following factors when making your recommendation:

- Proximity: The closer the technician is to the job cluster, the better.
- Skills: The technician should have all the skills required for the job cluster.
- Workload: The technician should have a reasonable workload.

Job Cluster:
{{#each jobCluster}}
  - Job ID: {{this.jobId}}, Location: {{this.latitude}}, {{this.longitude}}, Required Skills: {{this.requiredSkills}}
{{/each}}

Available Technicians:
{{#each availableTechnicians}}
  - Technician ID: {{this.technicianId}}, Location: {{this.latitude}}, {{this.longitude}}, Skills: {{this.skills}}, Workload: {{this.currentWorkload}}
{{/each}}


Based on these factors, which technician is the best fit for this job cluster? Explain your reasoning.

Technician ID:`, // Output should just be the Technician ID, the flow will add the reason.
});

const recommendBestTechnicianForClusterFlow = ai.defineFlow(
  {
    name: 'recommendBestTechnicianForClusterFlow',
    inputSchema: RecommendBestTechnicianForClusterInputSchema,
    outputSchema: RecommendBestTechnicianForClusterOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return {
      technicianId: output!.technicianId,
      reason: `Recommended technician ${output!.technicianId} based on proximity, skills, and workload.`, // Customize the reason as needed
    };
  }
);
