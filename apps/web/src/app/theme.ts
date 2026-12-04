import {
	ActionIcon,
	Avatar,
	Input,
	InputWrapper,
	Menu,
	Tabs,
	createTheme,
	type CSSVariablesResolver,
	type MantineColorsTuple,
	alpha,
} from "@mantine/core";

import classes from "./theme.module.css";

const dark: MantineColorsTuple = [
	"#C1C2C5",
	"#A6A7AB",
	"#909296",
	"#5c5f66",
	"#373A40",
	"#2C2E33",
	"#25262b",
	"#1A1B1E",
	"#141517",
	"#101113",
];

export const theme = createTheme({
	colors: { dark },
	defaultRadius: "sm",
	spacing: { xl: "1.5rem" },
	components: {
		ActionIcon: ActionIcon.extend({ defaultProps: { variant: "subtle", color: "gray" } }),
		Avatar: Avatar.extend({ defaultProps: { radius: "sm" } }),
		Input: Input.extend({
			classNames: { section: classes.inputSection, wrapper: classes.inputWrapper },
		}),
		InputWrapper: InputWrapper.extend({
			classNames: { label: classes.inputLabel, required: classes.inputRequired },
		}),
		Tabs: Tabs.extend({ classNames: { tabLabel: classes.tabLabel } }),
		Menu: Menu.extend({ defaultProps: { middlewares: { shift: { padding: 0 } } } }),
	},
});

export const cssVariablesResolver: CSSVariablesResolver = () => ({
	variables: {
		"--app-border": "1px solid var(--app-color-border)",
	},
	light: {
		"--mantine-color-gray-light-color": "var(--mantine-color-gray-6)",
		"--mantine-color-gray-light": "var(--mantine-color-gray-0)",
		"--app-color-border": "var(--mantine-color-gray-2)",
		"--app-color-label": "var(--mantine-color-gray-9)",
		"--app-color-link": "#197ABC",
		"--app-color-placeholder": "var(--mantine-color-gray-0)",
	},
	dark: {
		"--mantine-color-dark-outline": "var(--mantine-color-dark-0)",
		"--mantine-color-dark-outline-hover": alpha(dark[0], 0.05),
		"--app-color-border": "var(--mantine-color-dark-4)",
		"--app-color-label": "var(--mantine-color-dark-0)",
		"--app-color-link": "var(--mantine-color-blue-4)",
		"--app-color-placeholder": "var(--mantine-color-dark-6)",
	},
});
