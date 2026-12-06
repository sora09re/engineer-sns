import type { AppType } from "@engineer-sns/api";
import { hc, type InferRequestType, type InferResponseType } from "hono/client";

import { supabase } from "./supabase";

export const api = hc<AppType>(window.location.origin, {
	headers: async (): Promise<Record<string, string>> => {
		const {
			data: { session },
		} = await supabase.auth.getSession();
		return session ? { Authorization: `Bearer ${session.access_token}` } : {};
	},
});

export type UserValues = InferRequestType<typeof api.api.me.$post>["json"];

export type PostView = InferResponseType<(typeof api.api.posts)[":postId"]["$get"]>;

export type UserView = InferResponseType<typeof api.api.users.search.$get>["items"][number];

export type UserProfile = InferResponseType<(typeof api.api.users)[":userId"]["$get"]>;

export type LoginUser = NonNullable<InferResponseType<typeof api.api.me.$get>>;
