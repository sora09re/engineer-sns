import { supabase } from "@/shared/api";

export type Account = {
	id: string;
	email?: string;
	name?: string;
	avatarUrl?: string;
};

const asString = (value: unknown) => (typeof value === "string" ? value : undefined);

export const getSignedInAccount = async (): Promise<Account | null> => {
	const {
		data: { session },
		error,
	} = await supabase.auth.getSession();

	if (error) {
		throw error;
	}
	if (!session) {
		return null;
	}

	const { user } = session;
	const metadata: unknown = user.user_metadata;
	const field = (key: string) =>
		typeof metadata === "object" && metadata !== null && key in metadata
			? asString(Reflect.get(metadata, key))
			: undefined;

	return {
		id: user.id,
		avatarUrl: field("avatar_url"),
		email: user.email,
		name: field("full_name") ?? field("name") ?? field("user_name"),
	};
};

export const onSignedOut = (callback: () => void) => {
	const {
		data: { subscription },
	} = supabase.auth.onAuthStateChange((event) => {
		if (event === "SIGNED_OUT") {
			callback();
		}
	});
	return () => {
		subscription.unsubscribe();
	};
};
