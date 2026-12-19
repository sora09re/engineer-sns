import { Dynamic } from "@solidjs/web";
import { createSignal, For, onFlush, Show } from "solid-js";

import { type Icon, IconX } from "../ui/icons";
import { Loader } from "../ui/Loader";

export interface NotificationData {
	id?: string;
	title: string;
	message: string;
	color?: "red" | "green";
	icon?: Icon;
	autoClose?: number | false;
	withCloseButton?: boolean;
	loading?: { label: string };
}

type Shown = NotificationData & { id: string };

let shown: Shown[] = [];
const [list, setList] = createSignal<Shown[]>([]);
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let nextId = 0;

const publish = (next: Shown[]) => {
	shown = next;
	onFlush(() => setList(() => shown));
};

const hide = (id: string) => {
	clearTimeout(timers.get(id));
	timers.delete(id);
	publish(shown.filter((notification) => notification.id !== id));
};

const show = (data: NotificationData) => {
	const id = data.id ?? `notification-${nextId++}`;
	const notification = { ...data, id };
	clearTimeout(timers.get(id));
	timers.delete(id);
	const exists = shown.some((item) => item.id === id);
	publish(
		exists ? shown.map((item) => (item.id === id ? notification : item)) : [...shown, notification],
	);
	if (data.autoClose !== false && !data.loading) {
		timers.set(
			id,
			setTimeout(() => hide(id), data.autoClose ?? 4000),
		);
	}
	return id;
};

const promise = <T,>(
	pending: Promise<T>,
	handlers: {
		loading: Omit<NotificationData, "id">;
		success: Omit<NotificationData, "id">;
		error: (error: unknown) => Omit<NotificationData, "id">;
	},
) => {
	const id = show(handlers.loading);
	const settle = (data: Omit<NotificationData, "id">) => {
		hide(id);
		show(data);
	};
	pending.then(
		() => settle(handlers.success),
		(error: unknown) => settle(handlers.error(error)),
	);
};

const clean = () => {
	timers.forEach((timer) => clearTimeout(timer));
	timers.clear();
	publish([]);
};

export const notifications = { show, hide, promise, clean };

export const publicNotifications: {
	show: (data: Omit<NotificationData, "loading">) => string;
	hide: (id: string) => void;
	clean: () => void;
} = { show, hide, clean };
const accents = { red: "bg-danger", green: "bg-green-7" } as const;

const Notification = (props: { notification: Shown }) => {
	const accent = () => accents[props.notification.color ?? "green"];
	return (
		<div
			role="alert"
			aria-live={props.notification.color === "red" ? "assertive" : "polite"}
			class="pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-sm border border-border bg-surface py-2.5 pr-2.5 pl-5.5 shadow-md"
		>
			<Show
				when={props.notification.loading}
				fallback={
					<Show
						when={props.notification.icon}
						fallback={
							<span class={["absolute top-1 bottom-1 left-1 w-1.5 rounded-sm", accent()]} />
						}
					>
						{(icon) => (
							<span
								class={[
									"flex size-7 shrink-0 items-center justify-center rounded-full text-white",
									accent(),
								]}
							>
								<Dynamic component={icon()} size="1rem" />
							</span>
						)}
					</Show>
				}
			>
				{(loading) => <Loader size="notice" role="progressbar" aria-label={loading().label} />}
			</Show>
			<div class="min-w-0 flex-1">
				<div class="mb-0.5 text-sm font-medium text-bright">{props.notification.title}</div>
				<div class="text-sm text-dimmed">{props.notification.message}</div>
			</div>
			<Show when={props.notification.withCloseButton ?? true}>
				<button
					type="button"
					aria-label="通知を閉じる"
					class="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-dimmed hover:bg-hover"
					onClick={() => hide(props.notification.id)}
				>
					<IconX size="1rem" />
				</button>
			</Show>
		</div>
	);
};

export const Notifications = () => {
	return (
		<div class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[440px] max-w-[calc(100%-2rem)] flex-col gap-2.5">
			<For each={list()}>{(notification) => <Notification notification={notification} />}</For>
		</div>
	);
};
