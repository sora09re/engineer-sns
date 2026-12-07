import type { LoginUser } from "@/shared/api";
import { Avatar, Popover } from "@/shared/ui";

import { ColorSchemeControl } from "./ColorSchemeControl";

interface AccountButtonProps {
	currentUser: Pick<LoginUser, "name" | "username" | "profileImageUrl">;
}

export const AccountButton = (props: AccountButtonProps) => {
	return (
		<Popover
			label="アカウントメニュー"
			trigger={
				<span class="flex items-center gap-4">
					<Avatar src={props.currentUser.profileImageUrl} size={40} />
					<span>
						<span class="block">{props.currentUser.name}</span>
						<span class="block text-xs text-dimmed">@{props.currentUser.username}</span>
					</span>
				</span>
			}
		>
			<p class="mb-2.5 text-xs text-dimmed">テーマ</p>
			<ColorSchemeControl />
		</Popover>
	);
};
