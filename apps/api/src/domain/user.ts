import { type AccountId, isGuid } from "./account";

export type UserId = string & { readonly __brand: "UserId" };

export const isUserId = (value: unknown): value is UserId => {
	return isGuid(value);
};

export const userIdOf = (accountId: AccountId): UserId => {
	return accountId as string as UserId;
};

export type User = {
	id: UserId;
	name: string;
	username: string;
	email: string;
	bio: string | null;
	location: string | null;
	website: string | null;
	profileImageUrl: string | null;
	createdAt: Date;
};

export type UserValues = Pick<
	User,
	"name" | "username" | "email" | "bio" | "location" | "website" | "profileImageUrl"
>;

export type ValidUserValues = UserValues & { readonly __brand: "ValidUserValues" };

export { findUserValuesError } from "@engineer-sns/shared/rules";
