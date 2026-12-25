import { subjectAt } from './subjects.ts'

function found({ path }: { path: string }) {
  const at = subjectAt({ path: path })
  if (at === undefined) throw Error('No subject at ' + path)
  return { ...at, main: at.page === at.subject.pages[0] }
}
/** The one name of a page, in its heading, in the search and in links: its subject for the main page, its own title for the others. */
export function pageTitle({ path }: { path: string }): string {
  const { subject, page, main } = found({ path: path })
  return main ? subject.title : page.title
}
/** The same in the browser's tab, where a page that is not the main one also says its subject. */
export function tabTitle({ path }: { path: string }): string {
  const { subject, page, main } = found({ path: path })
  return main ? subject.title : page.title + ' · ' + subject.title
}
