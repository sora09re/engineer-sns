import { Box, Flex } from "@mantine/core";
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
		<Flex>
			<Sidebar />
			<Box component="main" w="100%" ml={sideBarWidthBase}>
				<Outlet />
			</Box>
		</Flex>
	);
}
