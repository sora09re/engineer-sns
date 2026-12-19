import type { JSX } from "@solidjs/web";

export const FullScreenCenter = (props: { children: JSX.Element }) => {
	return <div class="flex h-screen items-center justify-center">{props.children}</div>;
};
