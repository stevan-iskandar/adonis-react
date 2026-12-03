import { permission } from '#domain/system/permission/permission_constant'
import { hashidMatcher } from '#library/helpers/hashids'
import { actions } from '#library/helpers/route'
import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const module = 'user'

export function userRoutes() {
  router
    .group(() => {
      router
        .on('/')
        .renderInertia('system/user/index', {})
        .as('index')
        .use(middleware.access({ permission: permission.userView }))
      router
        .on('create')
        .renderInertia('system/user/create', {})
        .as('create')
        .use(middleware.access({ permission: permission.userCreate }))
      router
        .get(':id', actions.system.User.edit)
        .as('edit')
        .where('id', hashidMatcher)
        .use(middleware.access({ permission: permission.userView }))
    })
    .prefix(module)
    .as(module)
}
