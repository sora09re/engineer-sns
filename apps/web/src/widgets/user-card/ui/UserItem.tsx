import { Link, useNavigate } from "@tanstack/react-router";

import { FollowButton } from "@/features/toggle-follow";
import type { UserView } from "@/shared/api";
import { isCardClick } from "@/shared/lib";
import { Avatar } from "@/shared/ui";

type UserItemProps = {
	user: UserView;
};

export const UserItem = ({ user }: UserItemProps) => {
	const navigate = useNavigate();

	return (
		<div
			className="w-full cursor-pointer border-b border-border p-4"
			onClick={(event) => {
				if (isCardClick(event)) {
					void navigate({ to: "/profile/$userId", params: { userId: user.id } });
				}
			}}
		>
			<div className="flex gap-4">
				<Link to="/profile/$userId" params={{ userId: user.id }} className="flex self-start">
					<Avatar src={user.profileImageUrl} alt="プロフィール画像" />
				</Link>
				<div className="w-full">
					<div className="flex justify-between">
						<div>
							<Link to="/profile/$userId" params={{ userId: user.id }}>
								<span className="block font-bold text-bright">{user.name}</span>
							</Link>
							<p className="text-dimmed">@{user.username}</p>
						</div>
						<FollowButton user={user} />
					</div>
					<p>{user.bio}</p>
				</div>
			</div>
		</div>
	);
};
