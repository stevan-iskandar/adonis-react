import Role from '#domain/system/role/role_entity'
import RoleFetchRepository from '#domain/system/role/role_fetch_repository'
import BaseService from '#library/services/base_service'
import { inject } from '@adonisjs/core'
import type { DataTableParams } from '#validators/data_table_validator'

@inject()
export default class RoleService extends BaseService<typeof Role> {
  protected model = Role

  constructor(private readonly roleFetchRepository: RoleFetchRepository) {
    super()
  }

  async dataTable(params: DataTableParams) {
    return this.roleFetchRepository.dataTable(params)
  }

  async options(term?: string) {
    return this.roleFetchRepository.options(term)
  }
}
