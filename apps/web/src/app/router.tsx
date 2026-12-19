import {
	createRouter,
	defineRoute,
	defineRoutes,
	intentPreload,
	useLocation,
	useNavigate,
	useRouteMatches,
	useSearchParams,
} from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { QueryCache, QueryClient } from "@tanstack/solid-query";
import { createEffect, Errored, lazy, Loading } from "solid-js";

import { commentsQuery, postDetail, timelinePostsQuery, userPostsQuery } from "@/entities/post";
import { followeesQuery, followersQuery, userProfileDetail } from "@/entities/user";
import type { FollowsTab } from "@/pages/follows";
import type { SearchTab } from "@/pages/search";
import { NotFoundError } from "@/shared/api";
import { createAppHistory, errorNotification, notifications, pageTitle } from "@/shared/lib";
import { CenteredLoader, ErrorView, NotFoundView } from "@/shared/ui";
import { Sidebar, sideBarWidthBase } from "@/widgets/sidebar";

import { RequireRegistered, RequireSignedOut, RequireUnregistered } from "./session";

declare module "@solidjs/router" {
	interface RouteInfo {
		title?: string;
	}
}

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 30_000,
		},
	},
	queryCache: new QueryCache({
		onError: (_error, query) => {
			if (query.state.data === undefined && query.meta?.notifyOnError !== true) {
				return;
			}
			notifications.show({
				id: "query-error",
				...errorNotification("データの取得に失敗しました。"),
			});
		},
	}),
});

const TimelinePage = lazy(() =>
	import("@/pages/timeline").then((m) => ({ default: m.TimelinePage })),
);
const SearchPage = lazy(() => import("@/pages/search").then((m) => ({ default: m.SearchPage })));
const PostDetailPage = lazy(() =>
	import("@/pages/post-detail").then((m) => ({ default: m.PostDetailPage })),
);
const ProfilePage = lazy(() => import("@/pages/profile").then((m) => ({ default: m.ProfilePage })));
const FollowsPage = lazy(() => import("@/pages/follows").then((m) => ({ default: m.FollowsPage })));
const SignInPage = lazy(() => import("@/pages/sign-in").then((m) => ({ default: m.SignInPage })));
const NewUserForm = lazy(() =>
	import("@/pages/new-user").then((m) => ({ default: m.NewUserForm })),
);
const CallbackErrorPage = lazy(() =>
	import("@/pages/auth-callback").then((m) => ({ default: m.CallbackErrorPage })),
);

const searchUrl = (keyword: string, tab: SearchTab) => {
	const params = new URLSearchParams();
	if (keyword !== "") {
		params.set("q", keyword);
	}
	if (tab === "user") {
		params.set("tab", "user");
	}
	const query = params.toString();
	return query === "" ? "/search" : `/search?${query}`;
};

const AuthedLayout = (props: { children?: JSX.Element }) => {
	return (
		<RequireRegistered>
			<div class="flex">
				<Sidebar />
				<main class="w-full" style={{ "margin-left": `${sideBarWidthBase}px` }}>
					<Loading fallback={<CenteredLoader />}>{props.children}</Loading>
				</main>
			</div>
		</RequireRegistered>
	);
};

const SearchRoute = () => {
	const [search] = useSearchParams();
	const navigate = useNavigate();
	const keyword = () => (typeof search.q === "string" ? search.q : "");
	const tab = (): SearchTab => (search.tab === "user" ? "user" : "post");

	return (
		<SearchPage
			keyword={keyword()}
			tab={tab()}
			onKeywordChange={(next) => {
				navigate(searchUrl(next, tab()), { replace: true, scroll: false });
			}}
			onTabChange={(next) => {
				navigate(searchUrl(keyword(), next), { replace: true, scroll: false });
			}}
		/>
	);
};

const CallbackRoute = () => {
	const [search] = useSearchParams();
	const errorDescription = () =>
		typeof search.error_description === "string" ? search.error_description : undefined;

	return (
		<RequireSignedOut replace>
			<CallbackErrorPage errorDescription={errorDescription()} />
		</RequireSignedOut>
	);
};

const routes = defineRoutes([
	defineRoute({
		path: "/auth/signin",
		info: { title: "ログイン" },
		component: () => (
			<RequireSignedOut>
				<SignInPage />
			</RequireSignedOut>
		),
	}),
	defineRoute({
		path: "/auth/new-user",
		info: { title: "ユーザー新規登録" },
		component: () => (
			<RequireUnregistered>{(account) => <NewUserForm account={account} />}</RequireUnregistered>
		),
	}),
	defineRoute({
		path: "/auth/callback",
		component: CallbackRoute,
	}),
	defineRoute({
		component: AuthedLayout,
		children: [
			defineRoute({
				path: "/",
				info: { title: "ホーム" },
				preload: () => {
					void queryClient.prefetchInfiniteQuery(timelinePostsQuery());
				},
				component: TimelinePage,
			}),
			defineRoute({
				path: "/search",
				info: { title: "検索" },
				component: SearchRoute,
			}),
			defineRoute({
				path: "/posts/:postId",
				info: { title: "投稿" },
				preload: ({ params }) => {
					void postDetail.load(queryClient, params.postId);
					void queryClient.prefetchInfiniteQuery(commentsQuery(params.postId));
				},
				component: (props) => <PostDetailPage postId={props.params.postId} />,
			}),
			defineRoute({
				path: "/profile/:userId",
				info: { title: "プロフィール" },
				preload: ({ params }) => {
					void userProfileDetail.load(queryClient, params.userId);
					void queryClient.prefetchInfiniteQuery(userPostsQuery(params.userId));
				},
				component: (props) => <ProfilePage userId={props.params.userId} />,
			}),
			defineRoute({
				path: "/profile/:userId/follows",
				info: { title: "フォロー" },
				preload: ({ params }) => {
					void userProfileDetail.load(queryClient, params.userId);
					void queryClient.prefetchInfiniteQuery(followersQuery(params.userId));
					void queryClient.prefetchInfiniteQuery(followeesQuery(params.userId));
				},
				component: (props) => {
					const [search, setSearch] = useSearchParams();
					const tab = (): FollowsTab => (search.tab === "followees" ? "followees" : "followers");
					return (
						<FollowsPage
							userId={props.params.userId}
							tab={tab()}
							onTabChange={(next) => {
								setSearch({ tab: next }, { replace: true });
							}}
						/>
					);
				},
			}),
		],
	}),
	defineRoute({
		path: "*404",
		component: NotFoundView,
	}),
]);

const RouteError = (props: { error: unknown; reset: () => void }) => {
	const location = useLocation();
	const failedPath = location.pathname;
	createEffect(
		() => location.pathname,
		(pathname) => {
			if (pathname !== failedPath) {
				props.reset();
			}
		},
	);
	return props.error instanceof NotFoundError ? (
		<NotFoundView />
	) : (
		<ErrorView error={props.error} reset={props.reset} />
	);
};

export const AppShell = (props: { children?: JSX.Element }) => {
	const matches = useRouteMatches();
	createEffect(
		() => {
			const list = matches();
			for (let i = list.length - 1; i >= 0; i--) {
				const candidate = list[i]?.route.info?.title;
				if (candidate) {
					return candidate;
				}
			}
			return undefined;
		},
		(title) => {
			document.title = pageTitle(title);
		},
	);

	return (
		<Errored fallback={(err, reset) => <RouteError error={err()} reset={reset} />}>
			<Loading fallback={<CenteredLoader />}>{props.children}</Loading>
		</Errored>
	);
};

export const Router = createRouter({
	routes,
	history: createAppHistory(),
	preloadLinks: intentPreload(),
	scrollRestoration: true,
});
