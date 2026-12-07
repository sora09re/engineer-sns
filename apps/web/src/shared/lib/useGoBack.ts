import { useRouter } from "@tanstack/solid-router";

export const useGoBack = () => {
	const router = useRouter();
	return () => {
		if (router.history.canGoBack()) {
			router.history.back();
		} else {
			void router.navigate({ to: "/" });
		}
	};
};
