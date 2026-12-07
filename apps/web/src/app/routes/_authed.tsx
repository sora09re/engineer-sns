import { createFileRoute, Outlet } from "@tanstack/react-router";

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
		<div className="flex">
			<Sidebar />
			<main className="w-full" style={{ marginLeft: sideBarWidthBase }}>
				<Outlet />
			</main>
		</div>
	);
}
