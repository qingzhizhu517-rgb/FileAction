import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Display model text without executing raw HTML or fetching embedded images. */
export function Markdown({ text, className = '' }: { text: string; className?: string }) {
  return <div className={`markdown-content ${className}`}><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{
    img: () => null,
    a: ({ href, children }) => href ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>,
  }}>{text}</ReactMarkdown></div>
}
