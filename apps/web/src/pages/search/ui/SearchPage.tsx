import { Box, Center, Loader, Tabs, TextInput } from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import { IconSearch } from "@tabler/icons-react";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { searchPostsQuery } from "@/entities/post";
import { searchUsersQuery } from "@/entities/user";
import { NextPageSentinel } from "@/shared/ui";
import { Post } from "@/widgets/post-card";
import { UserItem } from "@/widgets/user-card";

const Results = ({ isLoading, children }: { isLoading: boolean; children: ReactNode }) => {
	if (isLoading) {
		return (
			<Center mt={300}>
				<Loader />
			</Center>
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
	const commitKeyword = useDebouncedCallback((value: string) => {
		onKeywordChange(value.trim());
	}, 300);

	if (keyword !== shownKeyword) {
		setShownKeyword(keyword);
		if (keyword !== input.trim()) {
			setInput(keyword);
		}
	}

	const searching = keyword !== "";
	const options = { enabled: searching, placeholderData: keepPreviousData };
	const users = useInfiniteQuery({ ...searchUsersQuery(keyword), ...options });
	const posts = useInfiniteQuery({ ...searchPostsQuery(keyword), ...options });

	return (
		<Box p="md">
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
				onChange={(value) => {
					onTabChange(value === "user" ? "user" : "post");
				}}
				mt="md"
			>
				<Tabs.List grow justify="center">
					<Tabs.Tab value="post">投稿</Tabs.Tab>
					<Tabs.Tab value="user">ユーザー</Tabs.Tab>
				</Tabs.List>
				<Tabs.Panel value="post">
					{searching && (
						<Results isLoading={posts.isLoading}>
							{posts.data?.map((post) => {
								return <Post key={post.id} post={post} />;
							})}
							<NextPageSentinel query={posts} />
						</Results>
					)}
				</Tabs.Panel>
				<Tabs.Panel value="user">
					{searching && (
						<Results isLoading={users.isLoading}>
							{users.data?.map((user) => {
								return <UserItem key={user.id} user={user} />;
							})}
							<NextPageSentinel query={users} />
						</Results>
					)}
				</Tabs.Panel>
			</Tabs>
		</Box>
	);
};
