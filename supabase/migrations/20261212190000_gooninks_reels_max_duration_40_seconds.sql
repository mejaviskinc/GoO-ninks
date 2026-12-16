-- GoO Ninks: raise the maximum published Reels video duration from 30 to 40 seconds.
-- Keep existing MIME type and 25 MB storage limits unchanged.

alter table public.gn_home_videos
  drop constraint if exists gn_home_videos_duration_seconds_check;

alter table public.gn_home_videos
  add constraint gn_home_videos_duration_seconds_check
  check (duration_seconds > 0 and duration_seconds <= 40);

comment on column public.gn_home_videos.duration_seconds is
  'Uploaded Reels video duration in seconds; maximum 40 seconds.';
