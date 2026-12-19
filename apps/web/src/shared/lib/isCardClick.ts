import type { MouseEvent } from "react";

const controls = "a, button, [role='button'], pre, dialog, [role='menu']";

export const isCardClick = (event: MouseEvent<HTMLElement>) => {
	const target = event.target;
	if (!(target instanceof Element)) {
		return false;
	}
	const control = target.closest(controls);
	return (
		event.currentTarget.contains(target) &&
		(control === null || !event.currentTarget.contains(control))
	);
};
