-- Public engagement for published GoO Ninks homepage reels only.
create table if not exists public.gn_reel_metrics (
 video_id uuid primary key references public.gn_home_videos(id) on delete cascade,
 views bigint not null default 0 check (views >= 0),
 likes bigint not null default 0 check (likes >= 0),
 updated_at timestamptz not null default now()
);
create table if not exists public.gn_reel_likes (
 video_id uuid not null references public.gn_home_videos(id) on delete cascade,
 visitor_id uuid not null,
 created_at timestamptz not null default now(),
 primary key(video_id,visitor_id)
);
alter table public.gn_reel_metrics enable row level security;
alter table public.gn_reel_likes enable row level security;
revoke all on public.gn_reel_metrics, public.gn_reel_likes from anon, authenticated;
create or replace function public.gn_reel_get_stats(p_video_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.gn_reel_metrics%rowtype;
begin
 if not exists(select 1 from public.gn_home_videos where id=p_video_id and status='published') then
  raise exception 'Reel not found';
 end if;
 insert into public.gn_reel_metrics(video_id) values(p_video_id) on conflict(video_id) do nothing;
 select * into v from public.gn_reel_metrics where video_id=p_video_id;
 return jsonb_build_object('views',v.views,'likes',v.likes);
end; $$;
create or replace function public.gn_reel_view(p_video_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.gn_reel_metrics%rowtype;
begin
 if not exists(select 1 from public.gn_home_videos where id=p_video_id and status='published') then
  raise exception 'Reel not found';
 end if;
 insert into public.gn_reel_metrics(video_id,views) values(p_video_id,1)
 on conflict(video_id) do update set views=public.gn_reel_metrics.views+1,updated_at=now()
 returning * into v;
 return jsonb_build_object('views',v.views,'likes',v.likes);
end; $$;
create or replace function public.gn_reel_toggle_like(p_video_id uuid,p_visitor_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare did_like boolean; v public.gn_reel_metrics%rowtype;
begin
 if not exists(select 1 from public.gn_home_videos where id=p_video_id and status='published') then
  raise exception 'Reel not found';
 end if;
 insert into public.gn_reel_metrics(video_id) values(p_video_id) on conflict(video_id) do nothing;
 delete from public.gn_reel_likes where video_id=p_video_id and visitor_id=p_visitor_id;
 if found then did_like:=false;
 else insert into public.gn_reel_likes(video_id,visitor_id) values(p_video_id,p_visitor_id);did_like:=true;
 end if;
 update public.gn_reel_metrics set likes=(select count(*) from public.gn_reel_likes where video_id=p_video_id),updated_at=now()
 where video_id=p_video_id returning * into v;
 return jsonb_build_object('liked',did_like,'views',v.views,'likes',v.likes);
end; $$;
revoke all on function public.gn_reel_get_stats(uuid) from public;
revoke all on function public.gn_reel_view(uuid) from public;
revoke all on function public.gn_reel_toggle_like(uuid,uuid) from public;
grant execute on function public.gn_reel_get_stats(uuid) to anon,authenticated;
grant execute on function public.gn_reel_view(uuid) to anon,authenticated;
grant execute on function public.gn_reel_toggle_like(uuid,uuid) to anon,authenticated;
