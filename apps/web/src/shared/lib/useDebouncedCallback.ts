import { useCallback, useEffect, useMemo, useRef } from "react";

export const useDebouncedCallback = <A extends unknown[]>(
	callback: (...args: A) => void,
	delay: number,
) => {
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const latest = useRef(callback);
	useEffect(() => {
		latest.current = callback;
	});
	const cancel = useCallback(() => {
		clearTimeout(timer.current);
	}, []);
	useEffect(() => cancel, [cancel]);
	const run = useCallback(
		(...args: A) => {
			clearTimeout(timer.current);
			timer.current = setTimeout(() => {
				latest.current(...args);
			}, delay);
		},
		[delay],
	);
	return useMemo(() => ({ run, cancel }), [run, cancel]);
};
