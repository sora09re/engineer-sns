import { useRouter } from "@tanstack/react-router";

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
