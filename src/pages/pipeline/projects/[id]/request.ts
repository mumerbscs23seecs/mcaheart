import { site } from '../../../../data/site';
import type { APIRoute } from 'astro';
import { isDocLink, DOC_LINK_HINT } from '../../../../lib/doc-links';
import { deliverRequestSubmitted } from '../../../../lib/pipeline-mailer';
import { stagesFor } from '../../../../lib/lifecycle.mjs';
import { wantsCoordinatorEmail } from '../../../../lib/coordinator-emails';

export const prerender = false;

const REAL = (e: string | null | undefined) => !!e && !e.endsWith('@import.invalid');

/** Member submits a status-change request for a conference / ongoing project. */
export const POST: APIRoute = async ({ params, request, locals, redirect }) => {
  const { supabase, person } = locals;
  const projectId = params.id!;
  const back = `/pipeline/projects/${projectId}`;

  const form = await request.formData();
  const stage = String(form.get('stage') ?? '').trim();
  const journal = String(form.get('journal') ?? '').trim();
  let note = String(form.get('note') ?? '').trim() || null;
  // The journal goes to request_stage_change as its own field (approving a
  // "Submitted" request records it), and into the note too, so it shows
  // wherever the request is listed.
  if (journal) note = `Journal: ${journal}${note ? `\n\n${note}` : ''}`;
  const reviewUrl = String(form.get('review_url') ?? '').trim();
  const ret = String(form.get('return') ?? '');
  const dest = /^\/pipeline\/[\w/-]*(\?[\w=&%-]*)?$/.test(ret) ? ret : back;
  const to = (kind: 'ok' | 'err', msg: string) =>
    redirect(`${dest}${dest.includes('?') ? '&' : '?'}${kind}=${encodeURIComponent(msg)}`);

  if (!stage) return to('err', 'Choose a status first.');
  if (reviewUrl && !isDocLink(reviewUrl)) return to('err', DOC_LINK_HINT);

  const { data: p0 } = await supabase.from('projects').select('id,ref,title,full_title,phase').eq('id', projectId).maybeSingle();

  const { error } = await supabase.rpc('request_stage_change', {
    p_project: projectId,
    p_stage: stage,
    p_note: note,
    p_review_url: reviewUrl || null,
    p_journal: journal || null,
  });
  if (error) return to('err', error.message);

  // Nudge the admins - no preview step, this is a system notice, not an authored message.
  let emailNote = '';
  if (p0) {
    const stageLabel = stagesFor(p0.phase).find((s: any) => s.code === stage)?.label ?? stage;
    const { data: admins } = await supabase.from('people').select('email').eq('role', 'admin').eq('active', true);
    const adminEmails = (admins ?? []).map((a: any) => a.email).filter(REAL).filter(wantsCoordinatorEmail);
    if (adminEmails.length) {
      const sent = await deliverRequestSubmitted({
        to: adminEmails,
        projectTitle: p0.full_title || p0.title,
        requester: person.full_name,
        stageLabel,
        note: note ?? undefined,
        link: `${site.url}${back}`,
      }).catch((e) => ({ ok: false, error: String(e) }));
      emailNote = sent.ok ? '' : ' (email to research fellows failed)';
    }
  }

  return to('ok', 'Sent to the research fellow for approval.' + emailNote);
};
