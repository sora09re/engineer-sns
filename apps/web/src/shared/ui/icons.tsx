import type { JSX } from "@solidjs/web";

export interface IconProps {
	size?: string | number;
	stroke?: number;
	"aria-hidden"?: "true";
}

export type Icon = (props: IconProps) => JSX.Element;

const attributes = (props: IconProps, name: string) => {
	return {
		xmlns: "http://www.w3.org/2000/svg",
		width: props.size ?? 24,
		height: props.size ?? 24,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": props.stroke ?? 2,
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		class: `tabler-icon tabler-icon-${name}`,
		"aria-hidden": props["aria-hidden"],
	} as const;
};

export const IconArrowLeft = (props: IconProps) => {
	return (
		<svg {...attributes(props, "arrow-left")}>
			<path d="M5 12l14 0" />
			<path d="M5 12l6 6" />
			<path d="M5 12l6 -6" />
		</svg>
	);
};

export const IconCheck = (props: IconProps) => {
	return (
		<svg {...attributes(props, "check")}>
			<path d="M5 12l5 5l10 -10" />
		</svg>
	);
};

export const IconCopy = (props: IconProps) => {
	return (
		<svg {...attributes(props, "copy")}>
			<path d="M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666" />
			<path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1" />
		</svg>
	);
};

export const IconDeviceDesktop = (props: IconProps) => {
	return (
		<svg {...attributes(props, "device-desktop")}>
			<path d="M3 5a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1v-10" />
			<path d="M7 20h10" />
			<path d="M9 16v4" />
			<path d="M15 16v4" />
		</svg>
	);
};

export const IconDots = (props: IconProps) => {
	return (
		<svg {...attributes(props, "dots")}>
			<path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
			<path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
			<path d="M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
		</svg>
	);
};

export const IconHome2 = (props: IconProps) => {
	return (
		<svg {...attributes(props, "home-2")}>
			<path d="M5 12l-2 0l9 -9l9 9l-2 0" />
			<path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7" />
			<path d="M10 12h4v4h-4l0 -4" />
		</svg>
	);
};

export const IconLink = (props: IconProps) => {
	return (
		<svg {...attributes(props, "link")}>
			<path d="M9 15l6 -6" />
			<path d="M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464" />
			<path d="M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463" />
		</svg>
	);
};

export const IconLogout = (props: IconProps) => {
	return (
		<svg {...attributes(props, "logout")}>
			<path d="M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2" />
			<path d="M9 12h12l-3 -3" />
			<path d="M18 15l3 -3" />
		</svg>
	);
};

export const IconMapPinPin = (props: IconProps) => {
	return (
		<svg {...attributes(props, "map-pin-pin")}>
			<path d="M9 11a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />
			<path d="M12.783 21.326a2 2 0 0 1 -2.196 -.426l-4.244 -4.243a8 8 0 1 1 13.657 -5.62" />
			<path d="M21.121 20.121a3 3 0 1 0 -4.242 0c.418 .419 1.125 1.045 2.121 1.879c1.051 -.89 1.759 -1.516 2.121 -1.879" />
			<path d="M19 18v.01" />
		</svg>
	);
};

export const IconMessageCircle = (props: IconProps) => {
	return (
		<svg {...attributes(props, "message-circle")}>
			<path d="M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1" />
		</svg>
	);
};

export const IconMoon = (props: IconProps) => {
	return (
		<svg {...attributes(props, "moon")}>
			<path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008" />
		</svg>
	);
};

export const IconSearch = (props: IconProps) => {
	return (
		<svg {...attributes(props, "search")}>
			<path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" />
			<path d="M21 21l-6 -6" />
		</svg>
	);
};

export const IconSun = (props: IconProps) => {
	return (
		<svg {...attributes(props, "sun")}>
			<path d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
			<path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7" />
		</svg>
	);
};

export const IconThumbUp = (props: IconProps) => {
	return (
		<svg {...attributes(props, "thumb-up")}>
			<path d="M7 11v8a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-7a1 1 0 0 1 1 -1h3a4 4 0 0 0 4 -4v-1a2 2 0 0 1 4 0v5h3a2 2 0 0 1 2 2l-1 5a2 3 0 0 1 -2 2h-7a3 3 0 0 1 -3 -3" />
		</svg>
	);
};

export const IconTrash = (props: IconProps) => {
	return (
		<svg {...attributes(props, "trash")}>
			<path d="M4 7l16 0" />
			<path d="M10 11l0 6" />
			<path d="M14 11l0 6" />
			<path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" />
			<path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />
		</svg>
	);
};

export const IconUserCircle = (props: IconProps) => {
	return (
		<svg {...attributes(props, "user-circle")}>
			<path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
			<path d="M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
			<path d="M6.168 18.849a4 4 0 0 1 3.832 -2.849h4a4 4 0 0 1 3.834 2.855" />
		</svg>
	);
};

export const IconX = (props: IconProps) => {
	return (
		<svg {...attributes(props, "x")}>
			<path d="M18 6l-12 12" />
			<path d="M6 6l12 12" />
		</svg>
	);
};
