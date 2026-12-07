import type { LoginUser } from "@/shared/api";
import { Avatar, Popover } from "@/shared/ui";

import { ColorSchemeControl } from "./ColorSchemeControl";

interface AccountButtonProps {
	currentUser: Pick<LoginUser, "name" | "username" | "profileImageUrl">;
}

export const AccountButton = ({ currentUser }: AccountButtonProps) => {
	return (
		<Popover
			label="アカウントメニュー"
			trigger={
				<span className="flex items-center gap-4">
					<Avatar src={currentUser.profileImageUrl} size={40} />
					<span>
						<span className="block">{currentUser.name}</span>
						<span className="block text-xs text-dimmed">@{currentUser.username}</span>
					</span>
				</span>
			}
		>
			<p className="mb-2.5 text-xs text-dimmed">テーマ</p>
			<ColorSchemeControl />
		</Popover>
	);
};
