-- RLS は有効のまま残す。ポリシーがなければ、権限を付け直しても全行が拒否される。

drop policy "users: ログイン済みなら読める" on public.users;
drop policy "users: 本人のみ作成できる" on public.users;
drop policy "users: 本人のみ更新できる" on public.users;

drop policy "posts: ログイン済みなら読める" on public.posts;
drop policy "posts: 本人名義でのみ作成できる" on public.posts;
drop policy "posts: 投稿者のみ削除できる" on public.posts;

drop policy "likes: ログイン済みなら読める" on public.likes;
drop policy "likes: 本人のみ作成できる" on public.likes;
drop policy "likes: 本人のみ削除できる" on public.likes;

drop policy "follows: ログイン済みなら読める" on public.follows;
drop policy "follows: フォローする側の本人のみ作成できる" on public.follows;
drop policy "follows: フォローする側の本人のみ削除できる" on public.follows;
