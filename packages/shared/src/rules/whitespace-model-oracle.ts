const codePoints = [
	0x09, 0x0b, 0x0c, 0x20, 0xa0, 0xfeff, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005,
	0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x202f, 0x205f, 0x3000, 0x0a, 0x0d, 0x2028, 0x2029,
];

export const whitespaceChars = codePoints.map((codePoint) => String.fromCodePoint(codePoint));

export const ideographicSpace = String.fromCodePoint(0x3000);

const whitespace = new Set(whitespaceChars);

export const isBlank = (text: string) => {
	return [...text].every((char) => whitespace.has(char));
};
