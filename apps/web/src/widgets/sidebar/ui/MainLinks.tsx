import type { JSX } from "@solidjs/web";
import { Link } from "@tanstack/solid-router";

import { IconHome2, IconSearch, IconUserCircle } from "@/shared/ui";

interface MainLinkContentProps {
	icon: JSX.Element;
	label: string;
}

interface MainLinksProps {
	currentUserId: string;
}

const MainLinkContent = (props: MainLinkContentProps) => {
	return (
		<span class="flex w-full items-center gap-4 rounded-sm p-2.5 text-bright hover:bg-hover">
			<span class="flex size-[26px] items-center justify-center [&>svg]:w-6">{props.icon}</span>
			<span class="text-lg">{props.label}</span>
		</span>
	);
};

export const MainLinks = (props: MainLinksProps) => {
	return (
		<div>
			<Link to="/" class="block">
				<MainLinkContent icon={<IconHome2 size="2.0rem" stroke={1.5} />} label="ホーム" />
			</Link>
			<Link to="/search" class="block">
				<MainLinkContent icon={<IconSearch size="2.0rem" stroke={1.5} />} label="検索" />
			</Link>
			<Link to="/profile/$userId" params={{ userId: props.currentUserId }} class="block">
				<MainLinkContent
					icon={<IconUserCircle size="2.0rem" stroke={1.5} />}
					label="プロフィール"
				/>
			</Link>
		</div>
	);
};
