
import { kmeans } from 'ml-kmeans';
import munkres from 'munkres-js';
import type { Job, Technician } from './types';


// Define clear types for our data structures
export interface Cluster {
  clusterId: number;
  centroid: { latitude: number; longitude: number };
  jobs: Job[];
  // Aggregated requirements for the whole cluster
  requiredSkills: Set<string>;
  highestPriority: 'Low' | 'Medium' | 'High';
  isComplex: boolean;
}

/**
 * Step 1: Cluster jobs using K-Means algorithm based on geography.
 */
export function clusterJobs(jobs: Job[], clusterCount: number): Cluster[] {
  if (jobs.length === 0 || clusterCount === 0) return [];

  const points = jobs.map(j => [j.location.lat, j.location.lng]);
  const result = kmeans(points, clusterCount, { initialization: 'kmeans++' });

  // Group jobs into their assigned clusters and aggregate requirements
  const finalClusters = new Map<number, Cluster>();
  jobs.forEach((job, i) => {
    const clusterId = result.clusters[i];
    if (!finalClusters.has(clusterId)) {
      finalClusters.set(clusterId, {
        clusterId,
        centroid: { latitude: result.centroids[clusterId][0], longitude: result.centroids[clusterId][1] },
        jobs: [],
        requiredSkills: new Set(),
        highestPriority: 'Low',
        isComplex: false,
      });
    }
    const cluster = finalClusters.get(clusterId)!;
    cluster.jobs.push(job);
    job.requiredSkills.forEach(s => cluster.requiredSkills.add(s));
    
    if (job.priority === 'High' && cluster.highestPriority === 'Low') {
        cluster.highestPriority = 'High';
    } else if (job.priority === 'Medium' && cluster.highestPriority === 'Low') {
        cluster.highestPriority = 'Medium';
    }
    
  });

  return Array.from(finalClusters.values());
}

/**
 * Step 2: Calculate a compatibility score for every valid (Technician, Cluster) pair.
 */
export function calculateCompatibilityMatrix(technicians: Technician[], clusters: Cluster[]): number[][] {
  const matrix = Array(technicians.length).fill(null).map(() => Array(clusters.length).fill(0));

  // --- Define weights for scoring ---
  const W_PROXIMITY = 0.6;
  const W_URGENCY = 0.2;
  const W_WORKLOAD = 0.2;


  technicians.forEach((tech, tIndex) => {
    clusters.forEach((cluster, cIndex) => {
      // --- Tier 1: Hard Constraint Filtering ---
      const hasAllSkills = Array.from(cluster.requiredSkills).every(skill => tech.skills.includes(skill));

      if (!hasAllSkills) {
        matrix[tIndex][cIndex] = -Infinity; // Disqualify this pairing
        return;
      }

      // --- Tier 2 & 3: Weighted Scoring ---
      
      // Proximity Score (simple distance, can be replaced with real travel time API)
      const dist = Math.sqrt(Math.pow(tech.homeBase.lat - cluster.centroid.latitude, 2) + Math.pow(tech.homeBase.lng - cluster.centroid.longitude, 2));
      const proximityScore = 1 / (1 + dist);

      // Urgency Score
      const urgencyScore = cluster.highestPriority === 'High' ? 1.0 : (cluster.highestPriority === 'Medium' ? 0.5 : 0.1);

      // Workload Score
      const workloadScore = 1 / (1 + tech.workload);
      
      const finalScore = 
        (proximityScore * W_PROXIMITY) +
        (urgencyScore * W_URGENCY) +
        (workloadScore * W_WORKLOAD);

      matrix[tIndex][cIndex] = finalScore;
    });
  });

  return matrix;
}

/**
 * Step 3: Use the Hungarian algorithm to find the optimal assignment.
 */
export function findOptimalAssignments(matrix: number[][]): Array<[number, number]> {
  if (matrix.length === 0 || matrix[0].length === 0) return [];
  
  // The munkres-js library finds the minimum cost, so we must convert our
  // maximization problem (highest score) into a minimization one.
  const maxScore = matrix.flat().reduce((max, val) => Math.max(max, val), -Infinity);
  if (maxScore === -Infinity) return []; // No valid assignments possible

  const costMatrix = matrix.map(row => row.map(score => {
      // Handle disqualified pairs by giving them a very high cost
      return score === -Infinity ? Number.MAX_SAFE_INTEGER : maxScore - score;
  }));
  
  const assignments = munkres(costMatrix);
  // Filter out assignments that were to disqualified pairs
  return assignments.filter(([techIndex, clusterIndex]) => matrix[techIndex][clusterIndex] !== -Infinity);
}
