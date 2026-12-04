import { Box, Center, Loader, Tabs, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconSearch } from "@tabler/icons-react";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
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

export const SearchPage = () => {
	const [keyword, setKeyword] = useState("");
	const [debouncedKeyword] = useDebouncedValue(keyword.trim(), 300);

	const searching = debouncedKeyword !== "";
	const options = { enabled: searching, placeholderData: keepPreviousData };
	const users = useQuery({ ...searchUsersQuery(debouncedKeyword), ...options });
	const posts = useInfiniteQuery({ ...searchPostsQuery(debouncedKeyword), ...options });

	return (
		<Box p="md">
			<TextInput
				leftSection={<IconSearch />}
				placeholder="キーワード検索"
				value={keyword}
				onChange={(e) => {
					return setKeyword(e.target.value);
				}}
			/>
			<Tabs defaultValue="post" mt="md">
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
						</Results>
					)}
				</Tabs.Panel>
			</Tabs>
		</Box>
	);
};
