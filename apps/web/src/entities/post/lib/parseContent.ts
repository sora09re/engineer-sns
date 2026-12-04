export type ParsedContent =
	| { type: "text"; content: string; offset: number }
	| { type: "code"; content: string; language: string | null; offset: number };

const fence = "```";

export const parseContent = (content: string): ParsedContent[] => {
	const parts = content.split(fence);
	let offset = 0;

	return parts.map((part, index): ParsedContent => {
		const partOffset = offset;
		offset += part.length + fence.length;

		if (index % 2 === 0) {
			return { type: "text", content: part, offset: partOffset };
		}

		const match = part.match(/^([^\s`]+)[ \t]*\n/);
		return {
			type: "code",
			content: match ? part.replace(match[0], "") : part,
			language: match ? match[1] : null,
			offset: partOffset,
		};
	});
};
