import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useEffect, useState } from "react";

import { ActionIcon } from "./ActionIcon";
import { Tooltip } from "./Tooltip";

interface CopyButtonProps {
	value: string;
}

export const CopyButton = ({ value }: CopyButtonProps) => {
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (!copied) {
			return;
		}
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => {
			clearTimeout(timer);
		};
	}, [copied]);

	const label = copied ? "Copied" : "Copy";
	return (
		<Tooltip label={label} position="right">
			<ActionIcon
				aria-label={label}
				className={copied ? "text-teal-6!" : "text-gray-6! dark:text-gray-0!"}
				onClick={() => {
					void navigator.clipboard.writeText(value).then(() => setCopied(true));
				}}
			>
				{copied ? <IconCheck size="1.5rem" /> : <IconCopy size="1.5rem" />}
			</ActionIcon>
		</Tooltip>
	);
};
