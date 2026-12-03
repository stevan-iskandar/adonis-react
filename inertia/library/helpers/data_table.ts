import { type AxiosResponse } from 'axios'

/**
 * sti-antd-package's `yajra` table reads its rows from
 * `response.data.data.original`, the shape Laravel gives a Yajra response
 * wrapped in the `{ message, data }` envelope. The backend here returns the
 * plain envelope, `{ message, data: { draw, recordsTotal, recordsFiltered,
 * data } }`, so this moves `data` under `original` and leaves the rest of the
 * response alone.
 */
export function toYajraResponse<Body extends { data: unknown }>(response: AxiosResponse<Body>) {
  return {
    ...response,
    data: { ...response.data, data: { original: response.data.data } },
  }
}
