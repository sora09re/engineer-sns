import { type SQL, and, desc, eq, ilike, inArray, isNull, sql } from "drizzle-orm";

import type { PostRepository, PostSummary } from "../../application/ports";
import { type Post, type PostId, canDeletePost } from "../../domain/post";
import type { UserId } from "../../domain/user";
import type { Db } from "../db/client";
import { likes, posts, users } from "../db/schema";
import { escapeLike } from "./escape-like";
import { toUser } from "./to-user";
import { write } from "./write";

const toPost = (row: typeof posts.$inferSelect): Post => {
	return {
		id: row.id,
		authorId: row.userId,
		parentPostId: row.parentPostId,
		content: row.content,
		createdAt: row.createdAt,
	};
};

const findSummaries = async (
	db: Db,
	where: SQL | undefined,
	viewerId: UserId,
): Promise<PostSummary[]> => {
	const rows = await db
		.select({
			post: posts,
			user: users,
			commentCount:
				sql<number>`(select count(*) from ${posts} as c where c.parent_post_id = ${posts.id})`.mapWith(
					Number,
				),
			likeCount:
				sql<number>`(select count(*) from ${likes} as l where l.post_id = ${posts.id})`.mapWith(
					Number,
				),
			isLiked: sql<boolean>`exists (select 1 from ${likes} as l where l.post_id = ${posts.id} and l.user_id = ${viewerId})`,
		})
		.from(posts)
		.innerJoin(users, eq(users.id, posts.userId))
		.where(where)
		.orderBy(desc(posts.createdAt));

	return rows.map(({ post: row, user, commentCount, likeCount, isLiked }) => {
		const post = toPost(row);
		return {
			post,
			author: toUser(user),
			commentCount,
			likeCount,
			isLiked,
			canDelete: canDeletePost(post, viewerId),
		};
	});
};

const findSummaryById = async (db: Db, postId: PostId, viewerId: UserId) => {
	const [summary] = await findSummaries(db, eq(posts.id, postId), viewerId);
	return summary ?? null;
};

export const createPostRepository = (db: Db): PostRepository => {
	return {
		findById: async (postId) => {
			const [row] = await db.select().from(posts).where(eq(posts.id, postId));
			return row ? toPost(row) : null;
		},
		findSummaryById: (postId, viewerId) => {
			return findSummaryById(db, postId, viewerId);
		},
		findTopLevelByAuthors: (authorIds, viewerId) => {
			return findSummaries(
				db,
				and(isNull(posts.parentPostId), inArray(posts.userId, authorIds)),
				viewerId,
			);
		},
		findCommentsOf: (postId, viewerId) => {
			return findSummaries(db, eq(posts.parentPostId, postId), viewerId);
		},
		findByAuthor: (authorId, viewerId) => {
			return findSummaries(db, eq(posts.userId, authorId), viewerId);
		},
		searchTopLevel: (keyword, viewerId) => {
			return findSummaries(
				db,
				and(isNull(posts.parentPostId), ilike(posts.content, `%${escapeLike(keyword)}%`)),
				viewerId,
			);
		},
		create: async ({ authorId, content, parentPostId }) => {
			const [row] = await write(db, (tx) => {
				return tx.insert(posts).values({ userId: authorId, content, parentPostId }).returning();
			});
			const summary = await findSummaryById(db, row!.id, authorId);
			if (!summary) {
				throw new Error(`作成した投稿（${row!.id}）が見つかりません。`);
			}
			return summary;
		},
		delete: async (postId) => {
			await db.delete(posts).where(eq(posts.id, postId));
		},
	};
};
