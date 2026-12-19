import { useNavigate } from "@solidjs/router";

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
					navigate(`/profile/${props.user.id}`);
				}
			}}
		>
			<div class="flex gap-4">
				<a href={`/profile/${props.user.id}`} class="flex self-start">
					<Avatar src={props.user.profileImageUrl} alt="プロフィール画像" />
				</a>
				<div class="w-full">
					<div class="flex justify-between">
						<div>
							<a href={`/profile/${props.user.id}`}>
								<span class="block font-bold text-bright">{props.user.name}</span>
							</a>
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
