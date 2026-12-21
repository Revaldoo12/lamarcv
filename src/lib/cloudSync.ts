import { supabase } from './supabaseClient';
import type { CVData, JobApplication, PlanType } from '../types/cv';
import { isValidPlan, validateAndSanitizeCV } from '../utils/security';

export interface CloudSnapshot {
  profiles: CVData[];
  jobs: JobApplication[];
  plan: PlanType;
}

/**
 * Fetches all user-owned resumes, job applications, and server-verified subscription tier.
 */
export async function fetchCloudSnapshot(userId: string): Promise<CloudSnapshot | null> {
  if (!supabase) return null;

  const [resumesRes, jobsRes, subRes] = await Promise.all([
    supabase
      .from('resumes')
      .select('id, payload')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('job_applications')
      .select('id, company, role, cv_id, status, applied_date, job_url, notes')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('user_subscriptions')
      .select('plan, valid_until')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  if (resumesRes.error && jobsRes.error && subRes.error) {
    return null;
  }

  const profiles: CVData[] = (resumesRes.data || [])
    .map((row) => validateAndSanitizeCV(row.payload))
    .filter((item): item is CVData => item !== null);

  const jobs: JobApplication[] = (jobsRes.data || []).map((row) => ({
    id: String(row.id),
    company: String(row.company || ''),
    role: String(row.role || ''),
    cvId: String(row.cv_id || ''),
    cvTitle: profiles.find((p) => p.id === row.cv_id)?.title || 'CV Utama',
    status: row.status,
    appliedDate: String(row.applied_date || new Date().toISOString().slice(0, 10)),
    jobUrl: String(row.job_url || ''),
    notes: String(row.notes || ''),
  }));

  let plan: PlanType = 'free';
  if (subRes.data && isValidPlan(subRes.data.plan)) {
    const validUntil = subRes.data.valid_until ? new Date(subRes.data.valid_until).getTime() : null;
    if (!validUntil || validUntil > Date.now()) {
      plan = subRes.data.plan;
    }
  }

  return { profiles, jobs, plan };
}

export async function syncResumeToCloud(userId: string, cv: CVData): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('resumes').upsert(
    {
      id: cv.id,
      user_id: userId,
      title: cv.title,
      payload: cv,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  return !error;
}

export async function deleteResumeFromCloud(userId: string, cvId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('resumes')
    .delete()
    .eq('id', cvId)
    .eq('user_id', userId);
  return !error;
}

export async function syncJobsToCloud(userId: string, jobs: JobApplication[]): Promise<boolean> {
  if (!supabase) return false;
  if (jobs.length === 0) return true;
  const rows = jobs.map((j) => ({
    id: j.id,
    user_id: userId,
    company: j.company,
    role: j.role,
    cv_id: j.cvId || null,
    status: j.status,
    applied_date: j.appliedDate,
    job_url: j.jobUrl,
    notes: j.notes,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await supabase.from('job_applications').upsert(rows, { onConflict: 'id' });
  return !error;
}
