
-- Profiles table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  summoner_name TEXT,
  tag_line TEXT,
  puuid TEXT,
  region TEXT CHECK (region IN ('tr','euw','eune','na','kr','br')),
  rank_tier TEXT,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro')),
  monthly_analyses_used INTEGER NOT NULL DEFAULT 0,
  analyses_reset_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Matches table
CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL,
  champion TEXT,
  role TEXT,
  kills INTEGER DEFAULT 0,
  deaths INTEGER DEFAULT 0,
  assists INTEGER DEFAULT 0,
  cs_per_min NUMERIC(5,2) DEFAULT 0,
  vision_score INTEGER DEFAULT 0,
  win BOOLEAN DEFAULT false,
  game_duration INTEGER DEFAULT 0,
  raw_data JSONB,
  analysis_status TEXT NOT NULL DEFAULT 'pending' CHECK (analysis_status IN ('pending','processing','completed','failed')),
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, match_id)
);

-- Coaching reports table
CREATE TABLE public.coaching_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  cs_analysis JSONB,
  vision_analysis JSONB,
  death_analysis JSONB,
  objective_analysis JSONB,
  ai_feedback TEXT,
  priority_issues JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Weekly summaries table
CREATE TABLE public.weekly_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  trends JSONB,
  ai_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

-- Analysis jobs queue
CREATE TABLE public.analysis_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','failed')),
  retry_count INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_jobs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "select_own_profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "insert_own_profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "update_own_profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Matches policies
CREATE POLICY "select_own_matches" ON public.matches FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_matches" ON public.matches FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_matches" ON public.matches FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_matches" ON public.matches FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Coaching reports policies (access through match ownership)
CREATE POLICY "select_own_reports" ON public.coaching_reports FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.matches WHERE matches.id = coaching_reports.match_id AND matches.user_id = auth.uid()));
CREATE POLICY "insert_own_reports" ON public.coaching_reports FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.matches WHERE matches.id = coaching_reports.match_id AND matches.user_id = auth.uid()));
CREATE POLICY "update_own_reports" ON public.coaching_reports FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.matches WHERE matches.id = coaching_reports.match_id AND matches.user_id = auth.uid()));

-- Weekly summaries policies
CREATE POLICY "select_own_summaries" ON public.weekly_summaries FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_summaries" ON public.weekly_summaries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_summaries" ON public.weekly_summaries FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Analysis jobs policies
CREATE POLICY "select_own_jobs" ON public.analysis_jobs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_jobs" ON public.analysis_jobs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_jobs" ON public.analysis_jobs FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_matches_user_id ON public.matches(user_id);
CREATE INDEX idx_matches_analysis_status ON public.matches(analysis_status);
CREATE INDEX idx_coaching_reports_match_id ON public.coaching_reports(match_id);
CREATE INDEX idx_weekly_summaries_user_id ON public.weekly_summaries(user_id);
CREATE INDEX idx_analysis_jobs_status ON public.analysis_jobs(status);

-- Trigger to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
