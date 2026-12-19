import { type ReactNode, useEffect, useId, useRef } from "react";

import { ActionIcon } from "./ActionIcon";

const CloseIcon = () => {
	return (
		<svg viewBox="0 0 15 15" fill="none" width="70%" height="70%" aria-hidden>
			<path
				d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z"
				fill="currentColor"
				fillRule="evenodd"
				clipRule="evenodd"
			/>
		</svg>
	);
};

type ModalProps = {
	opened: boolean;
	onClose: () => void;
	size?: number;
	centered?: boolean;
	children: ReactNode;
} & ({ title: string; ariaLabel?: never } | { ariaLabel: string; title?: never });

export const Modal = ({
	opened,
	onClose,
	title,
	ariaLabel,
	size = 440,
	centered = false,
	children,
}: ModalProps) => {
	const ref = useRef<HTMLDialogElement>(null);
	const pressedBackdrop = useRef(false);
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
			aria-labelledby={title === undefined ? undefined : titleId}
			aria-label={ariaLabel}
			className={`m-auto w-[calc(100%-2rem)] rounded-sm bg-surface text-text shadow-[0_1px_3px_rgb(0_0_0/5%),0_36px_28px_-7px_rgb(0_0_0/5%),0_17px_17px_-7px_rgb(0_0_0/4%)] backdrop:bg-black/60 ${centered ? "" : "mt-[5dvh]"}`}
			style={{ maxWidth: size }}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onPointerDown={(event) => {
				pressedBackdrop.current = event.target === event.currentTarget;
			}}
			onClick={(event) => {
				event.stopPropagation();
				const fromBackdrop = pressedBackdrop.current;
				pressedBackdrop.current = false;
				if (fromBackdrop && event.target === event.currentTarget) {
					onClose();
				}
			}}
		>
			{opened && (
				<>
					<div className="flex items-center justify-between gap-4 py-4 pr-[11px] pl-4">
						{title !== undefined ? (
							<h2 id={titleId} className="text-base leading-none font-normal">
								{title}
							</h2>
						) : (
							<span />
						)}
						<ActionIcon aria-label="閉じる" onClick={onClose}>
							<CloseIcon />
						</ActionIcon>
					</div>
					<div className="px-4 pb-4">{children}</div>
				</>
			)}
		</dialog>
	);
};
