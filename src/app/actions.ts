'use server';

import { findOptimalAssignmentsFlow } from '@/ai/flows/find-optimal-assignments';
import type { OptimalAssignmentInput } from '@/ai/flows/find-optimal-assignments';

export async function getOptimalAssignments(input: OptimalAssignmentInput) {
  try {
    const result = await findOptimalAssignmentsFlow(input);
    return { success: true, data: result };
  } catch (error) {
    console.error('Error in getOptimalAssignments:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to get optimal assignments.';
    return { success: false, error: errorMessage };
  }
}
