alter table public.tasks drop constraint tasks_status_check;
alter table public.tasks add constraint tasks_status_check
  check (status in ('queued', 'running', 'review', 'changes_requested', 'approved', 'failed'));

alter table public.artifact_versions add column edited_by uuid references auth.users(id) on delete set null;
create index artifact_versions_edited_by_idx on public.artifact_versions (edited_by) where edited_by is not null;

create table public.artifact_reviews (
  workspace_id uuid not null,
  artifact_id uuid not null,
  version integer not null,
  reviewer_id uuid references auth.users(id) on delete set null,
  decision text not null,
  comment text,
  created_at timestamptz not null default now(),
  primary key (workspace_id, artifact_id, version),
  foreign key (workspace_id, artifact_id, version)
    references public.artifact_versions(workspace_id, artifact_id, version),
  check (
    (decision = 'approved' and comment is null)
    or (decision = 'changes_requested' and comment is not null and char_length(comment) between 3 and 1000)
  )
);
create index artifact_reviews_reviewer_idx on public.artifact_reviews (reviewer_id) where reviewer_id is not null;

alter table public.artifact_reviews enable row level security;
revoke all on public.artifact_reviews from public, anon, authenticated;
grant select on public.artifact_reviews to authenticated;

create policy artifact_reviews_members on public.artifact_reviews for select to authenticated
using (workspace_id in (
  select workspace_id from public.memberships where user_id = (select auth.uid())
));

create function oficina_private.review_delivery(
  p_task_id uuid, p_version integer, p_status text, p_action text, p_text text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  current_task public.tasks%rowtype;
  delivery_id uuid;
  latest public.artifact_versions%rowtype;
  clean_text text := nullif(btrim(p_text, E' \t\r\n'), '');
  next_status text;
begin
  if actor is null then
    raise exception 'Delivery unavailable' using errcode = '42501';
  end if;
  if p_version is null or p_version < 1 or p_action is null
    or p_action not in ('save', 'request_changes', 'approve') then
    raise exception 'Invalid review action' using errcode = '22023';
  end if;
  if (p_action = 'save' and (clean_text is null or char_length(clean_text) > 5000))
    or (p_action = 'request_changes' and (clean_text is null or char_length(clean_text) not between 3 and 1000))
    or (p_action = 'approve' and clean_text is not null) then
    raise exception 'Invalid review text' using errcode = '22023';
  end if;

  select t.* into current_task from public.tasks t
  where t.id = p_task_id and exists (
    select 1 from public.memberships m
    where m.workspace_id = t.workspace_id and m.user_id = actor and m.role = 'operator'
  )
  for update;
  if not found then
    raise exception 'Delivery unavailable' using errcode = '42501';
  end if;

  select id into delivery_id from public.artifacts
  where workspace_id = current_task.workspace_id and task_id = current_task.id;

  select v.* into latest from public.artifact_versions v
  where v.workspace_id = current_task.workspace_id and v.artifact_id = delivery_id
  order by v.version desc limit 1;

  if p_action = 'save' then
    if latest.version = p_version + 1 and latest.edited_by = actor and latest.body = clean_text then
      return;
    end if;
    next_status := 'review';
  else
    next_status := case p_action when 'approve' then 'approved' else 'changes_requested' end;
    if exists (
      select 1 from public.artifact_reviews r
      where r.workspace_id = current_task.workspace_id and r.artifact_id = delivery_id
        and r.version = p_version and r.reviewer_id = actor
        and r.decision = next_status and r.comment is not distinct from clean_text
    ) then
      return;
    end if;
  end if;

  if latest.version is distinct from p_version or current_task.status is distinct from p_status
    or (p_action = 'save' and current_task.status not in ('review', 'changes_requested', 'approved'))
    or (p_action <> 'save' and current_task.status <> 'review') then
    raise exception 'Delivery changed' using errcode = 'PT409';
  end if;

  if p_action = 'save' then
    if clean_text = latest.body then
      raise exception 'Draft unchanged' using errcode = '22023';
    end if;
    insert into public.artifact_versions (workspace_id, artifact_id, version, body, edited_by)
    values (current_task.workspace_id, delivery_id, latest.version + 1, clean_text, actor);
  else
    insert into public.artifact_reviews (workspace_id, artifact_id, version, reviewer_id, decision, comment)
    values (current_task.workspace_id, delivery_id, latest.version, actor, next_status, clean_text);
  end if;

  update public.tasks set status = next_status
  where workspace_id = current_task.workspace_id and id = current_task.id;
end;
$$;

create function public.review_office_delivery(
  p_task_id uuid, p_version integer, p_status text, p_action text, p_text text default null
)
returns void language sql security invoker set search_path = '' as $$
  select oficina_private.review_delivery(p_task_id, p_version, p_status, p_action, p_text);
$$;

grant usage on schema oficina_private to authenticated;
revoke all on function oficina_private.review_delivery(uuid, integer, text, text, text),
  public.review_office_delivery(uuid, integer, text, text, text) from public, anon, authenticated;
grant execute on function oficina_private.review_delivery(uuid, integer, text, text, text),
  public.review_office_delivery(uuid, integer, text, text, text) to authenticated;
