revoke all on public.users, public.posts, public.likes, public.follows from anon, authenticated;

-- これから public に作るもの: Supabase は anon と authenticated に権限を付けるので、付かないようにする。
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;
-- 関数は Postgres の組み込みの既定で PUBLIC にも実行権限が付き、PostgREST の /rpc から呼べてしまう。
-- 組み込みの既定はスキーマを指定しても取り消せないので、postgres が作る関数すべてを対象にする
alter default privileges for role postgres revoke execute on functions from public;

drop policy "profile_image: 本人のフォルダにのみアップロードできる" on storage.objects;
