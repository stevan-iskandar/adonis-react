import { permission } from '#domain/system/permission/permission_constant'
import { actions } from '#library/helpers/route'
import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const module = 'role'

export function roleRoutes() {
  router
    .group(() => {
      router
        .get('/', actions.system.Role.index)
        .use(middleware.access({ permission: permission.roleView }))
        .as('index')

      router
        .get('options', actions.system.Role.options)
        .use(middleware.access({ permission: permission.roleView }))
        .as('options')
    })
    .prefix(module)
    .as(module)
}
