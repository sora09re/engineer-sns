import type { JSX } from "@solidjs/web";
import { createEffect, createUniqueId, Show } from "solid-js";

import { ActionIcon } from "./ActionIcon";

const CloseIcon = () => {
	return (
		<svg viewBox="0 0 15 15" fill="none" width="70%" height="70%" aria-hidden="true">
			<path
				d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z"
				fill="currentColor"
				fill-rule="evenodd"
				clip-rule="evenodd"
			/>
		</svg>
	);
};

type ModalProps = {
	opened: boolean;
	onClose: () => void;
	size?: number;
	centered?: boolean;
	children: JSX.Element;
} & ({ title: string; ariaLabel?: never } | { ariaLabel: string; title?: never });

export const Modal = (props: ModalProps) => {
	let dialog!: HTMLDialogElement;
	let pressedBackdrop = false;
	const titleId = createUniqueId();

	createEffect(
		() => props.opened,
		(opened) => {
			if (opened && !dialog.open) {
				dialog.showModal();
			} else if (!opened && dialog.open) {
				dialog.close();
			}
		},
	);

	return (
		<dialog
			ref={(element) => {
				dialog = element;
			}}
			aria-labelledby={props.title === undefined ? undefined : titleId}
			aria-label={props.ariaLabel}
			class={[
				"m-auto w-[calc(100%-2rem)] rounded-sm bg-surface text-text shadow-[0_1px_3px_rgb(0_0_0/5%),0_36px_28px_-7px_rgb(0_0_0/5%),0_17px_17px_-7px_rgb(0_0_0/4%)] backdrop:bg-black/60",
				{ "mt-[5dvh]": !props.centered },
			]}
			style={{ "max-width": `${props.size ?? 440}px` }}
			onCancel={(event) => {
				event.preventDefault();
				props.onClose();
			}}
			onPointerDown={(event) => {
				pressedBackdrop = event.target === event.currentTarget;
			}}
			onClick={(event) => {
				event.stopPropagation();
				const fromBackdrop = pressedBackdrop;
				pressedBackdrop = false;
				if (fromBackdrop && event.target === event.currentTarget) {
					props.onClose();
				}
			}}
		>
			<Show when={props.opened}>
				<div class="flex items-center justify-between gap-4 py-4 pr-[11px] pl-4">
					<Show when={props.title !== undefined} fallback={<span />}>
						<h2 id={titleId} class="text-base leading-none font-normal">
							{props.title}
						</h2>
					</Show>
					<ActionIcon aria-label="閉じる" onClick={() => props.onClose()}>
						<CloseIcon />
					</ActionIcon>
				</div>
				<div class="px-4 pb-4">{props.children}</div>
			</Show>
		</dialog>
	);
};
