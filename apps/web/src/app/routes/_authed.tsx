import { createFileRoute, Outlet } from "@tanstack/solid-router";

import { requireSession } from "../session";
import { Sidebar, sideBarWidthBase } from "@/widgets/sidebar";

export const Route = createFileRoute("/_authed")({
	beforeLoad: async ({ context }) => {
		await requireSession(context.queryClient, "registered");
	},
	component: AuthedLayout,
});

function AuthedLayout() {
	return (
		<div class="flex">
			<Sidebar />
			<main class="w-full" style={{ "margin-left": `${sideBarWidthBase}px` }}>
				<Outlet />
			</main>
		</div>
	);
}
