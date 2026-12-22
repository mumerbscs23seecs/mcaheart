/**
 * The small numbers in the top bar (and the workflow tabs). Asked for all at
 * once, and started by the middleware as soon as we know who is signed in, so
 * they load alongside the page's own data instead of after it.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Person } from './pipeline-auth';
import { pendingIdeaCount, ideaGroupsToMakeCount } from './ideas';
import { openHelpCount } from './appoint';
import { pendingApplicationCount, whatsappToAddCount } from './applications';
import { unreadRequestCount } from './requests';
import { hiddenProjectCount } from './hidden-papers';
import { deletedProjectCount } from './deleted-papers';
import { supabaseAdmin } from './supabase';
import { notificationsFor } from './notifications';
import { getPipelineTasks } from './pipeline-tasks';
import { scopeProjects } from './pipeline-scope';

// A missing table (a migration not run yet) must not take the whole admin area
// down over one badge: show 0 instead.
const safeCount = async (fn: () => Promise<number>) => {
  try {
    return await fn();
  } catch {
    return 0;
  }
};

/** Database papers still waiting for an analyst (Manage > Analysis). */
async function analysisWaitingCount() {
  const { count, error } = await supabaseAdmin().from('projects').select('id', { count: 'exact', head: true })
    .in('study_type', ['TriNetX', 'NIS', 'NRD', 'DMC PCI']).is('analyst_id', null).neq('stage', 'published')
    .is('archived_at', null).is('hidden_at', null).is('deleted_at', null);
  if (error) throw error;
  return count ?? 0;
}

export async function loadBarData(person: Pick<Person, 'id' | 'role'>) {
  const n = (fn: () => Promise<number>) => (person.role === 'admin' ? safeCount(fn) : 0);
  const [notifications, pendingIdeas, pendingApps, unreadRequests, hiddenCount, deletedCount, toAdd, groupsToMake, helpCount, analysisCount] = await Promise.all([
    notificationsFor(person.id),
    n(pendingIdeaCount), n(pendingApplicationCount), n(unreadRequestCount), n(hiddenProjectCount), n(deletedProjectCount),
    n(whatsappToAddCount), n(ideaGroupsToMakeCount), n(openHelpCount), n(analysisWaitingCount),
  ]);
  return { ...notifications, pendingIdeas, pendingApps, unreadRequests, hiddenCount, deletedCount, whatsappCount: toAdd + groupsToMake, helpCount, analysisCount };
}
export type BarData = Awaited<ReturnType<typeof loadBarData>>;

export async function loadTabData(supabase: SupabaseClient, person: Person) {
  const isAdmin = person.role === 'admin';
  // Admins see totals; members see only their own papers in each phase.
  const phaseCount = (phase: string) => {
    const q = supabase
      .from(isAdmin ? 'projects' : 'project_list')
      .select('id', { count: 'exact', head: true })
      .eq('phase', phase)
      .is('archived_at', null)
      .is('hidden_at', null)
      .is('deleted_at', null);
    return isAdmin ? q : scopeProjects(q, person);
  };
  // Admin only: journal-phase projects split into "still at a journal" vs "published".
  const journalStageCount = (op: 'eq' | 'neq') =>
    supabase
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .eq('phase', 'journal')
      .is('archived_at', null)
      .is('hidden_at', null)
      .is('deleted_at', null)
      [op]('stage', 'published');

  const [tasks, leads, confN, ongoingN, subsN, pubN] = await Promise.all([
    // Admins reach Tasks from the top bar, which shows no count for it.
    isAdmin ? [] : getPipelineTasks(supabase, person),
    // First authors (leads) of an open paper can ask for helpers on it.
    isAdmin
      ? { count: 0 }
      : supabase.from('projects').select('id', { count: 'exact', head: true }).eq('lead_id', person.id).is('archived_at', null).is('deleted_at', null),
    isAdmin ? supabase.from('conferences').select('id', { count: 'exact', head: true }) : phaseCount('conference'),
    phaseCount('manuscript'),
    isAdmin ? journalStageCount('neq') : phaseCount('journal'),
    isAdmin ? journalStageCount('eq') : { count: null },
  ]);
  return { tasks, leadsAPaper: (leads.count ?? 0) > 0, conferences: confN.count ?? null, ongoing: ongoingN.count ?? null, submissions: subsN.count ?? null, published: pubN.count ?? null };
}
export type TabData = Awaited<ReturnType<typeof loadTabData>>;
