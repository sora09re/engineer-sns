import { createSignal } from "solid-js";

export type ColorScheme = "auto" | "light" | "dark";

const storageKey = "mantine-color-scheme-value";
const darkQuery = "(prefers-color-scheme: dark)";

const stored = (): ColorScheme => {
	const value = window.localStorage.getItem(storageKey);
	return value === "light" || value === "dark" ? value : "auto";
};

const [colorScheme, setStoredColorScheme] = createSignal(stored());

const apply = (scheme: ColorScheme) => {
	const dark = scheme === "auto" ? window.matchMedia(darkQuery).matches : scheme === "dark";
	document.documentElement.setAttribute("data-color-scheme", dark ? "dark" : "light");
};

export const setColorScheme = (scheme: ColorScheme) => {
	window.localStorage.setItem(storageKey, scheme);
	apply(scheme);
	setStoredColorScheme(scheme);
};

export const watchColorScheme = () => {
	const media = window.matchMedia(darkQuery);
	const onChange = () => apply(stored());
	apply(stored());
	media.addEventListener("change", onChange);
	return () => {
		media.removeEventListener("change", onChange);
	};
};

export const useColorScheme = () => {
	return colorScheme;
};
