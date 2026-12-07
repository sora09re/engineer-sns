const controls = "a, button, [role='button'], pre";

export const isCardClick = (event: MouseEvent & { currentTarget: HTMLElement }) => {
	const target = event.target as Element;
	const control = target.closest(controls);
	return (
		event.currentTarget.contains(target) &&
		(control === null || !event.currentTarget.contains(control))
	);
};
