import { useNavigate } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { queryOptions, useQuery } from "@tanstack/solid-query";
import { createEffect, Show } from "solid-js";

import { type Account, getSignedInAccount } from "@/entities/account";
import { currentUserQuery } from "@/entities/user";

const homes = {
	signedOut: "/auth/signin",
	unregistered: "/auth/new-user",
	registered: "/",
} as const;

export const accountQuery = () => {
	return queryOptions({
		queryKey: ["account"] as const,
		queryFn: getSignedInAccount,
		staleTime: 0,
	});
};

const Redirect = (props: { to: string; replace?: boolean }) => {
	const navigate = useNavigate();
	createEffect(
		() => props.to,
		(to) => {
			navigate(to, { replace: props.replace ?? true });
		},
	);
	return null;
};

const WhenRegistered = (props: { children: JSX.Element }) => {
	const currentUser = useQuery(() => currentUserQuery());
	return (
		<Show when={currentUser.data} fallback={<Redirect to={homes.unregistered} />}>
			{props.children}
		</Show>
	);
};

const WhenUnregistered = (props: {
	account: Account;
	children: (account: Account) => JSX.Element;
}) => {
	const currentUser = useQuery(() => currentUserQuery());
	return (
		<Show when={!currentUser.data} fallback={<Redirect to={homes.registered} />}>
			{props.children(props.account)}
		</Show>
	);
};

const RedirectSignedIn = (props: { replace?: boolean }) => {
	const currentUser = useQuery(() => currentUserQuery());
	return (
		<Redirect
			to={currentUser.data ? homes.registered : homes.unregistered}
			replace={props.replace}
		/>
	);
};

export const RequireRegistered = (props: { children: JSX.Element }) => {
	const account = useQuery(() => accountQuery());
	return (
		<Show when={account.data} fallback={<Redirect to={homes.signedOut} />}>
			<WhenRegistered>{props.children}</WhenRegistered>
		</Show>
	);
};

export const RequireUnregistered = (props: { children: (account: Account) => JSX.Element }) => {
	const account = useQuery(() => accountQuery());
	return (
		<Show when={account.data} fallback={<Redirect to={homes.signedOut} />}>
			{(signedIn) => <WhenUnregistered account={signedIn()}>{props.children}</WhenUnregistered>}
		</Show>
	);
};

export const RequireSignedOut = (props: { replace?: boolean; children: JSX.Element }) => {
	const account = useQuery(() => accountQuery());
	return (
		<Show when={!account.data} fallback={<RedirectSignedIn replace={props.replace} />}>
			{props.children}
		</Show>
	);
};
