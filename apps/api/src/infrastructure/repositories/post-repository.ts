import { type SQL, and, desc, eq, ilike, inArray, isNull, sql } from "drizzle-orm";
import { Effect } from "effect";

import { NotFoundError, postNotFoundMessage } from "../../application/errors";
import type {
	Page,
	Paging,
	PostCursor,
	PostRepository,
	PostSummary,
} from "../../application/ports";
import type { PostId } from "../../domain/post";
import type { UserId } from "../../domain/user";
import type { Db } from "../db/client";
import { likes, posts, users } from "../db/schema";
import { escapeLike } from "./escape-like";
import { write } from "./write";

const summaryColumns = (viewerId: UserId | null) => {
	return {
		post: posts,
		author: users,
		commentCount:
			sql<number>`(select count(*) from ${posts} as c where c.parent_post_id = ${posts.id})`.mapWith(
				Number,
			),
		likeCount:
			sql<number>`(select count(*) from ${likes} as l where l.post_id = ${posts.id})`.mapWith(
				Number,
			),
		isLiked:
			viewerId === null
				? sql<boolean>`false`
				: sql<boolean>`exists (select 1 from ${likes} as l where l.post_id = ${posts.id} and l.user_id = ${viewerId})`,
	};
};

const cursorCreatedAt = sql<string>`to_char(${posts.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

const after = (cursor: PostCursor | null) => {
	if (cursor === null) {
		return undefined;
	}
	return sql`(${posts.createdAt}, ${posts.id}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`;
};

const findPage = (
	db: Db,
	where: SQL | undefined,
	viewerId: UserId | null,
	{ cursor, limit }: Paging,
): Effect.Effect<Page<PostSummary>> => {
	return Effect.promise(async () => {
		const rows = await db
			.select({ ...summaryColumns(viewerId), cursorCreatedAt })
			.from(posts)
			.innerJoin(users, eq(users.id, posts.authorId))
			.where(and(where, after(cursor)))
			.orderBy(desc(posts.createdAt), desc(posts.id))
			.limit(limit + 1);
		const items = rows.slice(0, limit).map(({ cursorCreatedAt, ...summary }) => {
			return { summary, cursor: { createdAt: cursorCreatedAt, id: summary.post.id } };
		});
		const last = items.at(-1);
		return {
			items: items.map((item) => item.summary),
			nextCursor: rows.length > limit && last ? last.cursor : null,
		};
	});
};

const findSummaryById = (db: Db, postId: PostId, viewerId: UserId | null) => {
	return Effect.promise(async () => {
		const [summary] = await db
			.select(summaryColumns(viewerId))
			.from(posts)
			.innerJoin(users, eq(users.id, posts.authorId))
			.where(eq(posts.id, postId));
		return summary ?? null;
	});
};

export const createPostRepository = (db: Db): PostRepository => {
	return {
		findById: (postId) => {
			return Effect.promise(async () => {
				const [post] = await db.select().from(posts).where(eq(posts.id, postId));
				return post ?? null;
			});
		},
		findSummaryById: (postId, viewerId) => {
			return findSummaryById(db, postId, viewerId);
		},
		findTopLevelByAuthors: (authorIds, viewerId, paging) => {
			return findPage(
				db,
				and(isNull(posts.parentPostId), inArray(posts.authorId, authorIds)),
				viewerId,
				paging,
			);
		},
		findCommentsOf: (postId, viewerId, paging) => {
			return findPage(db, eq(posts.parentPostId, postId), viewerId, paging);
		},
		findByAuthor: (authorId, viewerId, paging) => {
			return findPage(db, eq(posts.authorId, authorId), viewerId, paging);
		},
		searchTopLevel: (keyword, viewerId, paging) => {
			return findPage(
				db,
				and(isNull(posts.parentPostId), ilike(posts.content, `%${escapeLike(keyword)}%`)),
				viewerId,
				paging,
			);
		},
		create: ({ authorId, content, parentPostId }) => {
			return Effect.gen(function* () {
				const [row] = yield* write(
					db,
					(tx) => tx.insert(posts).values({ authorId, content, parentPostId }).returning(),
					{ posts_parent_post_id_fkey: () => new NotFoundError({ message: postNotFoundMessage }) },
				);
				const summary = yield* findSummaryById(db, row!.id, authorId);
				if (!summary) {
					return yield* Effect.die(new Error(`作成した投稿（${row!.id}）が見つかりません。`));
				}
				return summary;
			});
		},
		delete: (postId) => {
			return Effect.promise(() => db.delete(posts).where(eq(posts.id, postId))).pipe(Effect.asVoid);
		},
	};
};
