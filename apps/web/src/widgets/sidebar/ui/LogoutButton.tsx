import { useNavigate } from "@tanstack/solid-router";
import { createSignal } from "solid-js";

import { errorNotification, notifications } from "@/shared/lib";
import { Button, IconLogout } from "@/shared/ui";

import { signOut } from "../api/signOut";

export const LogoutButton = () => {
	const navigate = useNavigate();
	const [isPending, setIsPending] = createSignal(false);

	const handleLogout = async () => {
		setIsPending(true);
		try {
			await signOut();
			await navigate({ to: "/auth/signin" });
		} catch {
			setIsPending(false);
			notifications.show({
				id: "logout-error",
				...errorNotification("ログアウトに失敗しました。"),
			});
		}
	};

	return (
		<Button class="text-base! font-bold!" loading={isPending()} onClick={() => void handleLogout()}>
			<IconLogout size="1.5rem" stroke={1.5} />
			<span class="-ml-2">ログアウト</span>
		</Button>
	);
};
