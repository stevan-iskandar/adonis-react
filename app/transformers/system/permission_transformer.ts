import type Permission from '#domain/system/permission/permission_entity'
import { encryptID } from '#library/helpers/hashids'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class PermissionTransformer extends BaseTransformer<Permission> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'code', 'name']),
      encryptionId: encryptID(this.resource.id),
    }
  }
}
