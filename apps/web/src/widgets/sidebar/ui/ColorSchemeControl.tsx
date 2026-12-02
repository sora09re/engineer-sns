import {
	Center,
	SegmentedControl,
	VisuallyHidden,
	useMantineColorScheme,
	type MantineColorScheme,
} from "@mantine/core";
import { IconDeviceDesktop, IconMoon, IconSun } from "@tabler/icons-react";

const options = [
	{ value: "auto", label: "システム", Icon: IconDeviceDesktop },
	{ value: "light", label: "ライト", Icon: IconSun },
	{ value: "dark", label: "ダーク", Icon: IconMoon },
] as const;

export const ColorSchemeControl = () => {
	const { colorScheme, setColorScheme } = useMantineColorScheme();

	return (
		<SegmentedControl<MantineColorScheme>
			fullWidth
			value={colorScheme}
			onChange={setColorScheme}
			data={options.map(({ value, label, Icon }) => {
				return {
					value,
					label: (
						<Center title={label}>
							<Icon size="1.2rem" stroke={1.5} />
							<VisuallyHidden>{label}</VisuallyHidden>
						</Center>
					),
				};
			})}
		/>
	);
};
