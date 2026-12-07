import { createSignal, onSettled } from "solid-js";

import { ActionIcon } from "./ActionIcon";
import { IconCheck, IconCopy } from "./icons";
import { Tooltip } from "./Tooltip";

interface CopyButtonProps {
	value: string;
}

export const CopyButton = (props: CopyButtonProps) => {
	const [copied, setCopied] = createSignal(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	onSettled(() => {
		return () => {
			clearTimeout(timer);
		};
	});

	const copy = () => {
		void navigator.clipboard.writeText(props.value).then(() => {
			clearTimeout(timer);
			setCopied(true);
			timer = setTimeout(() => setCopied(false), 2000);
		});
	};

	const label = () => (copied() ? "Copied" : "Copy");
	return (
		<Tooltip label={label()} position="right">
			<ActionIcon
				aria-label={label()}
				class={copied() ? "text-teal-6!" : "text-gray-6! dark:text-gray-0!"}
				onClick={copy}
			>
				{copied() ? <IconCheck size="1.5rem" /> : <IconCopy size="1.5rem" />}
			</ActionIcon>
		</Tooltip>
	);
};
