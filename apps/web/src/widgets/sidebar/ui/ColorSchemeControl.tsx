import { IconDeviceDesktop, IconMoon, IconSun } from "@tabler/icons-react";

import { setColorScheme, useColorScheme } from "@/shared/lib";

const options = [
	{ value: "auto", label: "システム", Icon: IconDeviceDesktop },
	{ value: "light", label: "ライト", Icon: IconSun },
	{ value: "dark", label: "ダーク", Icon: IconMoon },
] as const;

export const ColorSchemeControl = () => {
	const colorScheme = useColorScheme();

	return (
		<div
			role="radiogroup"
			aria-label="テーマ"
			className="flex rounded-sm bg-gray-1 p-1 dark:bg-dark-8"
		>
			{options.map(({ value, label, Icon }) => {
				return (
					<label
						key={value}
						title={label}
						className="flex flex-1 cursor-pointer items-center justify-center rounded-sm py-[3px] text-gray-7 has-checked:bg-surface has-checked:text-bright has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-primary dark:text-dark-1 dark:has-checked:bg-dark-5"
					>
						<input
							type="radio"
							name="color-scheme"
							value={value}
							checked={colorScheme === value}
							className="sr-only"
							onChange={() => setColorScheme(value)}
						/>
						<Icon size="1.2rem" stroke={1.5} aria-hidden />
						<span className="sr-only">{label}</span>
					</label>
				);
			})}
		</div>
	);
};
