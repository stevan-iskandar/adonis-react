import { type App, type FormInstance } from 'antd'
import { isAxiosError } from 'axios'

type Message = ReturnType<typeof App.useApp>['message']

/**
 * Statuses the `connect_axios` interceptor already shows in a modal.
 */
const INTERCEPTED = [401, 403, 413]

/**
 * The caller's half of the error split: a 422 puts each `errors.field` message
 * on its antd field, the way `$errors` reaches a Blade input, and any other 4xx
 * the interceptor leaves alone is shown as a toast. An array item's error
 * (`roleIds.0`) lands on the array field (`roleIds`).
 */
export function handleFormError(error: unknown, form: FormInstance, message: Message) {
  if (!isAxiosError(error) || !error.response) throw error

  const { status, data } = error.response

  if (status === 422) {
    const fields = new Map<string, string[]>()
    for (const [field, messages] of Object.entries<string[]>(data.errors ?? {})) {
      const name = field.split('.')[0]
      fields.set(name, [...(fields.get(name) ?? []), ...messages])
    }
    form.setFields([...fields].map(([name, errors]) => ({ name, errors })))
  }

  if (status >= 400 && status < 500 && !INTERCEPTED.includes(status)) {
    message.error(data.message)
  }
}
