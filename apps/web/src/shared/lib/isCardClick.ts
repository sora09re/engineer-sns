import type { MouseEvent } from "react";

const controls = "a, button, [role='button'], pre";

export const isCardClick = (event: MouseEvent<HTMLElement>) => {
	const target = event.target as Element;
	const control = target.closest(controls);
	return (
		event.currentTarget.contains(target) &&
		(control === null || !event.currentTarget.contains(control))
	);
};
