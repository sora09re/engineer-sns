-- 投稿を編集する API はなく、posts.updated_at はどこからも読まれていない。
drop trigger posts_set_updated_at on public.posts;

alter table public.posts drop column updated_at;
