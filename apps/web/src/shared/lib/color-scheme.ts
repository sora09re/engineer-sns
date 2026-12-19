import { createSignal } from "solid-js";

export type ColorScheme = "auto" | "light" | "dark";

const storageKey = "mantine-color-scheme-value";
const darkQuery = "(prefers-color-scheme: dark)";

let unsaved: ColorScheme | null = null;

const stored = (): ColorScheme => {
	if (unsaved !== null) {
		return unsaved;
	}
	try {
		const value = window.localStorage.getItem(storageKey);
		return value === "light" || value === "dark" ? value : "auto";
	} catch {
		return "auto";
	}
};

const [colorScheme, setStoredColorScheme] = createSignal(stored());

const apply = (scheme: ColorScheme) => {
	const dark = scheme === "auto" ? window.matchMedia(darkQuery).matches : scheme === "dark";
	document.documentElement.setAttribute("data-color-scheme", dark ? "dark" : "light");
};

export const setColorScheme = (scheme: ColorScheme) => {
	try {
		window.localStorage.setItem(storageKey, scheme);
		unsaved = null;
	} catch {
		unsaved = scheme;
	}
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
