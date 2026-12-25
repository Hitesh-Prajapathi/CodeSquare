import Markdown from 'react-markdown'
export function Prose({ text }: { text: string }) {
  return (
    <article className="prose">
      <Markdown
        skipHtml
        components={{
          img: ({ alt }) => <span>{alt}</span>,
          a: ({ href, children }) =>
            href?.startsWith('https://') ? (
              <a target="_blank" href={href} rel="noreferrer">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {text}
      </Markdown>
    </article>
  )
}
