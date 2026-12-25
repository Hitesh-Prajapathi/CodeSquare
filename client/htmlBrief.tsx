import { useMemo, useState } from 'react'
import DOMPurify from 'dompurify'
import { Maximize2 } from 'lucide-react'
import { Dialog } from './ui'
import { Prose } from './markdown'

// Preserve CSS and semantic page layout inside an opaque-origin document.
// No scripts, network resources, downloads, navigations or submission permissions.
export function HtmlBrief({ text }: { text: string }) {
  const [open, show] = useState(false)
  const html = useMemo(() => {
    const clean = DOMPurify.sanitize(text, {
      WHOLE_DOCUMENT: true,
      USE_PROFILES: { html: true, svg: true },
      FORBID_TAGS: [
        'meta',
        'link',
        'base',
        'script',
        'object',
        'embed',
        'iframe',
        'form',
        'input',
        'button',
        'select',
        'textarea',
        'foreignObject',
        'animate',
        'set',
        'video',
        'audio',
      ],
      FORBID_ATTR: [
        'srcset',
        'href',
        'xlink:href',
        'action',
        'formaction',
        'autofocus',
        'target',
        'download',
      ],
    })
    return (
      '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:18px;font:15px/1.55 system-ui;color:#181916;overflow-wrap:anywhere}img,svg,table{max-width:100%}pre{white-space:pre-wrap}</style>' +
      clean
    )
  }, [text])
  if (!/<[a-z][^>]*>/i.test(text)) return <Prose text={text} />
  const frame = (
    <iframe
      sandbox=""
      referrerPolicy="no-referrer"
      title="Assignment web page"
      className="brief-frame"
      srcDoc={html}
    />
  )
  return (
    <div className="brief-embed">
      {frame}
      <button type="button" className="text" onClick={() => show(true)}>
        <Maximize2 />
        Expand web page
      </button>
      {open && (
        <Dialog title="Assignment web page" close={() => show(false)}>
          {frame}
        </Dialog>
      )}
    </div>
  )
}
