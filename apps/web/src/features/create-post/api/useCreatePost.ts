import {
	type Mutation,
	useMutation,
	useMutationState,
	useQueryClient,
} from "@tanstack/solid-query";

import { afterPostCreated, api, parse } from "@/shared/api";

export interface NewPost {
	content: string;
	parentPostId?: string;
}

const mutationKey = ["createPost"] as const;

const newPostOf = (mutation: Mutation): NewPost => {
	return mutation.state.variables as NewPost;
};

export const useCreatePost = () => {
	const queryClient = useQueryClient();
	return useMutation(() => ({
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
	}));
};

export const usePendingPosts = () => {
	const pending = useMutationState(() => ({
		filters: {
			mutationKey,
			status: "pending",
			predicate: (mutation) => {
				return newPostOf(mutation).parentPostId === undefined;
			},
		},
		select: (mutation) => {
			return {
				mutationId: mutation.mutationId,
				content: newPostOf(mutation).content,
				submittedAt: mutation.state.submittedAt,
			};
		},
	}));
	return () => [...pending()].reverse();
};
