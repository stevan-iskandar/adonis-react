import { randomInt } from '#library/helpers/random_int'
import env from '#start/env'
import { Exception } from '@adonisjs/core/exceptions'
import Hashids from 'hashids'

const hashids = new Hashids(env.get('HASHIDS_SALT'), 10)

export function encryptID(id: number) {
  return hashids.encode(randomInt(1, 100), id)
}

export function decodeID(hash: string) {
  const numbers = hashids.isValidId(hash) ? hashids.decode(hash) : []

  if (numbers.length !== 2 || hashids.encode(numbers) !== hash) {
    throw new Exception('Invalid ID', { status: 404 })
  }

  return Number(numbers[1])
}

/**
 * Route matcher for `:id` params carrying an encrypted id, the counterpart of
 * `router.matchers.number()`: the controller receives the decoded number.
 */
export const hashidMatcher = {
  match: /^[a-zA-Z0-9]+$/,
  cast: (value: string) => decodeID(value),
}
