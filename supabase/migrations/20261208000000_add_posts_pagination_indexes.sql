create index posts_user_id_created_at_id_idx on public.posts (user_id, created_at desc, id desc);

create index posts_parent_post_id_created_at_id_idx on public.posts (parent_post_id, created_at desc, id desc) where parent_post_id is not null;

create index posts_top_level_created_at_id_idx on public.posts (created_at desc, id desc) where parent_post_id is null;

drop index if exists public.posts_user_id_idx;

drop index if exists public.posts_parent_post_id_idx;
