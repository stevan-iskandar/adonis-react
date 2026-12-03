import RoleService from '#domain/system/role/role_service'
import { responseMessage } from '#library/helpers/response_message'
import RoleTransformer from '#transformers/system/role_transformer'
import { dataTableValidator } from '#validators/data_table_validator'
import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

@inject()
export default class RoleController {
  private module = 'Role'

  constructor(private readonly roleService: RoleService) {}

  async index({ request, serialize }: HttpContext) {
    const params = await request.validateUsing(dataTableValidator)
    const { data, ...table } = await this.roleService.dataTable(params)

    return {
      message: responseMessage(this.module).successFetch,
      data: {
        ...table,
        data: await serialize.withoutWrapping(RoleTransformer.transform(data)),
      },
    }
  }

  async options({ request, serialize }: HttpContext) {
    const roles = await this.roleService.options(request.input('search'))

    return {
      message: responseMessage(this.module).successFetch,
      ...(await serialize(RoleTransformer.transform(roles))),
    }
  }
}
