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
  technicianId: z.string().optional().describe('The ID of the recommended technician. Omit if no one is qualified.'),
  reason: z.string().describe('The reason for recommending this technician, or an explanation for why no one was recommended.'),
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
- Skills: The technician must have all the skills required for all jobs in the cluster. A perfect skill match is mandatory.
- Workload: Prefer technicians with a lighter workload.

Job Cluster:
{{#each jobCluster}}
  - Job ID: {{this.jobId}}, Location: {{this.latitude}}, {{this.longitude}}, Required Skills: {{#each this.requiredSkills}}{{this}}, {{/each}}
{{/each}}

Available Technicians:
{{#each availableTechnicians}}
  - Technician ID: {{this.technicianId}}, Location: {{this.latitude}}, {{this.longitude}}, Skills: {{#each this.skills}}{{this}}, {{/each}}, Workload: {{this.currentWorkload}}
{{/each}}


Based on these factors, which technician is the best fit for this job cluster? 

**IMPORTANT**: The technician MUST possess all required skills for all jobs in the cluster. If no single technician has all the required skills, you MUST NOT recommend a technician. Instead, set the technicianId to null and explain in the 'reason' field that no technician was qualified due to missing skills.`,
});

const recommendBestTechnicianForClusterFlow = ai.defineFlow(
  {
    name: 'recommendBestTechnicianForClusterFlow',
    inputSchema: RecommendBestTechnicianForClusterInputSchema,
    outputSchema: RecommendBestTechnicianForClusterOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error("The AI model did not return a valid response.");
    }
    if (!output.technicianId) {
      throw new Error(output.reason || 'No qualified technician available for this job cluster.');
    }
    return {
      technicianId: output.technicianId,
      reason: output.reason || `Recommended technician ${output.technicianId} based on proximity, skills, and workload.`,
    };
  }
);
