import { IconLogout } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { errorNotification, notifications } from "@/shared/lib";
import { Button } from "@/shared/ui";

import { signOut } from "../api/signOut";

export const LogoutButton = () => {
	const navigate = useNavigate();
	const [isPending, setIsPending] = useState(false);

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
		<Button className="text-base! font-bold!" loading={isPending} onClick={handleLogout}>
			<IconLogout size="1.5rem" stroke={1.5} />
			<span className="-ml-2">ログアウト</span>
		</Button>
	);
};
