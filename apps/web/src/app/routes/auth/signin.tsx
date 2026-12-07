import { createFileRoute } from "@tanstack/solid-router";

import { SignInPage } from "@/pages/sign-in";
import { pageTitle } from "@/shared/lib";

import { requireSession } from "../../session";

export const Route = createFileRoute("/auth/signin")({
	head: () => pageTitle("ログイン"),
	beforeLoad: async ({ context }) => {
		await requireSession(context.queryClient, "signedOut");
	},
	component: SignInPage,
});
