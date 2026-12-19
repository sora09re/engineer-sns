import { IconSearch } from "@tabler/icons-react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";

import { searchPostsQuery } from "@/entities/post";
import { searchUsersQuery } from "@/entities/user";
import { useDebouncedCallback } from "@/shared/lib";
import { Loader, NextPageSentinel, Tabs, TextInput } from "@/shared/ui";
import { Post } from "@/widgets/post-card";
import { UserItem } from "@/widgets/user-card";

const Results = ({ isLoading, children }: { isLoading: boolean; children: ReactNode }) => {
	if (isLoading) {
		return (
			<div className="mt-[300px] flex justify-center">
				<Loader />
			</div>
		);
	}
	return children;
};

export type SearchTab = "post" | "user";

interface SearchPageProps {
	keyword: string;
	tab: SearchTab;
	onKeywordChange: (keyword: string) => void;
	onTabChange: (tab: SearchTab) => void;
}

export const SearchPage = ({ keyword, tab, onKeywordChange, onTabChange }: SearchPageProps) => {
	const [input, setInput] = useState(keyword);
	const [shownKeyword, setShownKeyword] = useState(keyword);
	const [externalSync, setExternalSync] = useState(0);
	const { run: commitKeyword, cancel: cancelKeyword } = useDebouncedCallback((value: string) => {
		onKeywordChange(value.trim());
	}, 300);

	if (keyword !== shownKeyword) {
		setShownKeyword(keyword);
		if (keyword !== input.trim()) {
			setInput(keyword);
			setExternalSync((count) => count + 1);
		}
	}

	useEffect(() => {
		if (externalSync > 0) {
			cancelKeyword();
		}
	}, [externalSync, cancelKeyword]);

	const searching = keyword !== "";
	const options = {
		enabled: searching,
		placeholderData: keepPreviousData,
		meta: { notifyOnError: true },
	};
	const users = useInfiniteQuery({ ...searchUsersQuery(keyword), ...options });
	const posts = useInfiniteQuery({ ...searchPostsQuery(keyword), ...options });

	return (
		<div className="p-4">
			<TextInput
				leftSection={<IconSearch />}
				placeholder="キーワード検索"
				value={input}
				onChange={(e) => {
					setInput(e.target.value);
					commitKeyword(e.target.value);
				}}
			/>
			<Tabs
				value={tab}
				onChange={onTabChange}
				tabs={[
					{
						value: "post",
						label: "投稿",
						panel: searching && (
							<Results isLoading={posts.isLoading}>
								{posts.data?.map((post) => {
									return <Post key={post.id} post={post} />;
								})}
								<NextPageSentinel query={posts} />
							</Results>
						),
					},
					{
						value: "user",
						label: "ユーザー",
						panel: searching && (
							<Results isLoading={users.isLoading}>
								{users.data?.map((user) => {
									return <UserItem key={user.id} user={user} />;
								})}
								<NextPageSentinel query={users} />
							</Results>
						),
					},
				]}
			/>
		</div>
	);
};
