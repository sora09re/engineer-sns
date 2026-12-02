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
	variables: {},
	light: {
		"--mantine-color-gray-light-color": "var(--mantine-color-gray-6)",
		"--mantine-color-gray-light": "var(--mantine-color-gray-0)",
	},
	dark: {},
});
