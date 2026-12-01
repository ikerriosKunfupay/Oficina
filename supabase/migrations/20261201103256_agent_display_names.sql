alter table public.agents add column nickname text
  check (
    nickname is null or (
      char_length(nickname) between 1 and 32
      and nickname = btrim(nickname)
      and nickname !~ '[[:cntrl:]]'
    )
  );

grant update (nickname) on public.agents to authenticated;

create policy agents_operator_nickname on public.agents for update to authenticated
using (workspace_id in (
  select workspace_id from public.memberships
  where user_id = (select auth.uid()) and role = 'operator'
))
with check (workspace_id in (
  select workspace_id from public.memberships
  where user_id = (select auth.uid()) and role = 'operator'
));
