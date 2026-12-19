import { onSettled } from "solid-js";

export const useDebouncedCallback = <A extends unknown[]>(
	callback: (...args: A) => void,
	delay: number,
) => {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const cancel = () => {
		clearTimeout(timer);
	};
	onSettled(() => cancel);
	const run = (...args: A) => {
		clearTimeout(timer);
		timer = setTimeout(() => callback(...args), delay);
	};
	return { run, cancel };
};
