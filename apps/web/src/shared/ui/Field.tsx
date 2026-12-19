import type { JSX } from "@solidjs/web";
import { createUniqueId, omit, Show } from "solid-js";

const control =
	"block w-full rounded-sm border border-input-border bg-surface px-3 dark:bg-dark-6 text-sm text-text outline-none placeholder:text-input-placeholder focus:border-primary";

interface FieldProps {
	label?: string;
	withAsterisk?: boolean;
}

const Label = (props: FieldProps & { id: string }) => {
	return (
		<Show when={props.label}>
			<label for={props.id} class="inline-block text-sm leading-[1.55] font-medium text-label">
				{props.label}
				<Show when={props.withAsterisk}>
					<span class="pl-1 text-danger" aria-hidden="true">
						*
					</span>
				</Show>
			</label>
		</Show>
	);
};

interface TextInputProps extends JSX.InputHTMLAttributes<HTMLInputElement>, FieldProps {
	leftSection?: JSX.Element;
}

export const TextInput = (props: TextInputProps) => {
	const id = createUniqueId();
	const rest = omit(props, "label", "withAsterisk", "leftSection", "class");
	return (
		<div>
			<Label id={id} label={props.label} withAsterisk={props.withAsterisk} />
			<div class="relative">
				<Show when={props.leftSection}>
					<span class="pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center text-gray-5">
						{props.leftSection}
					</span>
				</Show>
				<input
					id={id}
					aria-required={props.withAsterisk ? "true" : undefined}
					class={[control, "h-9", { "pl-9": !!props.leftSection }, props.class]}
					{...rest}
				/>
			</div>
		</div>
	);
};

interface TextareaProps extends JSX.TextareaHTMLAttributes<HTMLTextAreaElement>, FieldProps {
	autosize?: boolean;
}

export const Textarea = (props: TextareaProps) => {
	const id = createUniqueId();
	const rest = omit(props, "label", "withAsterisk", "autosize", "class");
	return (
		<div>
			<Label id={id} label={props.label} withAsterisk={props.withAsterisk} />
			<textarea
				id={id}
				aria-required={props.withAsterisk ? "true" : undefined}
				class={[
					control,
					"resize-none py-[5.5px] leading-[1.55]",
					{ "field-sizing-content": props.autosize ?? false },
					props.class,
				]}
				{...rest}
			/>
		</div>
	);
};
