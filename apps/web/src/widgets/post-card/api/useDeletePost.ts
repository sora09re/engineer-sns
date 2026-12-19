import { useMutation, useQueryClient } from "@tanstack/solid-query";

import { afterPostDeleted, api, ensureOk } from "@/shared/api";

export const useDeletePost = () => {
	const queryClient = useQueryClient();
	return useMutation(() => ({
		mutationFn: async (postId: string) => {
			await ensureOk(await api.api.posts[":postId"].$delete({ param: { postId } }));
		},
		onSuccess: (_, postId) => afterPostDeleted(queryClient, postId),
	}));
};
