import vine from '@vinejs/vine'
import { type Infer } from '@vinejs/vine/types'

const search = () =>
  vine
    .object({
      value: vine.string().trim().maxLength(255).nullable().optional(),
      regex: vine.boolean().optional(),
    })
    .optional()

/**
 * The DataTables server-side protocol, as sti-antd-package's `yajra` table
 * sends it: the page (`start`, `length`), the global `search`, and per column
 * its name, whether it may be searched or ordered, and its own search. Column
 * names are checked against the model by `dataTable()`, not here.
 */
export const dataTableValidator = vine.create({
  draw: vine.number().withoutDecimals().min(0).optional(),
  start: vine.number().withoutDecimals().min(0),
  length: vine.number().withoutDecimals().range([1, 100]),
  search: search(),
  columns: vine
    .array(
      vine.object({
        data: vine.string().maxLength(100),
        name: vine.string().maxLength(100).nullable().optional(),
        searchable: vine.boolean(),
        orderable: vine.boolean(),
        search: search(),
      })
    )
    .maxLength(100)
    .optional(),
  order: vine
    .array(
      vine.object({
        column: vine.number().withoutDecimals().min(0),
        dir: vine.enum(['asc', 'desc'] as const),
      })
    )
    .maxLength(10)
    .optional(),
})

export type DataTableParams = Infer<typeof dataTableValidator>
