import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import { type Account, getSignedInAccount } from "@/entities/account";
import { currentUserQuery } from "@/entities/user";

type Session =
	| { kind: "signedOut" }
	| { kind: "unregistered"; account: Account }
	| { kind: "registered" };

const homes = {
	signedOut: "/auth/signin",
	unregistered: "/auth/new-user",
	registered: "/",
} as const;

const resolveSession = async (queryClient: QueryClient): Promise<Session> => {
	const account = await getSignedInAccount();
	if (!account) {
		return { kind: "signedOut" };
	}
	const user = await queryClient.ensureQueryData(currentUserQuery());
	return user ? { kind: "registered" } : { kind: "unregistered", account };
};

export const requireSession = async <Kind extends Session["kind"]>(
	queryClient: QueryClient,
	kind: Kind,
	options: { replace?: boolean } = {},
): Promise<Extract<Session, { kind: Kind }>> => {
	const session = await resolveSession(queryClient);
	if (session.kind !== kind) {
		throw redirect({ to: homes[session.kind], replace: options.replace });
	}
	return session as Extract<Session, { kind: Kind }>;
};
