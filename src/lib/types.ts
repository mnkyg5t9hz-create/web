export interface Profile {
  id: string;
  email: string;
  summoner_name: string | null;
  tag_line: string | null;
  puuid: string | null;
  region: RiotRegion | null;
  rank_tier: string | null;
  plan: 'free' | 'pro';
  monthly_analyses_used: number;
  analyses_reset_at: string;
  created_at: string;
  updated_at: string;
}

export type RiotRegion = 'tr' | 'euw' | 'eune' | 'na' | 'kr' | 'br';

export interface Match {
  id: string;
  user_id: string;
  match_id: string;
  champion: string | null;
  role: string | null;
  kills: number;
  deaths: number;
  assists: number;
  cs_per_min: number;
  vision_score: number;
  win: boolean;
  game_duration: number;
  raw_data: Record<string, unknown> | null;
  analysis_status: 'pending' | 'processing' | 'completed' | 'failed';
  retry_count: number;
  created_at: string;
}

export interface CoachingReport {
  id: string;
  match_id: string;
  cs_analysis: CsAnalysis | null;
  vision_analysis: VisionAnalysis | null;
  death_analysis: DeathAnalysis | null;
  objective_analysis: ObjectiveAnalysis | null;
  ai_feedback: string | null;
  priority_issues: PriorityIssue[] | null;
  created_at: string;
}

export interface CsAnalysis {
  cs_per_min: number;
  cs_at_10: number;
  cs_at_15: number;
  benchmark: number;
  deficit: number;
  verdict: string;
}

export interface VisionAnalysis {
  vision_score: number;
  wards_placed: number;
  control_wards_bought: number;
  deaths_without_vision: number;
  verdict: string;
}

export interface DeathAnalysis {
  total_deaths: number;
  avoidable_deaths: number;
  unavoidable_deaths: number;
  deaths_alone: number;
  death_positions: Array<{ x: number; y: number; timestamp: number }>;
  verdict: string;
}

export interface ObjectiveAnalysis {
  dragon_participation: number;
  baron_participation: number;
  late_objectives: number;
  verdict: string;
}

export interface PriorityIssue {
  title: string;
  explanation: string;
  solution: string;
  severity: 'high' | 'medium' | 'low';
}

export interface WeeklySummary {
  id: string;
  user_id: string;
  week_start: string;
  trends: Record<string, unknown> | null;
  ai_summary: string | null;
  created_at: string;
}

export interface AnalysisJob {
  id: string;
  user_id: string;
  match_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  retry_count: number;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}
