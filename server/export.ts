import Excel from 'exceljs'
import type { Response } from 'express'
import { keys, titles, type Review } from '../shared/contracts'
import type { Database, Work, Saved, Entry } from './core'

// Export from MongoDB only. Keep application credentials, private edit keys and raw uploads out.
export async function exportSubmissions(db: Database, task: Work, origin: string, res: Response) {
  const book = new Excel.Workbook()
  book.creator = 'CodeSquare'
  const fields = keys.filter((k) => k !== 'documents' && task.fields[k] && task.fields[k] !== 'off')
  function sheet(name: string, labels: string[]) {
    const s = book.addWorksheet(name, { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] })
    s.columns = labels.map((label, i) => ({
      header: label,
      key: 'c' + i,
      width: Math.min(48, Math.max(21, label.length + 4)),
      style: { alignment: { vertical: 'top', wrapText: true } },
    }))
    const header = s.getRow(1)
    header.height = 38
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF20211F' } }
      cell.alignment = { wrapText: true, vertical: 'middle' }
    })
    s.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: labels.length } }
    return s
  }
  const labels = [
    'Submission ID',
    'Assignment',
    'First submitted (UTC)',
    'Last saved (UTC)',
    'Revision',
    'Edits',
    'Status',
    ...fields.map((k) => titles[k]),
    ...task.questions.map((q) => q.label),
    'Branch',
    'Commit',
    'Attachments',
    ...task.rubric.map((c) => c.label + ' / ' + c.max),
    'Total / 100',
    'Reviewer feedback',
  ]
  const current = sheet('Submissions', labels)
  const revisions = sheet('Revision history', labels)
  const docs = sheet('Documents', [
    'Submission ID',
    'Revision',
    'Title',
    'Filename',
    'Size in bytes',
    'Link or attachment ID',
  ])
  const notes = sheet('Comments', [
    'Submission ID',
    'Revision',
    'Number',
    'Kind',
    'Branch',
    'File',
    'Start',
    'End',
    'Comment',
  ])
  type RecordSet = Saved & { entry: Entry; grade?: Review }
  const rows = db.entries.aggregate<RecordSet>([
    { $match: { assignmentId: task._id } },
    { $sort: { updatedAt: -1, _id: -1 } },
    {
      $lookup: {
        from: 'revisions',
        localField: '_id',
        foreignField: 'submissionId',
        as: 'revision',
      },
    },
    { $unwind: '$revision' },
    { $lookup: { from: 'reviews', localField: 'revision._id', foreignField: '_id', as: 'grades' } },
    {
      $replaceWith: {
        $mergeObjects: [
          '$revision',
          {
            entry: { currentNo: '$currentNo', firstSavedAt: '$firstSavedAt' },
            grade: { $first: '$grades' },
          },
        ],
      },
    },
  ])
  for await (const r of rows) {
    const id = r.submissionId,
      g = r.grade
    // ExcelJS treats plain strings (including strings beginning with "=") as text cells.
    const values = [
      id,
      task.title,
      r.entry.firstSavedAt.toISOString(),
      r.acceptedAt,
      r.no,
      r.no - 1,
      g?.state ?? 'Unreviewed',
      ...fields.map((k) => r.fields[k] ?? ''),
      ...task.questions.map((q) => r.answers[q.id] ?? ''),
      r.repo?.branch ?? '',
      r.repo?.sha ?? '',
      r.documents.length,
      ...task.rubric.map((c) => g?.scores[c.id] ?? ''),
      g && task.rubric.every((c) => g.scores[c.id] != null)
        ? Object.values(g.scores).reduce((a, b) => a + b, 0)
        : '',
      g?.feedback ?? '',
    ]
    if (r.no === r.entry.currentNo) current.addRow(values)
    revisions.addRow(values)
    for (const d of r.documents) {
      const url =
        d.url ??
        (origin ? origin + '/api/v1/revisions/' + r._id + '/assets/' + d.assetId : d.assetId)
      docs.addRow([id, r.no, d.title, d.filename ?? '', d.size ?? '', url])
    }
    g?.notes.forEach((n, i) =>
      notes.addRow([
        id,
        r.no,
        i + 1,
        n.kind,
        n.branch ?? r.repo?.branch ?? '',
        n.path ?? '',
        n.start ?? '',
        n.end ?? '',
        n.text,
      ]),
    )
  }
  res.attachment(
    (task.title.replace(/[^a-z0-9]+/gi, '-').slice(0, 70) || 'CodeSquare') + '-submissions.xlsx',
  )
  res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  await book.xlsx.write(res)
  res.end()
}
