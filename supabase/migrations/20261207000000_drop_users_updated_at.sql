-- users.updated_at は API のレスポンスに出していたが、web はどこからも読んでいない。
drop trigger users_set_updated_at on public.users;

drop function public.set_updated_at();

alter table public.users drop column updated_at;
