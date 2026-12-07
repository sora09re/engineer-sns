import { createFileRoute } from "@tanstack/solid-router";

import { CallbackErrorPage } from "@/pages/auth-callback";

import { requireSession } from "../../session";

export const Route = createFileRoute("/auth/callback")({
	validateSearch: (search: Record<string, unknown>) => {
		return {
			error_description:
				typeof search.error_description === "string" ? search.error_description : undefined,
		};
	},
	beforeLoad: async ({ context }) => {
		await requireSession(context.queryClient, "signedOut", { replace: true });
	},
	component: RouteComponent,
});

function RouteComponent() {
	const search = Route.useSearch();
	return <CallbackErrorPage errorDescription={search().error_description} />;
}
