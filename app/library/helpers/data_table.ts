import type { DataTableParams } from '#validators/data_table_validator'
import { Exception } from '@adonisjs/core/exceptions'
import type { LucidModel, ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'

type Query = ModelQueryBuilderContract<LucidModel, any>

export interface DataTableResult<Row> {
  draw: number
  recordsTotal: number
  recordsFiltered: number
  data: Row[]
}

export interface DataTableSource<Model extends LucidModel> {
  /**
   * The rows the table may show, scoped (soft deletes, a parent's id) but
   * without preloads. Called once per query, since every count and the page
   * need their own builder.
   */
  query: () => ModelQueryBuilderContract<Model>
  /**
   * Relation columns the table may search, as `relation.column` or
   * `relation.nested.column`. Searched with `whereHas`; never ordered.
   */
  relations?: readonly string[]
  /**
   * Applied to the page only, after filtering and ordering: preloads, mostly.
   */
  prepare?: (query: ModelQueryBuilderContract<Model>) => ModelQueryBuilderContract<Model>
}

/**
 * A column the frontend named, resolved to something safe to put in SQL: the
 * relation path to walk with `whereHas`, and the attribute at its end.
 */
interface ResolvedColumn {
  relations: string[]
  attribute: string
}

/**
 * The model's own attributes a table may use: every column except the ones
 * the model never serializes, such as `password`.
 */
const isTableAttribute = (model: LucidModel, attribute: string) => {
  const column = model.$getColumn(attribute)
  return column !== undefined && column.serializeAs !== null
}

/**
 * `%` and `_` typed by the user are matched literally.
 */
const likePattern = (term: string) => `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%`

/**
 * Case-insensitive contains on any column type: Postgres has no ILIKE for
 * numbers or dates, so the column is cast to text first, as Yajra does.
 * `??` binds the column as an identifier, never as SQL text.
 */
const whereContains = (
  query: Query,
  table: string,
  attribute: string,
  term: string,
  or: boolean
) => {
  const column = query.model.$getColumn(attribute)!.columnName
  const sql = 'CAST(?? AS TEXT) ILIKE ?'
  const bindings = [`${table}.${column}`, likePattern(term)]

  return or ? query.orWhereRaw(sql, bindings) : query.whereRaw(sql, bindings)
}

/**
 * Walks `relations` with `whereHas`, then matches `attribute` at the end.
 * `table` is what the current query reads from: a relation back to the same
 * table (a user's `createdBy`) is aliased in its subquery, and the plain table
 * name there would point at the outer row instead.
 */
const whereColumnContains = (
  query: Query,
  table: string,
  { relations, attribute }: ResolvedColumn,
  term: string,
  or: boolean
): Query => {
  const [relation, ...rest] = relations

  if (relation === undefined) return whereContains(query, table, attribute, term, or)

  const nested = (sub: Query & { selfJoinAlias: string }) => {
    const subTable = sub.model.table === query.model.table ? sub.selfJoinAlias : sub.model.table

    /**
     * Model hooks do not run on a `whereHas` subquery, so `SoftDeletes` does
     * not scope it. A deleted related row must not match, as it does not
     * preload.
     */
    const deletedAt = sub.model.$getColumn('deletedAt')
    if (deletedAt) sub.whereNull(`${subTable}.${deletedAt.columnName}`)

    whereColumnContains(sub, subTable, { relations: rest, attribute }, term, false)
  }

  return or
    ? query.orWhereHas(relation as never, nested)
    : query.whereHas(relation as never, nested)
}

/**
 * Applies the DataTables server-side protocol to a Lucid query, the way Yajra
 * does for Eloquent: global and per-column search, ordering and the page, plus
 * the two counts the table needs for its pagination.
 *
 * A column name from the request is only used when it is one of the model's
 * own serializable attributes, or one of the `relations` the caller allowed.
 * Anything else answers 422, so the request can never name SQL.
 */
export async function dataTable<Model extends LucidModel>(
  params: DataTableParams,
  { query, relations = [], prepare = (rows) => rows }: DataTableSource<Model>
): Promise<DataTableResult<InstanceType<Model>>> {
  const model = query().model
  const columns = params.columns ?? []

  const resolve = (name: string): ResolvedColumn => {
    if (relations.includes(name)) {
      const path = name.split('.')
      return { relations: path.slice(0, -1), attribute: path[path.length - 1] }
    }

    if (isTableAttribute(model, name)) return { relations: [], attribute: name }

    throw new Exception(`Column '${name}' cannot be used by this table`, { status: 422 })
  }

  const searchable = columns
    .filter((column) => column.searchable)
    .map((column) => ({ ...column, resolved: resolve(column.name || column.data) }))

  const globalTerm = params.search?.value

  const filter = (builder: ModelQueryBuilderContract<Model>) => {
    if (globalTerm) {
      builder.where((group) => {
        for (const column of searchable) {
          whereColumnContains(group, model.table, column.resolved, globalTerm, true)
        }
      })
    }

    for (const column of searchable) {
      const term = column.search?.value
      if (term) whereColumnContains(builder, model.table, column.resolved, term, false)
    }

    return builder
  }

  const order = (builder: ModelQueryBuilderContract<Model>) => {
    const primaryKey = `${model.table}.${model.$getColumn(model.primaryKey)!.columnName}`
    const ordered: string[] = []

    for (const { column: index, dir } of params.order ?? []) {
      const column = columns[index]
      if (!column?.orderable) continue

      const { relations: path, attribute } = resolve(column.name || column.data)
      if (path.length) {
        throw new Exception(`Column '${column.name || column.data}' cannot be ordered`, {
          status: 422,
        })
      }

      const qualified = `${model.table}.${model.$getColumn(attribute)!.columnName}`
      builder.orderBy(qualified, dir)
      ordered.push(qualified)
    }

    /**
     * Newest first when nothing else applies, and the primary key last in any
     * case: rows tied on the ordered columns would otherwise move between
     * pages from one request to the next.
     */
    if (!ordered.includes(primaryKey)) builder.orderBy(primaryKey, 'desc')

    return builder
  }

  const count = async (builder: ModelQueryBuilderContract<Model>) => {
    const [row] = await builder.count('* as total')
    return Number(row.$extras.total)
  }

  const recordsTotal = await count(query())
  const recordsFiltered =
    globalTerm || searchable.some((column) => column.search?.value)
      ? await count(filter(query()))
      : recordsTotal

  const data = await prepare(order(filter(query())))
    .offset(params.start)
    .limit(params.length)

  return { draw: params.draw ?? 0, recordsTotal, recordsFiltered, data }
}
