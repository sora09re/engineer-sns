import { createFileRoute } from "@tanstack/react-router";

import { NewUserForm } from "@/pages/new-user";
import { pageTitle } from "@/shared/lib";

import { requireSession } from "../../session";

export const Route = createFileRoute("/auth/new-user")({
	head: () => pageTitle("ユーザー新規登録"),
	beforeLoad: async ({ context }) => {
		const { account } = await requireSession(context.queryClient, "unregistered");
		return { account };
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { account } = Route.useRouteContext();
	return <NewUserForm account={account} />;
}
