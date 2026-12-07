import { IconHome2, IconSearch, IconUserCircle } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface MainLinkContentProps {
	icon: ReactNode;
	label: string;
}

interface MainLinksProps {
	currentUserId: string;
}

const MainLinkContent = ({ icon, label }: MainLinkContentProps) => {
	return (
		<span className="flex w-full items-center gap-4 rounded-sm p-2.5 text-bright hover:bg-hover">
			<span className="flex size-[26px] items-center justify-center [&>svg]:w-6">{icon}</span>
			<span className="text-lg">{label}</span>
		</span>
	);
};

export const MainLinks = ({ currentUserId }: MainLinksProps) => {
	return (
		<div>
			<Link to="/" className="block">
				<MainLinkContent icon={<IconHome2 size="2.0rem" stroke={1.5} />} label="ホーム" />
			</Link>
			<Link to="/search" className="block">
				<MainLinkContent icon={<IconSearch size="2.0rem" stroke={1.5} />} label="検索" />
			</Link>
			<Link to="/profile/$userId" params={{ userId: currentUserId }} className="block">
				<MainLinkContent
					icon={<IconUserCircle size="2.0rem" stroke={1.5} />}
					label="プロフィール"
				/>
			</Link>
		</div>
	);
};
