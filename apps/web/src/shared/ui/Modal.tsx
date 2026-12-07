import { IconX } from "@tabler/icons-react";
import { type ReactNode, useEffect, useId, useRef } from "react";

import { ActionIcon } from "./ActionIcon";

interface ModalProps {
	opened: boolean;
	onClose: () => void;
	title?: string;
	size?: number;
	centered?: boolean;
	children: ReactNode;
}

export const Modal = ({
	opened,
	onClose,
	title,
	size = 440,
	centered = false,
	children,
}: ModalProps) => {
	const ref = useRef<HTMLDialogElement>(null);
	const titleId = useId();

	useEffect(() => {
		const dialog = ref.current;
		if (!dialog) {
			return;
		}
		if (opened && !dialog.open) {
			dialog.showModal();
		} else if (!opened && dialog.open) {
			dialog.close();
		}
	}, [opened]);

	return (
		<dialog
			ref={ref}
			aria-labelledby={title ? titleId : undefined}
			className={`m-auto w-[calc(100%-2rem)] rounded-sm bg-surface p-4 text-text shadow-md backdrop:bg-black/60 ${centered ? "" : "mt-[5dvh]"}`}
			style={{ maxWidth: size }}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) {
					onClose();
				}
			}}
		>
			{opened && (
				<>
					<div className="mb-2 flex min-h-7 items-center justify-between gap-4">
						{title ? (
							<h2 id={titleId} className="text-base font-normal">
								{title}
							</h2>
						) : (
							<span />
						)}
						<ActionIcon aria-label="閉じる" onClick={onClose}>
							<IconX size="1.25rem" />
						</ActionIcon>
					</div>
					{children}
				</>
			)}
		</dialog>
	);
};
