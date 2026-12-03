import type Role from '#domain/system/role/role_entity'
import { encryptID } from '#library/helpers/hashids'
import PermissionTransformer from '#transformers/system/permission_transformer'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class RoleTransformer extends BaseTransformer<Role> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'code', 'name']),
      encryptionId: encryptID(this.resource.id),
      permissions: PermissionTransformer.transform(this.whenLoaded(this.resource.permissions)),
    }
  }
}
