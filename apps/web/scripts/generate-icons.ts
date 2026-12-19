import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const names = [
	"arrow-left",
	"check",
	"copy",
	"device-desktop",
	"dots",
	"home-2",
	"link",
	"logout",
	"map-pin-pin",
	"message-circle",
	"moon",
	"search",
	"sun",
	"thumb-up",
	"trash",
	"user-circle",
	"x",
];

const require = createRequire(import.meta.url);
const outline = path.dirname(require.resolve("@tabler/icons/outline/x.svg"));
const output = path.join(import.meta.dirname, "../src/shared/ui/icons.tsx");

const pascal = (name: string) => {
	return name.replace(/(^|-)([a-z0-9])/g, (_, __, char: string) => char.toUpperCase());
};

const children = (name: string) => {
	const svg = readFileSync(path.join(outline, `${name}.svg`), "utf8");
	const inner = svg.slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"));
	return inner
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line !== "" && !line.includes('stroke="none"'));
};

const icon = (name: string) => {
	return `export const Icon${pascal(name)} = (props: IconProps) => {
	return (
		<svg {...attributes(props, "${name}")}>
			${children(name).join("\n\t\t\t")}
		</svg>
	);
};`;
};

const source = `import type { JSX } from "@solidjs/web";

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
		class: \`tabler-icon tabler-icon-\${name}\`,
		"aria-hidden": props["aria-hidden"],
	} as const;
};

${names.map(icon).join("\n\n")}
`;

writeFileSync(output, source);
