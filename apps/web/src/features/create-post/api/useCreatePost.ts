import { useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";

import { afterPostCreated, api, parse } from "@/shared/api";

export interface NewPost {
	content: string;
	parentPostId?: string;
}

const mutationKey = ["createPost"] as const;

export const useCreatePost = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationKey,
		mutationFn: async ({ content, parentPostId }: NewPost) => {
			const response =
				parentPostId === undefined
					? await api.api.posts.$post({ json: { content } })
					: await api.api.posts[":postId"].comments.$post({
							param: { postId: parentPostId },
							json: { content },
						});
			return parse(response);
		},
		onSuccess: (created) => afterPostCreated(queryClient, created),
	});
};

export const usePendingPosts = () => {
	return useMutationState({
		filters: {
			mutationKey,
			status: "pending",
			predicate: (mutation) => {
				return (mutation.state.variables as NewPost).parentPostId === undefined;
			},
		},
		select: (mutation) => {
			return {
				mutationId: mutation.mutationId,
				content: (mutation.state.variables as NewPost).content,
				submittedAt: mutation.state.submittedAt,
			};
		},
	}).reverse();
};
