interface FindsByRole<L> {
	getByRole(role: "article" | "alert"): { filter(options: { hasText: string }): L };
}

export const postCard = <L>(screen: FindsByRole<L>, text: string) => {
	return screen.getByRole("article").filter({ hasText: text });
};

export const notification = <L>(screen: FindsByRole<L>, message: string) => {
	return screen.getByRole("alert").filter({ hasText: message });
};
