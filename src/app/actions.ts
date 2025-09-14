'use server';

import { suggestOptimalJobClusters } from '@/ai/flows/suggest-optimal-job-clusters';
import type { SuggestOptimalJobClustersInput } from '@/ai/flows/suggest-optimal-job-clusters';
import { recommendBestTechnicianForCluster } from '@/ai/flows/recommend-best-technician-for-cluster';
import type { RecommendBestTechnicianForClusterInput } from '@/ai/flows/recommend-best-technician-for-cluster';

export async function getClusterSuggestions(input: SuggestOptimalJobClustersInput) {
  try {
    const result = await suggestOptimalJobClusters(input);
    return { success: true, data: result };
  } catch (error) {
    console.error('Error in getClusterSuggestions:', error);
    return { success: false, error: 'Failed to get cluster suggestions from AI.' };
  }
}

export async function getTechnicianRecommendation(input: RecommendBestTechnicianForClusterInput) {
  try {
    const result = await recommendBestTechnicianForCluster(input);
    return { success: true, data: result };
  } catch (error) {
    console.error('Error in getTechnicianRecommendation:', error);
    return { success: false, error: 'Failed to get technician recommendation from AI.' };
  }
}
