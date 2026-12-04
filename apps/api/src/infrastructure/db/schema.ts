import type { PostId } from "../../domain/post";
import type { UserId } from "../../domain/user";
import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

const timestamps = {
	createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
};

export const users = pgTable("users", {
	id: uuid().$type<UserId>().primaryKey(),
	name: text().notNull(),
	username: text().notNull(),
	email: text().notNull(),
	bio: text(),
	location: text(),
	website: text(),
	profileImageUrl: text("profile_image_url"),
	...timestamps,
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const posts = pgTable("posts", {
	id: uuid().$type<PostId>().defaultRandom().primaryKey(),
	authorId: uuid("user_id").$type<UserId>().notNull(),
	parentPostId: uuid("parent_post_id").$type<PostId>(),
	content: text().notNull(),
	...timestamps,
});

export const likes = pgTable("likes", {
	id: uuid().defaultRandom().primaryKey(),
	postId: uuid("post_id").$type<PostId>().notNull(),
	userId: uuid("user_id").$type<UserId>().notNull(),
	...timestamps,
});

export const follows = pgTable("follows", {
	id: uuid().defaultRandom().primaryKey(),
	followerId: uuid("follower_id").$type<UserId>().notNull(),
	followeeId: uuid("followee_id").$type<UserId>().notNull(),
	...timestamps,
});
