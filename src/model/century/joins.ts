const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** The words a short reading puts otherwise, found in a passage whatever marks stand between them. A join is written without marks, so renumbering the marks of a book never breaks one. */
const seen = ({ from }: { from: string }): RegExp => new RegExp(from.split(/(\s+)/).map((part, at) => (at % 2 === 0 ? escaped(part) : `(?:\\{~?\\d+\\})*${escaped(part)}`)).join(''), 'g')
export const joinsIn = ({ content, from }: { content: string; from: string }): number => [...content.matchAll(seen({ from: from }))].length
export const joining = ({ content, join }: { content: string; join: [from: string, to: string] | undefined }): string => (join === undefined ? content : content.replace(seen({ from: join[0] }), () => join[1]))
