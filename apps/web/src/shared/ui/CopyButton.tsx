import { IconCheck, IconCopy, IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

import { ActionIcon } from "./ActionIcon";
import { Tooltip } from "./Tooltip";

interface CopyButtonProps {
	value: string;
}

type Status = "idle" | "copied" | "failed";

const views = {
	idle: { label: "Copy", className: "text-gray-6! dark:text-gray-0!", icon: IconCopy },
	copied: { label: "Copied", className: "text-teal-6!", icon: IconCheck },
	failed: { label: "Copy failed", className: "text-danger!", icon: IconX },
} as const;

export const CopyButton = ({ value }: CopyButtonProps) => {
	const [status, setStatus] = useState<Status>("idle");
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	useEffect(() => {
		return () => {
			clearTimeout(timer.current);
		};
	}, []);

	const settle = (next: Status) => {
		clearTimeout(timer.current);
		setStatus(next);
		timer.current = setTimeout(() => setStatus("idle"), 2000);
	};

	const { label, className, icon: Icon } = views[status];
	return (
		<Tooltip label={label} position="right">
			<ActionIcon
				aria-label={label}
				className={className}
				onClick={() => {
					navigator.clipboard.writeText(value).then(
						() => settle("copied"),
						() => settle("failed"),
					);
				}}
			>
				<Icon size="1.5rem" />
			</ActionIcon>
		</Tooltip>
	);
};
