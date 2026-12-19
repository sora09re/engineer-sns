import type { JSX } from "@solidjs/web";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/solid-query";
import { createEffect, createSignal, For, Show } from "solid-js";

import { searchPostsQuery } from "@/entities/post";
import { searchUsersQuery } from "@/entities/user";
import { useDebouncedCallback } from "@/shared/lib";
import { IconSearch, Loader, NextPageSentinel, Tabs, TextInput } from "@/shared/ui";
import { Post } from "@/widgets/post-card";
import { UserItem } from "@/widgets/user-card";

const Results = (props: { isLoading: boolean; children: JSX.Element }) => {
	return (
		<Show
			when={!props.isLoading}
			fallback={
				<div class="mt-[300px] flex justify-center">
					<Loader />
				</div>
			}
		>
			{props.children}
		</Show>
	);
};

export type SearchTab = "post" | "user";

interface SearchPageProps {
	keyword: string;
	tab: SearchTab;
	onKeywordChange: (keyword: string) => void;
	onTabChange: (tab: SearchTab) => void;
}

export const SearchPage = (props: SearchPageProps) => {
	const { run: commitKeyword, cancel: cancelKeyword } = useDebouncedCallback((value: string) => {
		props.onKeywordChange(value.trim());
	}, 300);
	let shownKeyword = props.keyword;
	const [input, setInput] = createSignal(props.keyword);

	createEffect(
		() => props.keyword,
		(keyword) => {
			if (keyword !== shownKeyword) {
				shownKeyword = keyword;
				if (keyword !== input().trim()) {
					cancelKeyword();
					setInput(keyword);
				}
			}
		},
	);

	const searching = () => props.keyword !== "";
	const searchQuery = <Q extends object>(query: Q): Q => {
		return {
			...query,
			enabled: searching(),
			placeholderData: keepPreviousData,
			meta: { notifyOnError: true },
		};
	};
	const users = useInfiniteQuery(() => searchQuery(searchUsersQuery(props.keyword)));
	const posts = useInfiniteQuery(() => searchQuery(searchPostsQuery(props.keyword)));

	return (
		<div class="p-4">
			<TextInput
				leftSection={<IconSearch />}
				placeholder="キーワード検索"
				value={input()}
				onInput={(e) => {
					setInput(e.currentTarget.value);
					commitKeyword(e.currentTarget.value);
				}}
			/>
			<Tabs
				value={props.tab}
				onChange={props.onTabChange}
				tabs={[
					{
						value: "post",
						label: "投稿",
						panel: () => (
							<Show when={searching() && !posts.isError}>
								<Results isLoading={posts.isLoading}>
									<For each={posts.data}>{(post) => <Post post={post} />}</For>
									<NextPageSentinel query={posts} />
								</Results>
							</Show>
						),
					},
					{
						value: "user",
						label: "ユーザー",
						panel: () => (
							<Show when={searching() && !users.isError}>
								<Results isLoading={users.isLoading}>
									<For each={users.data}>{(user) => <UserItem user={user} />}</For>
									<NextPageSentinel query={users} />
								</Results>
							</Show>
						),
					},
				]}
			/>
		</div>
	);
};
