import type { User } from "../../domain/user";
import type { users } from "../db/schema";

export const toUser = (row: typeof users.$inferSelect): User => {
	return {
		id: row.id,
		name: row.name,
		username: row.username,
		email: row.email,
		bio: row.bio,
		location: row.location,
		website: row.website,
		profileImageUrl: row.profileImageUrl,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	};
};
