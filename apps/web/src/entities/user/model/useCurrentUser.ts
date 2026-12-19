import { useQuery } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";

import { currentUserQuery } from "../api/queries";
import type { LoginUser } from "@/shared/api";

export const useCurrentUser = (): Accessor<LoginUser> => {
	const query = useQuery(() => currentUserQuery());
	return () => {
		const data = query.data;
		if (!data) {
			throw new Error("ユーザーが見つかりません。");
		}
		return data;
	};
};
