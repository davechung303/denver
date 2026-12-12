-- Places Dave has filmed that the site has no page for (or a page the matcher
-- missed), waiting to be added to `places` and linked to their videos.
--
-- Flow (src/lib/filmedPlaceQueue.ts, /api/add-filmed-places):
--   step=search  looks each entry up (database first, then one Google Text
--                Search) and stores what it found here. Touches nothing else.
--   (review)     a person checks the proposals and sets status = 'approved'.
--   step=apply   inserts approved places into `places` and links the videos in
--                `place_videos`. Takes are written by the regular matcher cron.
--
-- status: proposed | approved | applied | no_match | closed | rejected

create table if not exists public.filmed_place_queue (
  key            text primary key,          -- stable id from filmedPlaceAdds.ts, or 'auto:<mention>'
  name           text not null,             -- the business's real name
  query          text,                      -- the search that was run
  source         text not null default 'sheet',
  status         text not null default 'proposed',
  place_id       text,                      -- Google place id (existing or new)
  exists_on_site boolean not null default false,
  found_name     text,
  found_address  text,
  lat            double precision,
  lng            double precision,
  category_slug  text,
  neighborhood_slug text,
  business_status text,
  similarity     real,
  place_row      jsonb,                     -- the row step=apply would insert (new places only)
  aliases        text[] not null default '{}', -- names the business was mentioned under
  video_ids      text[] not null default '{}', -- videos step=apply would link
  video_titles   text[] not null default '{}',
  primary_video_ids text[] not null default '{}', -- of those, videos mainly about this place
  warnings       text[] not null default '{}',
  note           text,
  searched_at    timestamptz,
  applied_at     timestamptz,
  created_at     timestamptz not null default now()
);

-- Server-only: no public policies, so only the service role can read or write.
alter table public.filmed_place_queue enable row level security;
