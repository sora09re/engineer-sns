import { Dynamic } from "@solidjs/web";
import { For } from "solid-js";

import { setColorScheme, useColorScheme } from "@/shared/lib";
import { IconDeviceDesktop, IconMoon, IconSun } from "@/shared/ui";

const options = [
	{ value: "auto", label: "システム", Icon: IconDeviceDesktop },
	{ value: "light", label: "ライト", Icon: IconSun },
	{ value: "dark", label: "ダーク", Icon: IconMoon },
] as const;

export const ColorSchemeControl = () => {
	const colorScheme = useColorScheme();

	return (
		<div role="radiogroup" aria-label="テーマ" class="flex rounded-sm bg-gray-1 p-1 dark:bg-dark-8">
			<For each={options}>
				{(option) => {
					return (
						<label
							title={option.label}
							class="flex flex-1 cursor-pointer items-center justify-center rounded-sm py-[3px] text-gray-7 has-checked:bg-surface has-checked:text-bright has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-primary dark:text-dark-1 dark:has-checked:bg-dark-5"
						>
							<input
								type="radio"
								name="color-scheme"
								value={option.value}
								checked={colorScheme() === option.value}
								class="sr-only"
								onChange={() => setColorScheme(option.value)}
							/>
							<Dynamic component={option.Icon} size="1.2rem" stroke={1.5} aria-hidden="true" />
							<span class="sr-only">{option.label}</span>
						</label>
					);
				}}
			</For>
		</div>
	);
};
