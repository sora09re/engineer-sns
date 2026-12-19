import { Dynamic } from "@solidjs/web";
import { createSignal, onSettled } from "solid-js";

import { ActionIcon } from "./ActionIcon";
import { IconCheck, IconCopy, IconX } from "./icons";
import { Tooltip } from "./Tooltip";

interface CopyButtonProps {
	value: string;
}

type Status = "idle" | "copied" | "failed";

const views = {
	idle: { label: "Copy", class: "text-gray-6! dark:text-gray-0!", icon: IconCopy },
	copied: { label: "Copied", class: "text-teal-6!", icon: IconCheck },
	failed: { label: "Copy failed", class: "text-danger!", icon: IconX },
} as const;

export const CopyButton = (props: CopyButtonProps) => {
	const [status, setStatus] = createSignal<Status>("idle");
	let timer: ReturnType<typeof setTimeout> | undefined;
	onSettled(() => {
		return () => {
			clearTimeout(timer);
		};
	});

	const settle = (next: Status) => {
		clearTimeout(timer);
		setStatus(next);
		timer = setTimeout(() => setStatus("idle"), 2000);
	};

	const view = () => views[status()];
	return (
		<Tooltip label={view().label} position="right">
			<ActionIcon
				aria-label={view().label}
				class={view().class}
				onClick={() => {
					navigator.clipboard.writeText(props.value).then(
						() => settle("copied"),
						() => settle("failed"),
					);
				}}
			>
				<Dynamic component={view().icon} size="1.5rem" />
			</ActionIcon>
		</Tooltip>
	);
};
