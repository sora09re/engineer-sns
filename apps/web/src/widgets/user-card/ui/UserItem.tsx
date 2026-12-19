import { Link, useNavigate } from "@tanstack/solid-router";

import { FollowButton } from "@/features/toggle-follow";
import type { UserView } from "@/shared/api";
import { isCardClick } from "@/shared/lib";
import { Avatar } from "@/shared/ui";

type UserItemProps = {
	user: UserView;
};

export const UserItem = (props: UserItemProps) => {
	const navigate = useNavigate();

	return (
		<div
			class="w-full cursor-pointer border-b border-border p-4"
			onClick={(event) => {
				if (isCardClick(event)) {
					void navigate({ to: "/profile/$userId", params: { userId: props.user.id } });
				}
			}}
		>
			<div class="flex gap-4">
				<Link to="/profile/$userId" params={{ userId: props.user.id }} class="flex self-start">
					<Avatar src={props.user.profileImageUrl} alt="プロフィール画像" />
				</Link>
				<div class="w-full">
					<div class="flex justify-between">
						<div>
							<Link to="/profile/$userId" params={{ userId: props.user.id }}>
								<span class="block font-bold text-bright">{props.user.name}</span>
							</Link>
							<p class="text-dimmed">@{props.user.username}</p>
						</div>
						<FollowButton user={props.user} />
					</div>
					<p>{props.user.bio}</p>
				</div>
			</div>
		</div>
	);
};
