-- GoO Ninks vertical video feed. Public playback is published-only; writes are admin-only.
create table if not exists public.gn_home_videos (id uuid primary key default gen_random_uuid(),title text not null check(char_length(btrim(title)) between 2 and 120),caption text not null default '' check(char_length(caption)<=1000),video_url text not null,storage_path text not null unique,duration_seconds numeric(5,2) not null check(duration_seconds>0 and duration_seconds<=30),file_size_bytes bigint not null check(file_size_bytes>0 and file_size_bytes<=26214400),mime_type text not null check(mime_type in('video/mp4','video/webm')),status text not null default 'draft' check(status in('draft','published')),sort_order integer not null default 0 check(sort_order>=0),created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index if not exists gn_home_videos_public_order_idx on public.gn_home_videos(status,sort_order,created_at desc);
alter table public.gn_home_videos enable row level security;
drop policy if exists gn_home_videos_public_read on public.gn_home_videos;
create policy gn_home_videos_public_read on public.gn_home_videos for select to anon,authenticated using(status='published');
drop policy if exists gn_home_videos_admin_all on public.gn_home_videos;
create policy gn_home_videos_admin_all on public.gn_home_videos for all to authenticated using((select gn_private.is_admin())) with check((select gn_private.is_admin()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('gooninks-reels','gooninks-reels',true,26214400,array['video/mp4','video/webm']) on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists gn_reels_public_read on storage.objects;
create policy gn_reels_public_read on storage.objects for select to anon,authenticated using(bucket_id='gooninks-reels');
drop policy if exists gn_reels_admin_insert on storage.objects;
create policy gn_reels_admin_insert on storage.objects for insert to authenticated with check(bucket_id='gooninks-reels' and (select gn_private.is_admin()));
drop policy if exists gn_reels_admin_update on storage.objects;
create policy gn_reels_admin_update on storage.objects for update to authenticated using(bucket_id='gooninks-reels' and (select gn_private.is_admin())) with check(bucket_id='gooninks-reels' and (select gn_private.is_admin()));
drop policy if exists gn_reels_admin_delete on storage.objects;
create policy gn_reels_admin_delete on storage.objects for delete to authenticated using(bucket_id='gooninks-reels' and (select gn_private.is_admin()));
